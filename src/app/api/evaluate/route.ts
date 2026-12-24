import { NextResponse } from "next/server";
import { ZodError } from "zod";
import {
  generateContentWithFallback,
  getGeminiClient,
  MissingApiKeyError,
  parseModelJson,
  PRO_MODEL_CANDIDATES,
} from "@/lib/gemini";
import {
  buildEvaluatorSystemPrompt,
  buildEvaluatorUserPayload,
} from "@/lib/prompts";
import { formatRagContextForPrompt, retrieveRagContext } from "@/lib/rag";
import {
  calculateRubricScore,
  getSkippedCriteriaForInitialStage,
  sanitizeRubricCriteria,
} from "@/lib/rubric";
import { requireApiAuth } from "@/lib/supabase/server";
import {
  EvaluateRequestSchema,
  EvaluationResponseSchema,
  type RubricCriterionEvaluation,
} from "@/types/mediation";

export const maxDuration = 120;

export async function POST(request: Request) {
  try {
    const authResult = await requireApiAuth();
    if (authResult instanceof NextResponse) return authResult;

    const body: unknown = await request.json();
    const payload = EvaluateRequestSchema.parse(body);

    const initialStage = payload.initialStage ?? 1;
    const skippedIds = new Set(getSkippedCriteriaForInitialStage(initialStage));
    const skippedObservation =
      "Etapa previa dada por cubierta al iniciar en Etapa " +
      initialStage +
      " (práctica enfocada — calificación base 4 automática).";
    const skippedEvidence = "Práctica enfocada desde Etapa " + initialStage;

    const ai = getGeminiClient();

    const ragQueryParts = [
      payload.mediationCase.titulo,
      payload.mediationCase.materia,
      payload.institutionMode === "privado"
        ? "centro privado honorarios"
        : "centro público PJNL gratuito",
      "rúbrica evaluación DAM narración clarificación opciones evaluación cierre convenio",
    ];
    if (payload.mediationCase.involucraNNA) {
      ragQueryParts.push("NNA interés superior Art. 97");
    }
    if (
      payload.noAgreementScenario ||
      payload.convenio.tipoCierre === "sin_acuerdo"
    ) {
      ragQueryParts.push("cierre sin acuerdo");
    }

    const ragChunks = await retrieveRagContext({
      query: ragQueryParts.join(" "),
      stage: 0,
      matchCount: 8,
      minSimilarity: 0.34,
      embedTimeoutMs: 4500,
      rpcTimeoutMs: 3000,
    });
    const ragContext = formatRagContextForPrompt(ragChunks);

    const response = await generateContentWithFallback({
      ai,
      models: PRO_MODEL_CANDIDATES,
      contents: buildEvaluatorUserPayload(payload),
      poolKey: "evaluate",
      timeoutMs: 60000,
      lowLatency: false,
      config: {
        systemInstruction: buildEvaluatorSystemPrompt(ragContext),
        responseMimeType: "application/json",
        temperature: 0.2,
      },
    });

    const parsed = parseModelJson(response.text) as Record<string, unknown>;

    // Coerce any non-standard scores returned by the LLM to official discrete values (0, 1, 4, 5, "N/A")
    if (Array.isArray(parsed.criterios)) {
      parsed.criterios = parsed.criterios.map((raw) => {
        const item = raw as Record<string, unknown>;
        const id = Number(item.id);
        let score: unknown = item.score;

        if (score === "N/A" || score === "n/a" || score === "NA") {
          score = id === 13 || id === 14 || id === 15 ? "N/A" : 0;
        } else {
          const num = Number(score);
          if (!Number.isFinite(num)) score = 0;
          else if (num <= 0) score = 0;
          else if (num <= 2) score = 1;
          else if (num <= 4) score = 4;
          else score = 5;
        }

        // Criterion 5 is self-assessed by default 4
        if (id === 5) {
          score = 4;
        }

        if (skippedIds.has(id)) {
          return {
            id,
            score: 4,
            observacion: skippedObservation,
            evidencia: skippedEvidence,
          };
        }

        return {
          id,
          score,
          observacion:
            typeof item.observacion === "string" && item.observacion.trim()
              ? item.observacion.trim()
              : "Evaluado conforme a la transcripción de la sesión.",
          evidencia:
            typeof item.evidencia === "string" ? item.evidencia.trim() : "",
        };
      });

      const sanitized = sanitizeRubricCriteria(
        parsed.criterios as RubricCriterionEvaluation[]
      );

      // Guarantee skipped criteria keep automatic base 4 even if omitted by the LLM output
      parsed.criterios = sanitized.map((criterion) =>
        skippedIds.has(criterion.id)
          ? {
              id: criterion.id,
              score: 4,
              observacion: skippedObservation,
              evidencia: skippedEvidence,
            }
          : criterion
      );
    }

    const validated = EvaluationResponseSchema.parse(parsed);
    const calculation = calculateRubricScore(validated.criterios);

    return NextResponse.json({
      evaluation: {
        ...validated,
        evaluadoEn: new Date().toISOString(),
      },
      summary: calculation,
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
          error: "La evaluación recibida no cumple con la rúbrica oficial de 20 criterios.",
          details: error.flatten(),
        },
        { status: 400 }
      );
    }

    console.error("[/api/evaluate] Error:", error);
    return NextResponse.json(
      {
        code: "INTERNAL_ERROR",
        error:
          error instanceof Error
            ? error.message
            : "Error al evaluar la sesión de mediación.",
      },
      { status: 500 }
    );
  }
}
