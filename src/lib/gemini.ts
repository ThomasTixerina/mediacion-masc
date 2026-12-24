import {
  GoogleGenAI,
  ThinkingLevel,
  type GenerateContentConfig,
} from "@google/genai";

export { ThinkingLevel };

export const FLASH_MODEL_CANDIDATES = [
  process.env.GEMINI_FLASH_MODEL,
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-3-flash-preview",
  "gemini-flash-lite-latest",
  "gemini-flash-latest",
  "gemini-2.5-flash-lite",
  "gemini-2.5-flash",
].filter((m): m is string => Boolean(m && m.trim()));

export const TRANSCRIBE_MODEL_CANDIDATES = [
  process.env.GEMINI_TRANSCRIBE_MODEL,
  "gemini-flash-lite-latest",
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-3-flash-preview",
  "gemini-flash-latest",
  "gemini-2.5-flash-lite",
  "gemini-2.5-flash",
].filter((m): m is string => Boolean(m && m.trim()));

export const PRO_MODEL_CANDIDATES = [
  process.env.GEMINI_PRO_MODEL,
  "gemini-3.5-flash",
  "gemini-3.1-pro-preview",
  "gemini-pro-latest",
  "gemini-3-flash-preview",
  "gemini-flash-latest",
].filter((m): m is string => Boolean(m && m.trim()));

const cachedWinningModels = new Map<string, string>();
const modelsRejectingThinkingConfig = new Set<string>();

export function orderModelsWithCache(
  poolKey: string,
  candidates: string[]
): string[] {
  const unique = Array.from(new Set(candidates.filter((m) => m.trim().length > 0)));
  const cached = cachedWinningModels.get(poolKey);
  if (!cached || !unique.includes(cached)) {
    return unique;
  }
  return [cached, ...unique.filter((m) => m !== cached)];
}

export function recordWinningModel(poolKey: string, model: string): void {
  cachedWinningModels.set(poolKey, model);
}

export function invalidateWinningModel(poolKey: string, model: string): void {
  if (cachedWinningModels.get(poolKey) === model) {
    cachedWinningModels.delete(poolKey);
  }
}

export function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  label: string
): Promise<T> {
  if (timeoutMs <= 0) return promise;
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`TIMEOUT: "${label}" excedió ${timeoutMs}ms.`));
    }, timeoutMs);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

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

export function isFallbackableModelError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const status = (error as { status?: number }).status;
  if (
    status === 404 ||
    status === 429 ||
    status === 500 ||
    status === 503 ||
    status === 504
  ) {
    return true;
  }
  const msg = String((error as { message?: string }).message ?? "");
  return (
    msg.includes("404") ||
    msg.includes("NOT_FOUND") ||
    msg.includes("429") ||
    msg.includes("RESOURCE_EXHAUSTED") ||
    msg.includes("UNAVAILABLE") ||
    msg.includes("DEADLINE_EXCEEDED") ||
    msg.includes("TIMEOUT") ||
    msg.includes("overloaded") ||
    msg.includes("no longer available")
  );
}

export function isThinkingConfigRejectedError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const status = (error as { status?: number }).status;
  const msg = String((error as { message?: string }).message ?? "").toLowerCase();
  const isBadRequest =
    status === 400 ||
    msg.includes("invalid_argument") ||
    msg.includes("invalid argument");
  if (!isBadRequest) return false;
  // Algunos modelos (p. ej. flash-lite "latest") rechazan thinkingConfig con
  // un 400 INVALID_ARGUMENT genérico que no menciona la palabra "thinking".
  return (
    msg.includes("thinking") ||
    msg.includes("invalid_argument") ||
    msg.includes("invalid argument")
  );
}

export async function generateContentWithFallback(params: {
  ai: GoogleGenAI;
  models: string[];
  contents: string;
  config: GenerateContentConfig;
  poolKey?: string;
  timeoutMs?: number;
  lowLatency?: boolean;
}): Promise<{ text: string | undefined; modelUsed: string; latencyMs: number }> {
  const poolKey = params.poolKey ?? "default";
  const timeoutMs = params.timeoutMs ?? 15000;
  const orderedModels = orderModelsWithCache(poolKey, params.models);
  const startedAt = Date.now();
  let lastError: unknown;

  const wantsLowLatencyThinking = Boolean(
    params.lowLatency && !params.config.thinkingConfig
  );

  for (const model of orderedModels) {
    const useThinkingConfig =
      wantsLowLatencyThinking && !modelsRejectingThinkingConfig.has(model);
    const modelConfig: GenerateContentConfig = useThinkingConfig
      ? {
          ...params.config,
          thinkingConfig: { thinkingBudget: 0 },
        }
      : params.config;

    try {
      const response = await withTimeout(
        params.ai.models.generateContent({
          model,
          contents: params.contents,
          config: modelConfig,
        }),
        timeoutMs,
        model
      );
      recordWinningModel(poolKey, model);
      return {
        text: response.text,
        modelUsed: model,
        latencyMs: Date.now() - startedAt,
      };
    } catch (error) {
      if (useThinkingConfig && isThinkingConfigRejectedError(error)) {
        // El modelo rechazó thinkingConfig (400 INVALID_ARGUMENT): memorizarlo
        // para no repetir el 400 y reintentar de inmediato sin thinkingConfig.
        modelsRejectingThinkingConfig.add(model);
        try {
          const retryConfig: GenerateContentConfig = { ...params.config };
          delete retryConfig.thinkingConfig;
          const retryResponse = await withTimeout(
            params.ai.models.generateContent({
              model,
              contents: params.contents,
              config: retryConfig,
            }),
            timeoutMs,
            model
          );
          recordWinningModel(poolKey, model);
          return {
            text: retryResponse.text,
            modelUsed: model,
            latencyMs: Date.now() - startedAt,
          };
        } catch (retryErr) {
          lastError = retryErr;
          invalidateWinningModel(poolKey, model);
          if (!isFallbackableModelError(retryErr)) {
            throw retryErr;
          }
          console.warn(
            `[Gemini] Modelo "${model}" falló en reintento; intentando siguiente modelo...`
          );
          continue;
        }
      }

      lastError = error;
      invalidateWinningModel(poolKey, model);
      if (!isFallbackableModelError(error)) {
        throw error;
      }
      console.warn(
        `[Gemini] Modelo "${model}" no disponible, sin cuota o lento; intentando siguiente modelo...`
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
