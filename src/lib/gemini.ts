import { GoogleGenAI } from "@google/genai";

export const MODEL_FLASH = "gemini-2.5-flash";
export const MODEL_PRO = "gemini-2.5-pro";

export class MissingApiKeyError extends Error {
  constructor() {
    super(
      "Falta configurar la variable de entorno GEMINI_API_KEY en el servidor (.env.local)."
    );
    this.name = "MissingApiKeyError";
  }
}

export function hasGeminiApiKey(): boolean {
  return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0);
}

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new MissingApiKeyError();
  }
  const useVertexExpress =
    apiKey.startsWith("AQ.") ||
    process.env.GOOGLE_GENAI_USE_VERTEXAI === "true";

  return new GoogleGenAI({
    apiKey,
    ...(useVertexExpress ? { vertexai: true } : {}),
  });
}

export function parseModelJson(rawText: string | undefined): unknown {
  if (!rawText || !rawText.trim()) {
    throw new Error("El modelo de IA devolvió una respuesta vacía.");
  }

  let cleaned = rawText.trim();
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  }

  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  }

  return JSON.parse(cleaned);
}
