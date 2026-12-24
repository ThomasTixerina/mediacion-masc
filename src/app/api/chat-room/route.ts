import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { mergeDamChecklistsMonotonic } from "@/lib/damStructure";
import { pickGauntletChallengeForTurn } from "@/lib/gauntletChallenges";
import {
  FLASH_MODEL_CANDIDATES,
  generateContentWithFallback,
  getGeminiClient,
  MissingApiKeyError,
  parseModelJson,
} from "@/lib/gemini";
import {
  buildChatRoomSystemPrompt,
  formatConversationForChatRoom,
} from "@/lib/prompts";
import { formatRagContextForPrompt, retrieveRagContext } from "@/lib/rag";
import {
  canAutoAdvanceStage,
  legacyNarrationToStage2,
  mergeStageChecklistsDelta,
  normalizeStageChecklists,
  syncLegacyNarrationChecklist,
} from "@/lib/stageStructure";
import { requireApiAuth } from "@/lib/supabase/server";
import { normalizeMediationText, pickSafeCleanedText } from "@/lib/textClean";
import {
  ChatRoomRequestSchema,
  ChatRoomResponseSchema,
  DEFAULT_CAUCUS_MEMORY,
  DEFAULT_STAGE_ALERTS,
  EmotionSchema,
  type CaucusMemory,
  type CaucusNotesDelta,
  type StageAlerts,
} from "@/types/mediation";

export const maxDuration = 60;

const STAGE_ALERT_KEYS = [
  "interrupcionOcurrida",
  "interrupcionIgnorada",
  "transicionCondicionadaDetectada",
  "temaCulpabilizadorDetectado",
  "omisionConsignaLluvia",
  "mediadorPropusoSolucion",
  "presionIndebidaCierre",
  "posibleFugaCaucus",
] as const;

function appendUniqueStrings(existing: string[], additions?: unknown): string[] {
  const result = [...existing];
  if (!Array.isArray(additions)) return result;

  const seen = new Set(result.map((s) => s.trim().toLowerCase()));
  for (const item of additions) {
    if (typeof item !== "string") continue;
    const cleaned = item.trim();
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(cleaned);
    }
  }
  return result;
}

function mergeStageAlerts(
  prev?: Partial<StageAlerts>,
  delta?: unknown,
  full?: unknown
): StageAlerts {
  const deltaObj =
    delta && typeof delta === "object"
      ? (delta as Record<string, unknown>)
      : {};
  const fullObj =
    full && typeof full === "object" ? (full as Record<string, unknown>) : {};

  const merged: StageAlerts = { ...DEFAULT_STAGE_ALERTS };
  for (const key of STAGE_ALERT_KEYS) {
    merged[key] =
      Boolean(prev?.[key]) || Boolean(deltaObj[key]) || Boolean(fullObj[key]);
  }
  return merged;
}

function cloneCaucusMemory(raw?: CaucusMemory): CaucusMemory {
  const base = raw ?? DEFAULT_CAUCUS_MEMORY;
  return {
    avatarA: {
      ocurrido: Boolean(base.avatarA?.ocurrido),
      turnos: Math.max(0, Math.round(base.avatarA?.turnos ?? 0)),
      resumenPrivado: [...(base.avatarA?.resumenPrivado ?? [])],
      autorizadoCompartir: [...(base.avatarA?.autorizadoCompartir ?? [])],
    },
    avatarB: {
      ocurrido: Boolean(base.avatarB?.ocurrido),
      turnos: Math.max(0, Math.round(base.avatarB?.turnos ?? 0)),
      resumenPrivado: [...(base.avatarB?.resumenPrivado ?? [])],
      autorizadoCompartir: [...(base.avatarB?.autorizadoCompartir ?? [])],
    },
  };
}

export async function POST(request: Request) {
  const startedAt = Date.now();
  try {
    const authResult = await requireApiAuth();
    if (authResult instanceof NextResponse) return authResult;

    const body: unknown = await request.json();
    const payload = ChatRoomRequestSchema.parse(body);

    const ai = getGeminiClient();

    const normalizedChecklists = normalizeStageChecklists(
      payload.stageChecklists,
      payload.damChecklist,
      payload.narrationChecklist
    );
    const prevAlerts = mergeStageAlerts(payload.stageAlerts);
    const updatedCaucusMemory = cloneCaucusMemory(payload.caucusMemory);

    const mediatorWordCount = payload.mediatorInput
      .trim()
      .split(/\s+/)
      .filter(Boolean).length;
    const ragQuery = `${payload.mediationCase.titulo} | Etapa ${payload.currentStage} | ${payload.mediatorInput}`;
    const ragChunks =
      mediatorWordCount < 4
        ? []
        : await retrieveRagContext({
            query: ragQuery,
            stage: payload.currentStage,
            matchCount: 3,
            minSimilarity: 0.42,
          });
    const ragContext = formatRagContextForPrompt(ragChunks);

    const totalMediatorTurns =
      payload.messages.filter((m) => m.sender === "mediator").length + 1;
    const shouldRefreshSummary =
      totalMediatorTurns >= 14 && totalMediatorTurns % 6 === 0;

    // Pick a controlled, randomized Gauntlet challenge for this turn when in Gauntlet joint mode
    const prevTriggeredGauntletIds = Array.isArray(payload.triggeredGauntletIds)
      ? payload.triggeredGauntletIds
      : [];
    const stageMediatorTurns = payload.messages.filter(
      (m) => m.sender === "mediator" && !m.isCaucus
    ).length;
    const activeGauntletChallenge =
      payload.difficulty === "gauntlet" && payload.caucusTarget === null
        ? pickGauntletChallengeForTurn({
            stage: payload.currentStage,
            triggeredIds: prevTriggeredGauntletIds,
            stageTurnCount: stageMediatorTurns,
            hasCaucusOccurred: Boolean(
              updatedCaucusMemory.avatarA.ocurrido ||
                updatedCaucusMemory.avatarB.ocurrido
            ),
            involvesNNA: payload.mediationCase.involucraNNA,
          })
        : null;

    const updatedTriggeredGauntletIds = activeGauntletChallenge
      ? Array.from(
          new Set([...prevTriggeredGauntletIds, activeGauntletChallenge.id])
        )
      : prevTriggeredGauntletIds;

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
      firstSpeaker: payload.firstSpeaker,
      institutionMode: payload.institutionMode,
      noAgreementScenario: payload.noAgreementScenario,
      stageChecklists: normalizedChecklists,
      stageAlerts: prevAlerts,
      caucusMemory: updatedCaucusMemory,
      lastSpeaker: payload.lastSpeaker,
      rotafolio: payload.rotafolio,
      convenio: payload.convenio,
      sessionRollingSummary: payload.sessionRollingSummary,
      shouldRefreshSummary,
      ragContext,
      activeGauntletChallenge,
    });

    const historyText = formatConversationForChatRoom(
      payload.messages,
      payload.mediationCase,
      payload.caucusTarget,
      payload.sessionRollingSummary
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
        maxOutputTokens: 1100,
      },
    });

    const parsed = parseModelJson(response.text) as Record<string, unknown>;

    // Normalize replies array and derive top-level speaker & message before Zod validation
    let normalizedReplies: Array<{
      speaker: "avatarA" | "avatarB";
      message: string;
    }> = [];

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

    // Fallback when model returned legacy speaker/message without replies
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
          message: targetMsg || "Lo escucho, adelante por favor.",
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

    if (normalizedReplies.length === 0) {
      const fallbackSpeaker =
        payload.caucusTarget ??
        (payload.recipient === "avatarA" || payload.recipient === "avatarB"
          ? payload.recipient
          : payload.firstSpeaker ?? payload.solicitante ?? "avatarA");
      normalizedReplies = [
        {
          speaker: fallbackSpeaker,
          message: "Lo escucho, continúe por favor.",
        },
      ];
    }

    parsed.replies = normalizedReplies;
    parsed.speaker = normalizedReplies[0].speaker;
    parsed.message = normalizedReplies[0].message;

    // Normalize checklistDelta and merge monotonically into stageChecklists
    const checklistDelta: string[] = Array.isArray(parsed.checklistDelta)
      ? Array.from(
          new Set(
            parsed.checklistDelta
              .filter((k): k is string => typeof k === "string")
              .map((k) => k.trim())
              .filter((k) => k.length > 0)
          )
        )
      : [];

    let mergedChecklists = mergeStageChecklistsDelta(
      normalizedChecklists,
      checklistDelta
    );

    // Backwards-compatible monotonic merge if model returned legacy checklist objects
    if (parsed.damChecklist && typeof parsed.damChecklist === "object") {
      mergedChecklists = {
        ...mergedChecklists,
        stage1: mergeDamChecklistsMonotonic(
          mergedChecklists.stage1,
          parsed.damChecklist
        ),
      };
    }

    if (
      checklistDelta.length === 0 &&
      parsed.narrationChecklist &&
      typeof parsed.narrationChecklist === "object"
    ) {
      const legacyStage2 = legacyNarrationToStage2(
        parsed.narrationChecklist as Record<string, boolean>
      );
      const nextStage2 = { ...mergedChecklists.stage2 };
      for (const k of Object.keys(nextStage2) as Array<keyof typeof nextStage2>) {
        nextStage2[k] = nextStage2[k] || legacyStage2[k];
      }
      mergedChecklists = {
        ...mergedChecklists,
        stage2: nextStage2,
      };
    }

    parsed.checklistDelta = checklistDelta;
    parsed.stageChecklists = mergedChecklists;
    parsed.damChecklist = mergedChecklists.stage1;
    parsed.narrationChecklist = syncLegacyNarrationChecklist(
      mergedChecklists.stage2
    );

    // Merge stageAlerts monotonically (boolean OR)
    const mergedAlerts = mergeStageAlerts(
      prevAlerts,
      parsed.stageAlertsDelta,
      parsed.stageAlerts
    );
    parsed.stageAlerts = mergedAlerts;

    // Update caucusMemory and caucusNotesDelta strictly when in caucus
    let normalizedCaucusNotesDelta: CaucusNotesDelta | null = null;
    if (payload.caucusTarget !== null) {
      const target = payload.caucusTarget;
      updatedCaucusMemory[target].ocurrido = true;
      updatedCaucusMemory[target].turnos += 1;

      const rawNotes = parsed.caucusNotesDelta;
      if (rawNotes && typeof rawNotes === "object") {
        const notesObj = rawNotes as Record<string, unknown>;
        const newPriv = appendUniqueStrings([], notesObj.resumenPrivado);
        const newAuth = appendUniqueStrings([], notesObj.autorizadoCompartir);

        if (newPriv.length > 0 || newAuth.length > 0) {
          updatedCaucusMemory[target].resumenPrivado = appendUniqueStrings(
            updatedCaucusMemory[target].resumenPrivado,
            newPriv
          );
          updatedCaucusMemory[target].autorizadoCompartir = appendUniqueStrings(
            updatedCaucusMemory[target].autorizadoCompartir,
            newAuth
          );
          normalizedCaucusNotesDelta = {
            party: target,
            resumenPrivado: newPriv.length > 0 ? newPriv : undefined,
            autorizadoCompartir: newAuth.length > 0 ? newAuth : undefined,
          };
        }
      }
    }
    parsed.caucusMemory = updatedCaucusMemory;
    parsed.caucusNotesDelta = normalizedCaucusNotesDelta;

    // Resolve firstSpeaker cleanly
    const rawFirstSpeaker = parsed.firstSpeaker;
    if (rawFirstSpeaker === "avatarA" || rawFirstSpeaker === "avatarB") {
      parsed.firstSpeaker = payload.firstSpeaker ?? rawFirstSpeaker;
    } else {
      parsed.firstSpeaker = payload.firstSpeaker ?? null;
    }

    // Preserve or update sessionRollingSummary
    if (
      typeof parsed.sessionRollingSummary === "string" &&
      parsed.sessionRollingSummary.trim().length > 0
    ) {
      parsed.sessionRollingSummary = parsed.sessionRollingSummary
        .trim()
        .slice(0, 1800);
    } else {
      parsed.sessionRollingSummary = payload.sessionRollingSummary ?? null;
    }

    if (
      parsed.directorAction !== "RESPOND_NOW" &&
      parsed.directorAction !== "LISTEN_AND_WAIT"
    ) {
      parsed.directorAction = "RESPOND_NOW";
    }

    if (!payload.tutorMode) {
      parsed.tutorHint = null;
    }

    // Sanitize avatar states safely
    for (const [key, fallback] of [
      ["avatarAState", payload.avatarAState],
      ["avatarBState", payload.avatarBState],
    ] as const) {
      const st = parsed[key] as Record<string, unknown> | undefined;
      const validEmotion =
        st && EmotionSchema.safeParse(st.emocion).success
          ? st.emocion
          : fallback.emocion;
      const validStress =
        st && typeof st.estres === "number" && Number.isFinite(st.estres)
          ? Math.min(100, Math.max(0, Math.round(st.estres)))
          : fallback.estres;
      parsed[key] = {
        emocion: validEmotion,
        estres: validStress,
      };
    }

    // Strict server-side auto-advance guard:
    // - Only allow currentStage + 1 when canAutoAdvanceStage passes.
    // - Never jump > 1 stage and never regress automatically.
    const rawSuggestedStage =
      typeof parsed.suggestedStage === "number" &&
      Number.isFinite(parsed.suggestedStage)
        ? Math.min(6, Math.max(1, Math.round(parsed.suggestedStage)))
        : payload.currentStage;

    let stageAdvanceBlockedReason: string | null = null;
    if (rawSuggestedStage > payload.currentStage) {
      const advanceCheck = canAutoAdvanceStage(
        payload.currentStage,
        mergedChecklists
      );
      if (advanceCheck.canAdvance) {
        parsed.suggestedStage = Math.min(6, payload.currentStage + 1);
      } else {
        parsed.suggestedStage = payload.currentStage;
        stageAdvanceBlockedReason =
          advanceCheck.missingCodes.length > 0
            ? `Avance automático bloqueado en Etapa ${payload.currentStage}. Faltan hitos obligatorios: ${advanceCheck.missingCodes.join(", ")}.`
            : `Avance automático no disponible desde Etapa ${payload.currentStage}.`;
      }
    } else {
      parsed.suggestedStage = payload.currentStage;
    }
    parsed.stageAdvanceBlockedReason = stageAdvanceBlockedReason;
    parsed.triggeredGauntletIds = updatedTriggeredGauntletIds;
    parsed.activeGauntletChallengeTitle = payload.tutorMode
      ? activeGauntletChallenge?.title ?? null
      : null;

    if (
      typeof parsed.detectedTechnique !== "string" ||
      parsed.detectedTechnique.trim().length === 0
    ) {
      parsed.detectedTechnique = "Intervención del mediador";
    } else {
      parsed.detectedTechnique = parsed.detectedTechnique.trim();
    }

    parsed.cleanedMediatorText =
      typeof parsed.cleanedMediatorText === "string" &&
      parsed.cleanedMediatorText.trim().length > 0
        ? pickSafeCleanedText(
            payload.mediatorInput,
            parsed.cleanedMediatorText
          )
        : normalizeMediationText(payload.mediatorInput);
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
