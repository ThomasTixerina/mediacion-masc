import { NextResponse } from "next/server";
import {
  FLASH_MODEL_CANDIDATES,
  getGeminiClient,
  MissingApiKeyError,
} from "@/lib/gemini";

export const maxDuration = 60;

function isFallbackable(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const status = (error as { status?: number }).status;
  if (status === 404 || status === 429 || status === 503) return true;
  const msg = String((error as { message?: string }).message ?? "");
  return msg.includes("404") || msg.includes("429") || msg.includes("NOT_FOUND");
}

export async function POST(request: Request) {
  try {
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

    let lastError: unknown;
    for (const model of FLASH_MODEL_CANDIDATES) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: [
            {
              role: "user",
              parts: [
                {
                  inlineData: {
                    mimeType,
                    data: base64Audio,
                  },
                },
                {
                  text: "Transcribe fielmente al español de México exactamente lo que dice la persona facilitadora en este audio de mediación (LGMASC). Devuelve únicamente el texto transcrito con buena puntuación natural, sin comentarios, sin comillas y sin agregar palabras que no se hayan dicho. Si el audio está en silencio o inaudible, devuelve una cadena vacía.",
                },
              ],
            },
          ],
          config: {
            temperature: 0.1,
          },
        });

        const transcript = (response.text ?? "").trim();
        return NextResponse.json({ transcript, modelUsed: model });
      } catch (err) {
        lastError = err;
        if (!isFallbackable(err)) {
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
