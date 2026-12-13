import { GoogleGenAI, type GenerateContentConfig } from "@google/genai";

export const FLASH_MODEL_CANDIDATES = [
  process.env.GEMINI_FLASH_MODEL,
  "gemini-3.5-flash",
  "gemini-flash-latest",
  "gemini-3.5-flash-lite",
  "gemini-2.5-flash",
].filter((m): m is string => Boolean(m && m.trim()));

export const PRO_MODEL_CANDIDATES = [
  process.env.GEMINI_PRO_MODEL,
  "gemini-2.5-pro",
  "gemini-pro-latest",
  "gemini-3.5-flash",
  "gemini-flash-latest",
].filter((m): m is string => Boolean(m && m.trim()));

export class MissingApiKeyError extends Error {
  constructor() {
    super(
      "Falta configurar la variable de entorno GEMINI_API_KEY en el servidor (.env.local)."
    );
    this.name = "MissingApiKeyError";
  }
}

export function hasGeminiApiKey(): boolean {
  return Boolean(
    process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0
  );
}

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new MissingApiKeyError();
  }
  const useVertex = process.env.GOOGLE_GENAI_USE_VERTEXAI === "true";

  return new GoogleGenAI({
    apiKey,
    ...(useVertex ? { vertexai: true } : {}),
  });
}

function isFallbackableModelError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const status = (error as { status?: number }).status;
  if (status === 404 || status === 429 || status === 503) return true;
  const msg = String((error as { message?: string }).message ?? "");
  return (
    msg.includes("404") ||
    msg.includes("NOT_FOUND") ||
    msg.includes("429") ||
    msg.includes("RESOURCE_EXHAUSTED") ||
    msg.includes("no longer available")
  );
}

export async function generateContentWithFallback(params: {
  ai: GoogleGenAI;
  models: string[];
  contents: string;
  config: GenerateContentConfig;
}): Promise<{ text: string | undefined; modelUsed: string }> {
  let lastError: unknown;

  for (const model of params.models) {
    try {
      const response = await params.ai.models.generateContent({
        model,
        contents: params.contents,
        config: params.config,
      });
      return { text: response.text, modelUsed: model };
    } catch (error) {
      lastError = error;
      if (!isFallbackableModelError(error)) {
        throw error;
      }
      console.warn(
        `[Gemini] Modelo "${model}" no disponible o sin cuota; intentando siguiente modelo...`
      );
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Ningún modelo de Gemini pudo completar la solicitud.");
}

export function parseModelJson(rawText: string | undefined): unknown {
  if (!rawText || !rawText.trim()) {
    throw new Error("El modelo de IA devolvió una respuesta vacía.");
  }

  let cleaned = rawText.trim();
  if (cleaned.startsWith("```")) {
    cleaned = cleaned
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
  }

  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  }

  return JSON.parse(cleaned);
}
