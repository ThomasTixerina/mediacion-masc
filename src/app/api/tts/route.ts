import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import { NextResponse } from "next/server";
import { z, ZodError } from "zod";
import { withTimeout } from "@/lib/gemini";
import { requireApiAuth } from "@/lib/supabase/server";
import { EmotionSchema, type EmotionType, type Gender } from "@/types/mediation";

export const runtime = "nodejs";
export const maxDuration = 30;

const TTS_TIMEOUT_MS = 4500;
const MAX_TTS_CACHE_ENTRIES = 80;

const TtsRequestSchema = z.object({
  text: z.string().trim().min(1).max(1200),
  role: z.enum(["avatarA", "avatarB"]),
  gender: z.enum(["M", "F"]),
  emotion: EmotionSchema.optional(),
});

// Verified against Edge TTS getVoices() — es-MX only exposes DaliaNeural & JorgeNeural,
// so avatarB uses neutral LatAm es-US voices for clear speaker differentiation.
const VOICE_MAP: Record<"avatarA" | "avatarB", Record<Gender, string>> = {
  avatarA: {
    F: "es-MX-DaliaNeural",
    M: "es-MX-JorgeNeural",
  },
  avatarB: {
    F: "es-US-PalomaNeural",
    M: "es-US-AlonsoNeural",
  },
};

function resolveRateForEmotion(emotion?: EmotionType): string {
  switch (emotion) {
    case "enojado":
    case "ansioso":
      return "+5%";
    case "frustrado":
    case "defensivo":
      return "+2%";
    case "triste":
    case "reflexivo":
      return "-4%";
    default:
      return "+0%";
  }
}

const ttsCache = new Map<string, Uint8Array>();

function getCachedAudio(key: string): Uint8Array | undefined {
  const existing = ttsCache.get(key);
  if (!existing) return undefined;
  ttsCache.delete(key);
  ttsCache.set(key, existing);
  return existing;
}

function setCachedAudio(key: string, data: Uint8Array): void {
  if (ttsCache.size >= MAX_TTS_CACHE_ENTRIES) {
    const oldestKey = ttsCache.keys().next().value;
    if (oldestKey !== undefined) {
      ttsCache.delete(oldestKey);
    }
  }
  ttsCache.set(key, data);
}

async function synthesizeEdgeTts(
  text: string,
  voice: string,
  rate: string
): Promise<Uint8Array> {
  const tts = new MsEdgeTTS();
  try {
    await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
    const { audioStream } = tts.toStream(text, { rate });
    const chunks: Buffer[] = [];
    await new Promise<void>((resolve, reject) => {
      audioStream.on("data", (chunk: Buffer | Uint8Array) => {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      });
      audioStream.on("end", () => resolve());
      audioStream.on("error", (err: unknown) => reject(err));
    });
    const combined = Buffer.concat(chunks);
    if (combined.length < 256) {
      throw new Error("Audio sintetizado vacío o demasiado corto.");
    }
    return new Uint8Array(combined);
  } finally {
    try {
      tts.close();
    } catch {
      // Ignore close errors
    }
  }
}

export async function POST(request: Request) {
  try {
    const authResult = await requireApiAuth();
    if (authResult instanceof NextResponse) return authResult;

    const body: unknown = await request.json();
    const { text, role, gender, emotion } = TtsRequestSchema.parse(body);

    const cleanText = text.replace(/\s+/g, " ").trim();
    const voice = VOICE_MAP[role][gender];
    const rate = resolveRateForEmotion(emotion);
    const cacheKey = `${voice}|${rate}|${cleanText}`;

    const cached = getCachedAudio(cacheKey);
    if (cached) {
      return new NextResponse(Buffer.from(cached), {
        status: 200,
        headers: {
          "Content-Type": "audio/mpeg",
          "X-TTS-Cache": "HIT",
          "Cache-Control": "private, max-age=300",
        },
      });
    }

    const audioBytes = await withTimeout(
      synthesizeEdgeTts(cleanText, voice, rate),
      TTS_TIMEOUT_MS,
      `edge-tts:${voice}`
    );

    setCachedAudio(cacheKey, audioBytes);

    return new NextResponse(Buffer.from(audioBytes), {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "X-TTS-Cache": "MISS",
        "Cache-Control": "private, max-age=300",
      },
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        {
          code: "VALIDATION_ERROR",
          error: "Solicitud de síntesis de voz inválida.",
          details: error.flatten(),
        },
        { status: 400 }
      );
    }

    console.warn(
      "[/api/tts] Neural TTS unavailable, client will fallback:",
      error instanceof Error ? error.message : String(error)
    );
    return NextResponse.json(
      {
        code: "TTS_UNAVAILABLE",
        error: "Voz neural no disponible temporalmente.",
      },
      { status: 503 }
    );
  }
}
