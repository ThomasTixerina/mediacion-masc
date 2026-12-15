import { NextResponse } from "next/server";
import { ZodError } from "zod";
import {
  FLASH_MODEL_CANDIDATES,
  generateContentWithFallback,
  getGeminiClient,
  MissingApiKeyError,
  parseModelJson,
} from "@/lib/gemini";
import {
  mergeDamChecklistsMonotonic,
  normalizeDamChecklist,
} from "@/lib/damStructure";
import {
  buildChatRoomSystemPrompt,
  formatConversationForChatRoom,
} from "@/lib/prompts";
import { formatRagContextForPrompt, retrieveRagContext } from "@/lib/rag";
import { pickSafeCleanedText } from "@/lib/textClean";
import { requireApiAuth } from "@/lib/supabase/server";
import {
  ChatRoomRequestSchema,
  ChatRoomResponseSchema,
  DEFAULT_NARRATION_CHECKLIST,
  type NarrationChecklist,
} from "@/types/mediation";

export const maxDuration = 60;

export async function POST(request: Request) {
  const startedAt = Date.now();
  try {
    const authResult = await requireApiAuth();
    if (authResult instanceof NextResponse) return authResult;

    const body: unknown = await request.json();
    const payload = ChatRoomRequestSchema.parse(body);

    const ai = getGeminiClient();

    const normalizedInputDam = normalizeDamChecklist(payload.damChecklist);

    const ragQuery = `${payload.mediationCase.titulo} | Etapa ${payload.currentStage} | ${payload.mediatorInput}`;
    const ragChunks = await retrieveRagContext({
      query: ragQuery,
      stage: payload.currentStage,
      matchCount: 4,
      minSimilarity: 0.42,
    });
    const ragContext = formatRagContextForPrompt(ragChunks);

    const systemInstruction = buildChatRoomSystemPrompt({
      mediationCase: payload.mediationCase,
      difficulty: payload.difficulty,
      tutorMode: payload.tutorMode,
      caucusTarget: payload.caucusTarget,
      recipient: payload.recipient,
      currentStage: payload.currentStage,
      avatarAState: payload.avatarAState,
      avatarBState: payload.avatarBState,
      solicitante: payload.solicitante,
      damChecklist: normalizedInputDam,
      narrationChecklist:
        payload.narrationChecklist ?? DEFAULT_NARRATION_CHECKLIST,
      lastSpeaker: payload.lastSpeaker,
      rotafolio: payload.rotafolio,
      ragContext,
    });

    const historyText = formatConversationForChatRoom(
      payload.messages,
      payload.mediationCase,
      payload.caucusTarget
    );

    const recipientLabel = payload.caucusTarget
      ? `CAUCUS PRIVADO EXCLUSIVO con ${
          payload.caucusTarget === "avatarA"
            ? payload.mediationCase.avatarA.nombre
            : payload.mediationCase.avatarB.nombre
        }`
      : payload.recipient === "both"
        ? "Ambas partes"
        : payload.recipient === "avatarA"
          ? payload.mediationCase.avatarA.nombre
          : payload.mediationCase.avatarB.nombre;

    const userPrompt = `HISTORIAL VISIBLE DE LA SESIÓN:
${historyText}

NUEVA INTERVENCIÓN DEL MEDIADOR (dirigida a: ${recipientLabel}):
"""
${payload.mediatorInput}
"""

Responde exclusivamente en formato JSON estricto como el avatar correspondiente.`;

    const response = await generateContentWithFallback({
      ai,
      models: FLASH_MODEL_CANDIDATES,
      contents: userPrompt,
      poolKey: "chat-room",
      timeoutMs: 14000,
      lowLatency: true,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        temperature: 0.75,
        maxOutputTokens: 1500,
      },
    });

    const parsed = parseModelJson(response.text) as Record<string, unknown>;

    // Normalize replies array & enforce hard invariants before Zod validation
    let normalizedReplies: Array<{ speaker: "avatarA" | "avatarB"; message: string }> = [];

    if (Array.isArray(parsed.replies)) {
      for (const item of parsed.replies) {
        if (
          item &&
          typeof item === "object" &&
          ((item as Record<string, unknown>).speaker === "avatarA" ||
            (item as Record<string, unknown>).speaker === "avatarB") &&
          typeof (item as Record<string, unknown>).message === "string" &&
          String((item as Record<string, unknown>).message).trim().length > 0
        ) {
          normalizedReplies.push({
            speaker: (item as Record<string, unknown>).speaker as
              | "avatarA"
              | "avatarB",
            message: String((item as Record<string, unknown>).message).trim(),
          });
        }
      }
    }

    if (
      normalizedReplies.length === 0 &&
      (parsed.speaker === "avatarA" || parsed.speaker === "avatarB") &&
      typeof parsed.message === "string" &&
      parsed.message.trim().length > 0
    ) {
      normalizedReplies = [
        {
          speaker: parsed.speaker,
          message: parsed.message.trim(),
        },
      ];
    }

    if (payload.caucusTarget) {
      const targetMsg =
        normalizedReplies.find((r) => r.speaker === payload.caucusTarget)
          ?.message ??
        normalizedReplies[0]?.message ??
        (typeof parsed.message === "string" ? parsed.message.trim() : "");

      normalizedReplies = [
        {
          speaker: payload.caucusTarget,
          message: targetMsg,
        },
      ];
      // Preserve absent party's state untouched during caucus
      if (payload.caucusTarget === "avatarA") {
        parsed.avatarBState = payload.avatarBState;
      } else {
        parsed.avatarAState = payload.avatarAState;
      }
    } else if (normalizedReplies.length > 2) {
      normalizedReplies = normalizedReplies.slice(0, 2);
    }

    if (normalizedReplies.length > 0) {
      parsed.replies = normalizedReplies;
      parsed.speaker = normalizedReplies[0].speaker;
      parsed.message = normalizedReplies[0].message;
    }

    // Merge DAM checklist monotonically across all 26 subitems so completed points never regress
    const mergedDam = mergeDamChecklistsMonotonic(
      normalizedInputDam,
      parsed.damChecklist
    );
    parsed.damChecklist = mergedDam;

    // Merge Narration checklist monotonically so completed milestones never regress
    const prevNarration: NarrationChecklist =
      payload.narrationChecklist ?? DEFAULT_NARRATION_CHECKLIST;
    const rawNarration = (parsed.narrationChecklist ?? {}) as Partial<
      Record<keyof NarrationChecklist, unknown>
    >;
    const mergedNarration: NarrationChecklist = {
      turnoInicioAcordado:
        prevNarration.turnoInicioAcordado ||
        Boolean(rawNarration.turnoInicioAcordado),
      narracionParteA:
        prevNarration.narracionParteA || Boolean(rawNarration.narracionParteA),
      preguntasParteA:
        prevNarration.preguntasParteA || Boolean(rawNarration.preguntasParteA),
      parafraseoYValidacionA:
        prevNarration.parafraseoYValidacionA ||
        Boolean(rawNarration.parafraseoYValidacionA),
      transicionYNarracionB:
        prevNarration.transicionYNarracionB ||
        Boolean(rawNarration.transicionYNarracionB),
      preguntasParafraseoB:
        prevNarration.preguntasParafraseoB ||
        Boolean(rawNarration.preguntasParafraseoB),
      resumenIntegrador:
        prevNarration.resumenIntegrador ||
        Boolean(rawNarration.resumenIntegrador),
    };
    parsed.narrationChecklist = mergedNarration;

    if (
      parsed.directorAction !== "RESPOND_NOW" &&
      parsed.directorAction !== "LISTEN_AND_WAIT"
    ) {
      parsed.directorAction = "RESPOND_NOW";
    }

    if (!payload.tutorMode) {
      parsed.tutorHint = null;
    }

    for (const key of ["avatarAState", "avatarBState"] as const) {
      const st = parsed?.[key] as Record<string, unknown> | undefined;
      if (st && typeof st.estres === "number") {
        st.estres = Math.min(100, Math.max(0, Math.round(st.estres)));
      }
    }

    if (typeof parsed.suggestedStage === "number") {
      parsed.suggestedStage = Math.min(
        6,
        Math.max(1, Math.round(parsed.suggestedStage))
      );
    }

    parsed.cleanedMediatorText = pickSafeCleanedText(
      payload.mediatorInput,
      typeof parsed.cleanedMediatorText === "string"
        ? parsed.cleanedMediatorText
        : null
    );
    parsed.latencyMs = Date.now() - startedAt;
    parsed.modelUsed = response.modelUsed;
    parsed.ragHitsCount = ragChunks.length;

    const validated = ChatRoomResponseSchema.parse(parsed);
    return NextResponse.json(validated);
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
          error: "Error al validar el intercambio en la sala de mediación.",
          details: error.flatten(),
        },
        { status: 400 }
      );
    }

    console.error("[/api/chat-room] Error:", error);
    return NextResponse.json(
      {
        code: "INTERNAL_ERROR",
        error:
          error instanceof Error
            ? error.message
            : "Error al generar la respuesta de los participantes.",
      },
      { status: 500 }
    );
  }
}
