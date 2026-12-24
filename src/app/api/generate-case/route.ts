import { NextResponse } from "next/server";
import { ZodError } from "zod";
import {
  FLASH_MODEL_CANDIDATES,
  generateContentWithFallback,
  getGeminiClient,
  MissingApiKeyError,
  parseModelJson,
} from "@/lib/gemini";
import { buildCaseGeneratorSystemPrompt } from "@/lib/prompts";
import { requireApiAuth } from "@/lib/supabase/server";
import {
  GenerateCaseRequestSchema,
  GeneratedCaseSchema,
} from "@/types/mediation";

export const maxDuration = 60;

function sanitizeOptionalString(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function sanitizeOptionalStringArray(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const cleaned = value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
  return cleaned.length > 0 ? cleaned : undefined;
}

function sanitizeTemasPotencialesAgenda(
  value: unknown
): Array<{ tema: string; complejidad: "baja" | "media" | "alta" }> | undefined {
  if (!Array.isArray(value)) return undefined;
  const cleaned: Array<{ tema: string; complejidad: "baja" | "media" | "alta" }> = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const obj = item as Record<string, unknown>;
    const tema = sanitizeOptionalString(obj.tema);
    if (!tema) continue;
    const rawComp =
      typeof obj.complejidad === "string"
        ? obj.complejidad.trim().toLowerCase()
        : "";
    const complejidad: "baja" | "media" | "alta" =
      rawComp === "baja" || rawComp === "media" || rawComp === "alta"
        ? rawComp
        : "media";
    cleaned.push({ tema, complejidad });
  }
  return cleaned.length > 0 ? cleaned : undefined;
}

export async function POST(request: Request) {
  try {
    const authResult = await requireApiAuth();
    if (authResult instanceof NextResponse) return authResult;

    const body: unknown = await request.json();
    const { rawCaseText, materia, difficulty } =
      GenerateCaseRequestSchema.parse(body);

    const ai = getGeminiClient();

    const userPrompt = `Materia solicitada: ${materia}
Modalidad: ${difficulty}
Descripción libre del caso proporcionada por la persona usuaria:
"""
${rawCaseText}
"""

Genera el caso estructurado completo en JSON respetando estrictamente la materia "${materia}" y las reglas del sistema.`;

    const response = await generateContentWithFallback({
      ai,
      models: FLASH_MODEL_CANDIDATES,
      contents: userPrompt,
      config: {
        systemInstruction: buildCaseGeneratorSystemPrompt(difficulty),
        responseMimeType: "application/json",
        temperature: 0.7,
      },
    });

    const parsed = parseModelJson(response.text) as Record<string, unknown>;

    // Normalize numeric edge cases and optional enriched fields before strict Zod validation
    for (const key of ["avatarA", "avatarB"] as const) {
      const av = parsed?.[key] as Record<string, unknown> | undefined;
      if (!av || typeof av !== "object") continue;

      if (typeof av.estresInicial === "number") {
        av.estresInicial = Math.min(
          90,
          Math.max(30, Math.round(av.estresInicial))
        );
      }
      if (typeof av.edad === "number") {
        av.edad = Math.min(99, Math.max(18, Math.round(av.edad)));
      }

      const contextoPrevio = sanitizeOptionalString(av.contextoPrevio);
      if (contextoPrevio) av.contextoPrevio = contextoPrevio;
      else delete av.contextoPrevio;

      const trampaPruebaRealidad = sanitizeOptionalString(
        av.trampaPruebaRealidad
      );
      if (trampaPruebaRealidad) av.trampaPruebaRealidad = trampaPruebaRealidad;
      else delete av.trampaPruebaRealidad;

      const tercerosAfectados = sanitizeOptionalStringArray(
        av.tercerosAfectados
      );
      if (tercerosAfectados) av.tercerosAfectados = tercerosAfectados;
      else delete av.tercerosAfectados;

      const criteriosObjetivos = sanitizeOptionalStringArray(
        av.criteriosObjetivos
      );
      if (criteriosObjetivos) av.criteriosObjetivos = criteriosObjetivos;
      else delete av.criteriosObjetivos;
    }

    const temasPotencialesAgenda = sanitizeTemasPotencialesAgenda(
      parsed.temasPotencialesAgenda
    );
    if (temasPotencialesAgenda) {
      parsed.temasPotencialesAgenda = temasPotencialesAgenda;
    } else {
      delete parsed.temasPotencialesAgenda;
    }

    const validatedCase = GeneratedCaseSchema.parse(parsed);

    return NextResponse.json({
      case: {
        ...validatedCase,
        id: `custom-${Date.now()}`,
        isCustom: true,
      },
    });
  } catch (error) {
    if (error instanceof MissingApiKeyError) {
      return NextResponse.json(
        {
          code: "MISSING_API_KEY",
          error: error.message,
        },
        { status: 503 }
      );
    }

    if (error instanceof ZodError) {
      return NextResponse.json(
        {
          code: "VALIDATION_ERROR",
          error: "Los datos del caso no cumplen con el formato requerido.",
          details: error.flatten(),
        },
        { status: 400 }
      );
    }

    console.error("[/api/generate-case] Error:", error);
    return NextResponse.json(
      {
        code: "INTERNAL_ERROR",
        error:
          error instanceof Error
            ? error.message
            : "No se pudo generar el caso con IA.",
      },
      { status: 500 }
    );
  }
}
