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
  buildChatRoomSystemPrompt,
  formatConversationForChatRoom,
} from "@/lib/prompts";
import {
  ChatRoomRequestSchema,
  ChatRoomResponseSchema,
} from "@/types/mediation";

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    const payload = ChatRoomRequestSchema.parse(body);

    const ai = getGeminiClient();

    const systemInstruction = buildChatRoomSystemPrompt({
      mediationCase: payload.mediationCase,
      difficulty: payload.difficulty,
      tutorMode: payload.tutorMode,
      caucusTarget: payload.caucusTarget,
      recipient: payload.recipient,
      currentStage: payload.currentStage,
      avatarAState: payload.avatarAState,
      avatarBState: payload.avatarBState,
      lastSpeaker: payload.lastSpeaker,
      rotafolio: payload.rotafolio,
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
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        temperature: 0.75,
      },
    });

    const parsed = parseModelJson(response.text) as Record<string, unknown>;

    // Enforce hard invariants before Zod validation
    if (payload.caucusTarget) {
      parsed.speaker = payload.caucusTarget;
      // Preserve absent party's state untouched during caucus
      if (payload.caucusTarget === "avatarA") {
        parsed.avatarBState = payload.avatarBState;
      } else {
        parsed.avatarAState = payload.avatarAState;
      }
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
