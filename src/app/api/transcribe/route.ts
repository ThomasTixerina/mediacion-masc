import { NextResponse } from "next/server";
import {
  getGeminiClient,
  invalidateWinningModel,
  isFallbackableModelError,
  isThinkingConfigRejectedError,
  MissingApiKeyError,
  orderModelsWithCache,
  recordWinningModel,
  ThinkingLevel,
  TRANSCRIBE_MODEL_CANDIDATES,
  withTimeout,
} from "@/lib/gemini";
import { normalizeMediationText } from "@/lib/textClean";
import { requireApiAuth } from "@/lib/supabase/server";

export const maxDuration = 60;

function sanitizeTranscript(raw: string | undefined): string {
  const cleaned = normalizeMediationText(raw ?? "");
  if (!cleaned) return "";

  const lower = cleaned
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();

  // Discard common silence/noise hallucination artifacts
  if (
    /^[\[<(]?\s*(silencio|ruido|noise|musica|inaudible|pausa)\s*[\]>)]?[.!]*$/i.test(
      lower
    ) ||
    lower.includes("subtitulos realizados por") ||
    lower.includes("amara.org")
  ) {
    return "";
  }

  return cleaned;
}

export async function POST(request: Request) {
  const startedAt = Date.now();
  try {
    const authResult = await requireApiAuth();
    if (authResult instanceof NextResponse) return authResult;

    const formData = await request.formData();
    const audioFile = formData.get("audio");

    if (!audioFile || !(audioFile instanceof Blob) || audioFile.size === 0) {
      return NextResponse.json(
        { error: "No se recibió audio válido del micrófono." },
        { status: 400 }
      );
    }

    const arrayBuffer = await audioFile.arrayBuffer();
    const base64Audio = Buffer.from(arrayBuffer).toString("base64");
    const rawType = audioFile.type || "audio/webm";
    // Strip codec parameters (e.g. "audio/webm;codecs=opus" -> "audio/webm") for broad MIME compatibility
    const mimeType = rawType.split(";")[0].trim() || "audio/webm";

    const ai = getGeminiClient();
    const orderedModels = orderModelsWithCache(
      "transcribe",
      TRANSCRIBE_MODEL_CANDIDATES
    );

    const contents = [
      {
        role: "user" as const,
        parts: [
          {
            inlineData: {
              mimeType,
              data: base64Audio,
            },
          },
          {
            text: "Transcribe fielmente al español de México exactamente lo que dice la persona facilitadora en este audio de mediación (LGMASC). Devuelve únicamente el texto transcrito con buena puntuación natural, sin comentarios, sin comillas y sin agregar palabras que no se hayan dicho. Si el audio contiene únicamente silencio, ruido ambiental, respiración, clics, eco muy bajo o audio ininteligible, devuelve EXACTAMENTE una cadena vacía sin inventar frases de relleno como 'Un momento', 'Gracias', 'Hola' o subtítulos.",
          },
        ],
      },
    ];

    let lastError: unknown;
    for (const model of orderedModels) {
      try {
        const response = await withTimeout(
          ai.models.generateContent({
            model,
            contents,
            config: {
              temperature: 0.1,
              maxOutputTokens: 400,
              thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
            },
          }),
          11000,
          model
        );

        recordWinningModel("transcribe", model);
        const transcript = sanitizeTranscript(response.text);
        return NextResponse.json({
          transcript,
          modelUsed: model,
          latencyMs: Date.now() - startedAt,
        });
      } catch (err) {
        if (isThinkingConfigRejectedError(err)) {
          try {
            const retryRes = await withTimeout(
              ai.models.generateContent({
                model,
                contents,
                config: {
                  temperature: 0.1,
                  maxOutputTokens: 400,
                },
              }),
              11000,
              model
            );
            recordWinningModel("transcribe", model);
            const transcript = sanitizeTranscript(retryRes.text);
            return NextResponse.json({
              transcript,
              modelUsed: model,
              latencyMs: Date.now() - startedAt,
            });
          } catch (retryErr) {
            lastError = retryErr;
            invalidateWinningModel("transcribe", model);
            if (!isFallbackableModelError(retryErr)) {
              throw retryErr;
            }
            continue;
          }
        }

        lastError = err;
        invalidateWinningModel("transcribe", model);
        if (!isFallbackableModelError(err)) {
          throw err;
        }
      }
    }

    throw lastError instanceof Error
      ? lastError
      : new Error("No se pudo transcribir el audio.");
  } catch (error) {
    if (error instanceof MissingApiKeyError) {
      return NextResponse.json(
        { code: "MISSING_API_KEY", error: error.message },
        { status: 503 }
      );
    }
    console.error("[/api/transcribe] Error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Error al transcribir el audio del micrófono.",
      },
      { status: 500 }
    );
  }
}
