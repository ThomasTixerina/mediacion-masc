"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Brain,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  GraduationCap,
  Headphones,
  Loader2,
  Lock,
  MessageSquare,
  Mic,
  MicOff,
  Pause,
  Play,
  Radio,
  RotateCcw,
  Scale,
  Send,
  Unlock,
  Users,
  Volume2,
  VolumeX,
  Wrench,
  X,
  Zap,
} from "lucide-react";
import AvatarCard from "@/components/AvatarCard";
import DamThermometer, {
  getDamProgressPercent,
  getNarrationProgressPercent,
} from "@/components/DamThermometer";
import WorkspacePanel from "@/components/WorkspacePanel";
import {
  createSpeechRecognition,
  isSTTSupported,
  speakAvatarMessage,
  speakAvatarQueue,
  stopSpeaking,
  type SpeechRecognitionLike,
} from "@/lib/speech";
import { normalizeMediationText, pickSafeCleanedText } from "@/lib/textClean";
import {
  MEDIATION_STAGES,
  type AvatarState,
  type CaucusTarget,
  type ChatMessage,
  type ChatRoomResponse,
  type ConvenioState,
  type DamChecklist,
  type Difficulty,
  type MediationCase,
  type NarrationChecklist,
  type Recipient,
  type RotafolioState,
} from "@/types/mediation";

interface MediationRoomProps {
  mediationCase: MediationCase;
  difficulty: Difficulty;
  durationMinutes: 20 | 40 | 60;
  elapsedSeconds: number;
  currentStage: number;
  tutorMode: boolean;
  solicitante?: "avatarA" | "avatarB";
  damChecklist: DamChecklist;
  narrationChecklist: NarrationChecklist;
  avatarAState: AvatarState;
  avatarBState: AvatarState;
  messages: ChatMessage[];
  rotafolio: RotafolioState;
  convenio: ConvenioState;
  hasApiKey: boolean | null;
  isEvaluating: boolean;
  onTickSecond: () => void;
  onStageChange: (stage: number) => void;
  onToggleTutorMode: () => void;
  onNewTurn: (params: {
    mediatorMessage: ChatMessage;
    avatarMessages: ChatMessage[];
    avatarAState: AvatarState;
    avatarBState: AvatarState;
    suggestedStage: number;
    damChecklist?: DamChecklist;
    narrationChecklist?: NarrationChecklist;
  }) => void;
  onAppendSystemMessage: (content: string, caucusTarget: CaucusTarget) => void;
  onUpdateRotafolio: (next: RotafolioState) => void;
  onUpdateConvenio: (next: ConvenioState) => void;
  onFinishAndEvaluate: () => void;
  onResetCurrentSession: () => void;
  onExitToLobby: () => void;
}

const SILENCE_TRIGGER_OPTIONS = [1800, 2000, 3000] as const;
const DEFAULT_SILENCE_TRIGGER_MS = 2000;

export default function MediationRoom({
  mediationCase,
  difficulty,
  durationMinutes,
  elapsedSeconds,
  currentStage,
  tutorMode,
  solicitante,
  damChecklist,
  narrationChecklist,
  avatarAState,
  avatarBState,
  messages,
  rotafolio,
  convenio,
  hasApiKey,
  isEvaluating,
  onTickSecond,
  onStageChange,
  onToggleTutorMode,
  onNewTurn,
  onAppendSystemMessage,
  onUpdateRotafolio,
  onUpdateConvenio,
  onFinishAndEvaluate,
  onResetCurrentSession,
  onExitToLobby,
}: MediationRoomProps) {
  const [input, setInput] = useState("");
  const [interimTranscript, setInterimTranscript] = useState("");
  const [recipient, setRecipient] = useState<Recipient>("both");
  const [caucusTarget, setCaucusTarget] = useState<CaucusTarget>(null);
  const [isSending, setIsSending] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [roomError, setRoomError] = useState<string | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const [listeningStatusNote, setListeningStatusNote] = useState<string | null>(
    null
  );

  // Audio TTS & Mesa Viva (Hands-Free 3s VAD) states
  const [isMuted, setIsMuted] = useState(false);
  const [speakingRole, setSpeakingRole] = useState<"avatarA" | "avatarB" | null>(
    null
  );
  const [mesaVivaActive, setMesaVivaActive] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [audioLevel, setAudioLevel] = useState(0);
  const [hasSpokenInTurn, setHasSpokenInTurn] = useState(false);
  const [silenceProgressMs, setSilenceProgressMs] = useState(0);
  const [silenceTriggerMs, setSilenceTriggerMs] = useState<number>(
    DEFAULT_SILENCE_TRIGGER_MS
  );
  const [lastTurnTelemetry, setLastTurnTelemetry] = useState<{
    latencyMs: number;
    modelUsed?: string;
    ragHitsCount?: number;
  } | null>(null);
  const [canRetrySend, setCanRetrySend] = useState(false);

  const [teachTarget, setTeachTarget] = useState<{
    messageId: string;
    senderName: string;
    excerpt: string;
  } | null>(null);
  const [teachTitle, setTeachTitle] = useState("");
  const [teachLesson, setTeachLesson] = useState("");
  const [teachStage, setTeachStage] = useState<number>(0);
  const [teachKind, setTeachKind] = useState<
    "avatar_correction" | "evaluator_rule" | "rubric_note" | "style_preference"
  >("avatar_correction");
  const [isSavingTeach, setIsSavingTeach] = useState(false);
  const [teachFeedback, setTeachFeedback] = useState<{
    type: "ok" | "error";
    text: string;
  } | null>(null);

  // Hardware & VAD refs
  const mesaVivaRef = useRef(false);
  const silenceTriggerMsRef = useRef(DEFAULT_SILENCE_TRIGGER_MS);
  const activeAbortRef = useRef<AbortController | null>(null);
  const lastFailedTextRef = useRef<string | null>(null);
  const inputRef = useRef(input);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioContextRef = useRef<AudioContext | null>(null);
  const levelRafRef = useRef<number | null>(null);
  const recTimerRef = useRef<number | null>(null);
  const sendAfterStopRef = useRef<boolean>(false);
  const resumeTimerRef = useRef<number | null>(null);

  // VAD internal tracking refs
  const speechDetectedRef = useRef(false);
  const speechFramesRef = useRef(0);
  const lastVoiceTimestampRef = useRef<number>(0);
  const ambientSamplesRef = useRef<number[]>([]);
  const ambientFloorRef = useRef<number>(8);
  const vadTriggeredRef = useRef(false);

  // Optional parallel Web Speech API live preview
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const livePreviewRef = useRef("");

  // Timer pause state & inline reset confirm
  const [timerPaused, setTimerPaused] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  // Mobile responsive tab ("sala" vs "panel")
  const [mobileView, setMobileView] = useState<"sala" | "panel">("sala");

  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    inputRef.current = input;
  }, [input]);

  useEffect(() => {
    silenceTriggerMsRef.current = silenceTriggerMs;
  }, [silenceTriggerMs]);

  const handleCancelActiveRequest = useCallback(() => {
    if (activeAbortRef.current) {
      activeAbortRef.current.abort();
      activeAbortRef.current = null;
    }
  }, []);

  const clearResumeTimer = useCallback(() => {
    if (resumeTimerRef.current !== null) {
      window.clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = null;
    }
  }, []);

  const cleanupAudioHardware = useCallback(() => {
    if (levelRafRef.current !== null) {
      window.cancelAnimationFrame(levelRafRef.current);
      levelRafRef.current = null;
    }
    if (recTimerRef.current !== null) {
      window.clearInterval(recTimerRef.current);
      recTimerRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.stop();
      } catch {
        // Ignore
      }
      recognitionRef.current = null;
    }
    setAudioLevel(0);
    setRecordingSeconds(0);
    setIsListening(false);
    setHasSpokenInTurn(false);
    setSilenceProgressMs(0);
    speechDetectedRef.current = false;
    speechFramesRef.current = 0;
    vadTriggeredRef.current = false;
  }, []);

  const deactivateMesaViva = useCallback(() => {
    mesaVivaRef.current = false;
    setMesaVivaActive(false);
    clearResumeTimer();
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      try {
        mediaRecorderRef.current.onstop = null;
        mediaRecorderRef.current.stop();
      } catch {
        // Ignore
      }
    }
    cleanupAudioHardware();
  }, [cleanupAudioHardware, clearResumeTimer]);

  useEffect(() => {
    return () => {
      activeAbortRef.current?.abort();
      stopSpeaking();
      deactivateMesaViva();
    };
  }, [deactivateMesaViva]);

  // Countdown timer tick
  useEffect(() => {
    if (timerPaused || isEvaluating) return;
    const totalSeconds = durationMinutes * 60;
    if (elapsedSeconds >= totalSeconds) return;

    const id = window.setInterval(() => {
      onTickSecond();
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerPaused, isEvaluating, durationMinutes, elapsedSeconds, onTickSecond]);

  // Auto-scroll chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, isSending, isTranscribing]);

  const remainingSeconds = Math.max(0, durationMinutes * 60 - elapsedSeconds);
  const formattedRemaining = `${Math.floor(remainingSeconds / 60)
    .toString()
    .padStart(2, "0")}:${(remainingSeconds % 60).toString().padStart(2, "0")}`;
  const isTimeLow = remainingSeconds <= 300;

  // Equity monitor calculation
  const equityStats = useMemo(() => {
    const aMsgs = messages.filter((m) => m.sender === "avatarA");
    const bMsgs = messages.filter((m) => m.sender === "avatarB");
    const total = aMsgs.length + bMsgs.length;
    if (total === 0) {
      return { pctA: 50, pctB: 50, turnsA: 0, turnsB: 0, imbalanced: false };
    }
    const pctA = Math.round((aMsgs.length / total) * 100);
    const pctB = 100 - pctA;
    const imbalanced = total >= 4 && Math.abs(pctA - pctB) >= 34;
    return {
      pctA,
      pctB,
      turnsA: aMsgs.length,
      turnsB: bMsgs.length,
      imbalanced,
    };
  }, [messages]);

  const latestTutorHint = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].tutorHint) {
        return {
          hint: messages[i].tutorHint as string,
          technique: messages[i].detectedTechnique ?? null,
        };
      }
    }
    return null;
  }, [messages]);

  const lastAvatarSpeaker = useMemo<"avatarA" | "avatarB" | null>(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].sender === "avatarA" || messages[i].sender === "avatarB") {
        return messages[i].sender as "avatarA" | "avatarB";
      }
    }
    return null;
  }, [messages]);

  const startMicrophoneRef = useRef<() => Promise<void>>(async () => {});

  const scheduleMesaVivaResume = useCallback(
    (delayMs = 450) => {
      clearResumeTimer();
      if (!mesaVivaRef.current) return;
      resumeTimerRef.current = window.setTimeout(() => {
        resumeTimerRef.current = null;
        if (mesaVivaRef.current) {
          void startMicrophoneRef.current();
        }
      }, delayMs);
    },
    [clearResumeTimer]
  );

  const handleToggleCaucus = (target: "avatarA" | "avatarB") => {
    stopSpeaking();
    deactivateMesaViva();
    setSpeakingRole(null);
    if (caucusTarget === target) {
      setCaucusTarget(null);
      setRecipient("both");
      onAppendSystemMessage(
        `Fin de sesión privada (Caucus) con ${
          target === "avatarA"
            ? mediationCase.avatarA.nombre
            : mediationCase.avatarB.nombre
        }. Ambas partes regresan a la sesión conjunta.`,
        null
      );
    } else {
      setCaucusTarget(target);
      setRecipient(target);
      onAppendSystemMessage(
        `Inicio de sesión privada (Caucus) exclusivamente con ${
          target === "avatarA"
            ? mediationCase.avatarA.nombre
            : mediationCase.avatarB.nombre
        }. La otra parte espera fuera de sala y no escucha esta conversación.`,
        target
      );
    }
  };

  const handlePlayMessageAudio = (role: "avatarA" | "avatarB", text: string) => {
    const gender =
      role === "avatarA"
        ? mediationCase.avatarA.genero
        : mediationCase.avatarB.genero;
    speakAvatarMessage({
      text,
      role,
      gender,
      onStart: () => setSpeakingRole(role),
      onEnd: () => setSpeakingRole(null),
    });
  };

  const handleSend = useCallback(
    async (customText?: string) => {
      const normalized = normalizeMediationText(customText ?? inputRef.current);
      if (!normalized || isSending || isEvaluating) return;

      stopSpeaking();
      activeAbortRef.current?.abort();
      setSpeakingRole(null);
      setRoomError(null);
      setMicError(null);
      setCanRetrySend(false);
      setListeningStatusNote(null);
      setIsSending(true);
      if (!customText) {
        setInput("");
      }
      setInterimTranscript("");
      livePreviewRef.current = "";

      const effectiveRecipient: Recipient = caucusTarget ?? recipient;

      const mediatorMessage: ChatMessage = {
        id: `msg-med-${Date.now()}`,
        sender: "mediator",
        content: normalized,
        timestamp: new Date().toISOString(),
        recipient: effectiveRecipient,
        isCaucus: caucusTarget !== null,
        caucusTarget,
      };

      const controller = new AbortController();
      activeAbortRef.current = controller;
      const timeoutId = window.setTimeout(() => controller.abort(), 18000);

      try {
        const res = await fetch("/api/chat-room", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            mediationCase: {
              titulo: mediationCase.titulo,
              materia: mediationCase.materia,
              involucraNNA: mediationCase.involucraNNA,
              resumenPublico: mediationCase.resumenPublico,
              avatarA: mediationCase.avatarA,
              avatarB: mediationCase.avatarB,
            },
            messages,
            mediatorInput: normalized,
            recipient: effectiveRecipient,
            caucusTarget,
            difficulty,
            tutorMode,
            currentStage,
            avatarAState,
            avatarBState,
            solicitante,
            damChecklist,
            narrationChecklist,
            lastSpeaker: lastAvatarSpeaker,
            rotafolio,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          lastFailedTextRef.current = normalized;
          setCanRetrySend(true);
          setRoomError(
            data.error || "No se pudo obtener respuesta de las partes."
          );
          setInput(normalized);
          scheduleMesaVivaResume(1200);
          return;
        }

        const reply = data as ChatRoomResponse;
        lastFailedTextRef.current = null;
        setCanRetrySend(false);
        if (typeof reply.latencyMs === "number") {
          setLastTurnTelemetry({
            latencyMs: reply.latencyMs,
            modelUsed: reply.modelUsed,
            ragHitsCount: reply.ragHitsCount,
          });
        }

        const finalMediatorMessage: ChatMessage = {
          ...mediatorMessage,
          content: pickSafeCleanedText(
            mediatorMessage.content,
            reply.cleanedMediatorText
          ),
        };

        // Director decided mediator is mid-thought: record mediator text & update thermometer without interrupting
        if (reply.directorAction === "LISTEN_AND_WAIT") {
          onNewTurn({
            mediatorMessage: finalMediatorMessage,
            avatarMessages: [],
            avatarAState: reply.avatarAState,
            avatarBState: reply.avatarBState,
            suggestedStage: reply.suggestedStage,
            damChecklist: reply.damChecklist,
            narrationChecklist: reply.narrationChecklist,
          });
          setListeningStatusNote(
            "Las partes asienten y siguen escuchándote con atención..."
          );
          scheduleMesaVivaResume(350);
          return;
        }

        const replyList =
          reply.replies && reply.replies.length > 0
            ? reply.replies
            : [{ speaker: reply.speaker, message: reply.message }];

        const baseTs = Date.now();
        const avatarMessages: ChatMessage[] = replyList.map((item, idx) => ({
          id: `msg-av-${baseTs + idx + 1}`,
          sender: item.speaker,
          content: item.message,
          timestamp: new Date(baseTs + idx + 1).toISOString(),
          recipient: "both",
          isCaucus: caucusTarget !== null,
          caucusTarget,
          detectedTechnique:
            idx === replyList.length - 1 ? reply.detectedTechnique : null,
          tutorHint: idx === replyList.length - 1 ? reply.tutorHint : null,
        }));

        onNewTurn({
          mediatorMessage: finalMediatorMessage,
          avatarMessages,
          avatarAState: reply.avatarAState,
          avatarBState: reply.avatarBState,
          suggestedStage: reply.suggestedStage,
          damChecklist: reply.damChecklist,
          narrationChecklist: reply.narrationChecklist,
        });

        if (!isMuted) {
          speakAvatarQueue(
            replyList.map((item) => ({
              text: item.message,
              role: item.speaker,
              gender:
                item.speaker === "avatarA"
                  ? mediationCase.avatarA.genero
                  : mediationCase.avatarB.genero,
            })),
            {
              onRoleStart: (role) => setSpeakingRole(role),
              onComplete: () => {
                setSpeakingRole(null);
                // Automatically re-open mic in Mesa Viva once avatars finish speaking (Echo Guard)
                scheduleMesaVivaResume(450);
              },
            }
          );
        } else {
          scheduleMesaVivaResume(500);
        }
      } catch (err) {
        const isAbort =
          err instanceof DOMException && err.name === "AbortError";
        lastFailedTextRef.current = normalized;
        setCanRetrySend(true);
        setRoomError(
          isAbort
            ? "La respuesta de los avatares tardó demasiado o fue cancelada. Puedes reintentar al instante."
            : "Error de red al comunicarse con la Sala de Mediación. Puedes reintentar."
        );
        setInput(normalized);
        scheduleMesaVivaResume(1200);
      } finally {
        window.clearTimeout(timeoutId);
        if (activeAbortRef.current === controller) {
          activeAbortRef.current = null;
        }
        setIsSending(false);
      }
    },
    [
      avatarAState,
      avatarBState,
      caucusTarget,
      currentStage,
      damChecklist,
      difficulty,
      isEvaluating,
      isMuted,
      isSending,
      lastAvatarSpeaker,
      mediationCase,
      messages,
      narrationChecklist,
      onNewTurn,
      recipient,
      rotafolio,
      scheduleMesaVivaResume,
      solicitante,
      tutorMode,
    ]
  );

  const handleSendRef = useRef(handleSend);
  useEffect(() => {
    handleSendRef.current = handleSend;
  }, [handleSend]);

  const stopRecording = useCallback(
    (andSend: boolean) => {
      sendAfterStopRef.current = andSend;
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== "inactive"
      ) {
        mediaRecorderRef.current.stop();
      } else {
        cleanupAudioHardware();
      }
    },
    [cleanupAudioHardware]
  );

  const startMicrophone = useCallback(async () => {
    stopSpeaking();
    clearResumeTimer();
    setSpeakingRole(null);
    setMicError(null);
    setRoomError(null);
    setInterimTranscript("");
    livePreviewRef.current = "";
    speechDetectedRef.current = false;
    speechFramesRef.current = 0;
    vadTriggeredRef.current = false;
    ambientSamplesRef.current = [];
    ambientFloorRef.current = 8;
    setHasSpokenInTurn(false);
    setSilenceProgressMs(0);

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      mesaVivaRef.current = false;
      setMesaVivaActive(false);
      setMicError(
        "Este visor no expone acceso al micrófono. Abre http://localhost:3000 directamente en Google Chrome o Microsoft Edge para activar Mesa Viva."
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      // Setup live volume meter + adaptive Silence VAD for Mesa Viva
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          if (ctx.state === "suspended") {
            await ctx.resume().catch(() => {});
          }
          const source = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          source.connect(analyser);
          audioContextRef.current = ctx;

          const dataArr = new Uint8Array(analyser.frequencyBinCount);
          const startedAt = performance.now();

          const updateLevelAndVad = () => {
            analyser.getByteFrequencyData(dataArr);
            let sum = 0;
            for (let i = 0; i < dataArr.length; i++) sum += dataArr[i];
            const avg = sum / dataArr.length;
            const scaled = Math.min(100, Math.round(avg * 2.4));
            setAudioLevel(scaled);

            const now = performance.now();
            // Calibrate ambient noise floor during first 450ms
            if (now - startedAt < 450) {
              ambientSamplesRef.current.push(scaled);
              const total = ambientSamplesRef.current.reduce(
                (a, b) => a + b,
                0
              );
              ambientFloorRef.current = Math.min(
                28,
                total / Math.max(1, ambientSamplesRef.current.length)
              );
            } else {
              const speechThreshold = Math.max(
                14,
                Math.round(ambientFloorRef.current + 9)
              );

              if (scaled >= speechThreshold) {
                speechFramesRef.current += 1;
                lastVoiceTimestampRef.current = now;
                if (!speechDetectedRef.current && speechFramesRef.current >= 6) {
                  speechDetectedRef.current = true;
                  setHasSpokenInTurn(true);
                  setListeningStatusNote(null);
                }
                if (speechDetectedRef.current) {
                  setSilenceProgressMs(0);
                }
              } else if (
                speechDetectedRef.current &&
                mesaVivaRef.current &&
                !vadTriggeredRef.current
              ) {
                const triggerMs = silenceTriggerMsRef.current;
                const silentFor = now - lastVoiceTimestampRef.current;
                setSilenceProgressMs(Math.min(triggerMs, silentFor));

                if (silentFor >= triggerMs) {
                  vadTriggeredRef.current = true;
                  sendAfterStopRef.current = true;
                  if (
                    mediaRecorderRef.current &&
                    mediaRecorderRef.current.state !== "inactive"
                  ) {
                    mediaRecorderRef.current.stop();
                  }
                  return;
                }
              }
            }

            levelRafRef.current = window.requestAnimationFrame(updateLevelAndVad);
          };

          levelRafRef.current = window.requestAnimationFrame(updateLevelAndVad);
        }
      } catch {
        // Non-fatal: manual stop/send still works
      }

      const preferredMime =
        typeof MediaRecorder !== "undefined" &&
        MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
          ? "audio/webm;codecs=opus"
          : typeof MediaRecorder !== "undefined" &&
              MediaRecorder.isTypeSupported("audio/webm")
            ? "audio/webm"
            : "";

      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      audioChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        const shouldSend = sendAfterStopRef.current;
        sendAfterStopRef.current = false;
        const fallbackPreview = livePreviewRef.current.trim();
        const chunks = audioChunksRef.current;
        const blobType = recorder.mimeType || "audio/webm";
        cleanupAudioHardware();

        // Opción A (0 ms): si Web Speech ya captó texto claro al enviar, ir directo a /api/chat-room
        const cleanedPreview = normalizeMediationText(fallbackPreview);
        if (shouldSend && cleanedPreview.length >= 2) {
          const existingInput = inputRef.current.trim();
          const merged = existingInput
            ? `${existingInput} ${cleanedPreview}`
            : cleanedPreview;
          setInput("");
          setInterimTranscript("");
          void handleSendRef.current(merged);
          return;
        }

        if (chunks.length === 0) {
          if (cleanedPreview && shouldSend) {
            void handleSendRef.current(cleanedPreview);
          } else {
            scheduleMesaVivaResume(400);
          }
          return;
        }

        const audioBlob = new Blob(chunks, { type: blobType });
        setIsTranscribing(true);
        setMicError(null);

        const controller = new AbortController();
        activeAbortRef.current = controller;
        const timeoutId = window.setTimeout(() => controller.abort(), 12000);

        try {
          const form = new FormData();
          form.append("audio", audioBlob, "voz-mediador.webm");

          const res = await fetch("/api/transcribe", {
            method: "POST",
            body: form,
            signal: controller.signal,
          });
          const data = await res.json();

          if (!res.ok) {
            throw new Error(
              data.error || "No se pudo transcribir el audio capturado."
            );
          }

          const finalText = normalizeMediationText(
            String(data.transcript || fallbackPreview || "")
          );
          if (!finalText) {
            if (mesaVivaRef.current) {
              // No clear speech detected in hands-free mode: resume listening silently
              scheduleMesaVivaResume(350);
            } else {
              setMicError(
                "No se detectó voz clara en la grabación. Verifica que tu micrófono no esté silenciado en Windows e intenta hablar más cerca."
              );
            }
            return;
          }

          const existingInput = inputRef.current.trim();
          const merged = existingInput
            ? `${existingInput} ${finalText}`
            : finalText;

          if (shouldSend) {
            setInput("");
            void handleSendRef.current(merged);
          } else {
            setInput(merged);
          }
        } catch (err) {
          if (cleanedPreview && shouldSend) {
            setInput("");
            void handleSendRef.current(cleanedPreview);
          } else {
            const isAbort =
              err instanceof DOMException && err.name === "AbortError";
            setMicError(
              isAbort
                ? "La transcripción tardó demasiado o fue cancelada. Intenta hablar de nuevo."
                : err instanceof Error
                  ? err.message
                  : "Error al transcribir tu voz. Intenta de nuevo."
            );
            scheduleMesaVivaResume(1200);
          }
        } finally {
          window.clearTimeout(timeoutId);
          if (activeAbortRef.current === controller) {
            activeAbortRef.current = null;
          }
          setIsTranscribing(false);
          setInterimTranscript("");
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setIsListening(true);
      setRecordingSeconds(0);
      recTimerRef.current = window.setInterval(() => {
        setRecordingSeconds((s) => s + 1);
      }, 1000);

      // Optional best-effort Web Speech live preview
      if (isSTTSupported()) {
        try {
          const rec = createSpeechRecognition();
          if (rec) {
            rec.onresult = (event) => {
              let full = "";
              for (let i = 0; i < event.results.length; i++) {
                full += event.results[i][0].transcript;
              }
              livePreviewRef.current = full.trim();
              setInterimTranscript(full.trim());
            };
            rec.onerror = () => {
              // Silently ignored; MediaRecorder + Gemini /api/transcribe is primary
            };
            recognitionRef.current = rec;
            rec.start();
          }
        } catch {
          // Silently ignored
        }
      }
    } catch (err) {
      mesaVivaRef.current = false;
      setMesaVivaActive(false);
      cleanupAudioHardware();
      const errName =
        err && typeof err === "object" && "name" in err
          ? String((err as { name: string }).name)
          : "";
      if (errName === "NotAllowedError" || errName === "PermissionDeniedError") {
        setMicError(
          "Permiso de micrófono denegado. Abre http://localhost:3000 directamente en Google Chrome o Microsoft Edge y haz clic en «Permitir» cuando pida el micrófono."
        );
      } else if (errName === "NotFoundError") {
        setMicError(
          "No se detectó ningún micrófono conectado en Windows. Conecta o habilita tu micrófono e intenta de nuevo."
        );
      } else {
        setMicError(
          "No se pudo activar el micrófono aquí. Abre http://localhost:3000 en Google Chrome o Microsoft Edge y permite el acceso al micrófono."
        );
      }
    }
  }, [cleanupAudioHardware, clearResumeTimer, scheduleMesaVivaResume]);

  useEffect(() => {
    startMicrophoneRef.current = startMicrophone;
  }, [startMicrophone]);

  const handleToggleMesaViva = () => {
    if (mesaVivaActive) {
      deactivateMesaViva();
      setListeningStatusNote(null);
    } else {
      mesaVivaRef.current = true;
      setMesaVivaActive(true);
      void startMicrophone();
    }
  };

  const handleToggleManualMic = () => {
    if (mesaVivaActive) {
      deactivateMesaViva();
      return;
    }
    if (isListening) {
      stopRecording(false);
    } else {
      void startMicrophone();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (isListening) {
        stopRecording(true);
      } else {
        void handleSend();
      }
    }
  };

  const formattedRecTime = `${Math.floor(recordingSeconds / 60)
    .toString()
    .padStart(2, "0")}:${(recordingSeconds % 60).toString().padStart(2, "0")}`;

  const silenceSecDisplay = (silenceProgressMs / 1000).toFixed(1);

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#F8FAFC]">
      {/* Top Institutional Bar */}
      <header className="shrink-0 border-b border-slate-800 bg-[#0F172A] px-4 py-2.5 text-white">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => {
                stopSpeaking();
                deactivateMesaViva();
                onExitToLobby();
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Lobby
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300 uppercase">
                  {mediationCase.materia}
                </span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                    difficulty === "gauntlet"
                      ? "bg-amber-500/20 text-amber-300"
                      : "bg-slate-700 text-slate-300"
                  }`}
                >
                  {difficulty === "gauntlet" ? "Gauntlet" : "Estándar"}
                </span>
              </div>
              <h1 className="truncate text-sm font-bold text-white">
                {mediationCase.titulo}
              </h1>
            </div>
          </div>

          {/* Right Controls: Mesa Viva, VAD, Latency, Timer, Tutor Toggle, Mute, Evaluate */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Mesa Viva Hands-Free Button + Configurable VAD Silence */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleToggleMesaViva}
                disabled={isEvaluating}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
                  mesaVivaActive
                    ? "border-red-400/80 bg-red-600 text-white shadow-xs hover:bg-red-700"
                    : "border-emerald-400/60 bg-emerald-600/25 text-emerald-200 hover:bg-emerald-600/40"
                }`}
                title={`Activa escucha continua manos libres: al hacer ${(silenceTriggerMs / 1000).toFixed(1)}s de silencio, los avatares responden automáticamente y el micrófono se reactiva solo.`}
              >
                <Headphones className="h-3.5 w-3.5" />
                <span>
                  {mesaVivaActive
                    ? "Mesa Viva: ON"
                    : `Mesa Viva (${(silenceTriggerMs / 1000).toFixed(1)}s)`}
                </span>
              </button>

              <div
                className="hidden items-center rounded-lg border border-slate-700 bg-slate-800/80 p-0.5 text-[10px] font-bold sm:inline-flex"
                title="Pausa de silencio antes de enviar en Mesa Viva"
              >
                {SILENCE_TRIGGER_OPTIONS.map((ms) => (
                  <button
                    key={ms}
                    type="button"
                    onClick={() => setSilenceTriggerMs(ms)}
                    className={`rounded px-1.5 py-1 transition ${
                      silenceTriggerMs === ms
                        ? "bg-emerald-600 text-white"
                        : "text-slate-300 hover:text-white"
                    }`}
                  >
                    {(ms / 1000).toFixed(1)}s
                  </button>
                ))}
              </div>
            </div>

            {lastTurnTelemetry && (
              <span
                className="hidden items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2 py-1 text-[11px] font-bold text-emerald-300 tabular-nums md:inline-flex"
                title={
                  lastTurnTelemetry.modelUsed
                    ? `Modelo: ${lastTurnTelemetry.modelUsed}`
                    : "Latencia del último turno"
                }
              >
                <Zap className="h-3 w-3" />
                {(lastTurnTelemetry.latencyMs / 1000).toFixed(1)}s
              </span>
            )}
            {lastTurnTelemetry &&
              typeof lastTurnTelemetry.ragHitsCount === "number" &&
              lastTurnTelemetry.ragHitsCount > 0 && (
                <span
                  className="hidden items-center gap-1 rounded-lg border border-indigo-400/40 bg-indigo-500/15 px-2 py-1 text-[11px] font-bold text-indigo-200 tabular-nums md:inline-flex"
                  title="Fragmentos oficiales y aprendizajes recuperados vía RAG en este turno"
                >
                  <Brain className="h-3 w-3" />
                  RAG · {lastTurnTelemetry.ragHitsCount}
                </span>
              )}

            {/* Timer */}
            <div
              className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold tabular-nums ${
                isTimeLow
                  ? "border-amber-500/60 bg-amber-500/20 text-amber-200"
                  : "border-slate-700 bg-slate-800 text-slate-100"
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              <span>{formattedRemaining}</span>
              <button
                type="button"
                onClick={() => setTimerPaused((p) => !p)}
                className="ml-1 rounded p-0.5 hover:bg-slate-700"
                title={timerPaused ? "Reanudar cronómetro" : "Pausar cronómetro"}
              >
                {timerPaused ? (
                  <Play className="h-3 w-3" />
                ) : (
                  <Pause className="h-3 w-3" />
                )}
              </button>
            </div>

            {/* Modo Tutor Toggle */}
            <button
              type="button"
              onClick={onToggleTutorMode}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                tutorMode
                  ? "border-emerald-500/60 bg-emerald-600/25 text-emerald-200"
                  : "border-slate-700 bg-slate-800 text-slate-400 hover:text-slate-200"
              }`}
              title="Activar o desactivar pistas pedagógicas en vivo"
            >
              <GraduationCap className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Tutor:</span>{" "}
              {tutorMode ? "ON" : "OFF"}
            </button>

            {/* Mute TTS */}
            <button
              type="button"
              onClick={() => {
                if (!isMuted) {
                  stopSpeaking();
                  setSpeakingRole(null);
                }
                setIsMuted((m) => !m);
              }}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                isMuted
                  ? "border-amber-500/40 bg-amber-500/20 text-amber-200"
                  : "border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700"
              }`}
              title={
                isMuted ? "Activar voz de avatares" : "Silenciar voz de avatares"
              }
            >
              {isMuted ? (
                <VolumeX className="h-3.5 w-3.5" />
              ) : (
                <Volume2 className="h-3.5 w-3.5" />
              )}
              <span className="hidden md:inline">
                {isMuted ? "Silenciado" : "Voz ON"}
              </span>
            </button>

            {/* Reset Session Button (with inline confirm) */}
            {confirmReset ? (
              <div className="flex items-center gap-1 rounded-lg border border-amber-400/60 bg-amber-950/70 px-2 py-1 text-[11px]">
                <span className="text-amber-200">¿Desde cero?</span>
                <button
                  type="button"
                  onClick={() => {
                    stopSpeaking();
                    deactivateMesaViva();
                    setConfirmReset(false);
                    setInput("");
                    setInterimTranscript("");
                    setCaucusTarget(null);
                    setRecipient("both");
                    onResetCurrentSession();
                  }}
                  className="rounded bg-amber-500 px-2 py-0.5 font-bold text-slate-950 hover:bg-amber-400"
                >
                  Sí
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded bg-slate-700 px-2 py-0.5 text-slate-200 hover:bg-slate-600"
                >
                  No
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                disabled={isEvaluating || isSending}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-300 hover:bg-slate-700 hover:text-white disabled:opacity-50"
                title="Reiniciar esta simulación desde cero sin guardar"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden xl:inline">Reiniciar</span>
              </button>
            )}

            {/* Evaluate CTA */}
            <button
              type="button"
              onClick={() => {
                stopSpeaking();
                deactivateMesaViva();
                onFinishAndEvaluate();
              }}
              disabled={
                isEvaluating ||
                messages.filter((m) => m.sender === "mediator").length === 0
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isEvaluating ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Evaluando...
                </>
              ) : (
                <>
                  <ClipboardCheck className="h-3.5 w-3.5" />
                  Finalizar y Evaluar
                </>
              )}
            </button>
          </div>
        </div>

        {/* 6-Stage Progress Bar + Integrated Live Thermometer */}
        <div className="mt-2.5 flex items-center gap-1 overflow-x-auto pb-0.5">
          {MEDIATION_STAGES.map((stage) => {
            const isCurrent = stage.id === currentStage;
            const isCompleted = stage.id < currentStage;
            const damProgress =
              stage.id === 1 ? getDamProgressPercent(damChecklist) : null;
            const narrationProgress =
              stage.id === 2
                ? getNarrationProgressPercent(narrationChecklist)
                : null;
            const stageProgress = damProgress ?? narrationProgress;
            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => onStageChange(stage.id)}
                className={`flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                  isCurrent
                    ? "bg-emerald-600 text-white"
                    : isCompleted
                      ? "bg-slate-800 text-emerald-300 hover:bg-slate-700"
                      : "bg-slate-800/50 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                }`}
              >
                {(isCompleted || (stageProgress && stageProgress.isComplete)) && (
                  <CheckCircle2 className="h-3 w-3" />
                )}
                <span>{stage.label}</span>
                {stageProgress && (
                  <span
                    className={`rounded px-1 py-0.2 text-[10px] font-bold ${
                      isCurrent
                        ? "bg-white/20 text-white"
                        : "bg-slate-700 text-emerald-300"
                    }`}
                  >
                    {stageProgress.pct}%
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <DamThermometer
          checklist={damChecklist}
          narrationChecklist={narrationChecklist}
          currentStage={currentStage}
        />
      </header>

      {/* Mobile Tab Switcher */}
      <div className="grid shrink-0 grid-cols-2 border-b border-slate-200 bg-white p-1.5 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileView("sala")}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold ${
            mobileView === "sala"
              ? "bg-slate-900 text-white"
              : "text-slate-600"
          }`}
        >
          <MessageSquare className="h-3.5 w-3.5" />
          Sala de Mediación
        </button>
        <button
          type="button"
          onClick={() => setMobileView("panel")}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold ${
            mobileView === "panel"
              ? "bg-slate-900 text-white"
              : "text-slate-600"
          }`}
        >
          <Wrench className="h-3.5 w-3.5" />
          Ficha / Rotafolio / Convenio
        </button>
      </div>

      {/* Main Responsive Split: 65% Room / 35% Workspace on Desktop */}
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden p-3 sm:p-4 lg:flex-row">
        {/* LEFT: SALA DE MEDIACIÓN (65%) */}
        <section
          className={`min-h-0 flex-col gap-2.5 overflow-hidden lg:flex lg:w-[65%] ${
            mobileView === "sala" ? "flex flex-1" : "hidden"
          }`}
        >
          {/* Avatars Row + Equity Monitor + DAM Thermometer */}
          <div className="shrink-0 space-y-2">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <AvatarCard
                role="avatarA"
                profile={mediationCase.avatarA}
                state={avatarAState}
                isSpeaking={speakingRole === "avatarA"}
                isSelectedRecipient={
                  caucusTarget === "avatarA" ||
                  (caucusTarget === null && recipient === "avatarA")
                }
                isInCaucusWithThis={caucusTarget === "avatarA"}
                isExcludedByCaucus={caucusTarget === "avatarB"}
                participationPct={equityStats.pctA}
                onSelectDirect={() => setRecipient("avatarA")}
                onToggleCaucus={() => handleToggleCaucus("avatarA")}
                disabled={isSending || isEvaluating || isTranscribing}
              />
              <AvatarCard
                role="avatarB"
                profile={mediationCase.avatarB}
                state={avatarBState}
                isSpeaking={speakingRole === "avatarB"}
                isSelectedRecipient={
                  caucusTarget === "avatarB" ||
                  (caucusTarget === null && recipient === "avatarB")
                }
                isInCaucusWithThis={caucusTarget === "avatarB"}
                isExcludedByCaucus={caucusTarget === "avatarA"}
                participationPct={equityStats.pctB}
                onSelectDirect={() => setRecipient("avatarB")}
                onToggleCaucus={() => handleToggleCaucus("avatarB")}
                disabled={isSending || isEvaluating || isTranscribing}
              />
            </div>

            {/* Equity Monitor Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-[11px] shadow-2xs">
              <div className="flex items-center gap-1.5 font-semibold text-slate-700">
                <Scale className="h-3.5 w-3.5 text-emerald-700" />
                Monitor de Equidad:
              </div>
              <div className="flex min-w-[180px] flex-1 items-center gap-2">
                <span className="font-bold text-slate-800">
                  {mediationCase.avatarA.nombre.split(" ")[0]}{" "}
                  {equityStats.pctA}%
                </span>
                <div className="flex h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="bg-slate-800 transition-all duration-500"
                    style={{ width: `${equityStats.pctA}%` }}
                  />
                  <div
                    className="bg-emerald-600 transition-all duration-500"
                    style={{ width: `${equityStats.pctB}%` }}
                  />
                </div>
                <span className="font-bold text-emerald-800">
                  {equityStats.pctB}%{" "}
                  {mediationCase.avatarB.nombre.split(" ")[0]}
                </span>
              </div>
              {equityStats.imbalanced && (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                  Desbalance detectado — invita a la otra parte
                </span>
              )}
            </div>
          </div>

          {/* Active Caucus Banner */}
          {caucusTarget && (
            <div className="flex shrink-0 items-center justify-between gap-3 rounded-xl border border-indigo-300 bg-indigo-50 px-3.5 py-2 text-xs text-indigo-950">
              <div className="flex items-center gap-2">
                <Lock className="h-4 w-4 shrink-0 text-indigo-700" />
                <span>
                  <strong>Sesión Privada (Caucus) activa</strong> con{" "}
                  <strong>
                    {caucusTarget === "avatarA"
                      ? mediationCase.avatarA.nombre
                      : mediationCase.avatarB.nombre}
                  </strong>
                  . Lo conversado aquí es confidencial y la otra parte no lo
                  escucha.
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleToggleCaucus(caucusTarget)}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-indigo-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-indigo-800"
              >
                <Unlock className="h-3 w-3" />
                Volver a Conjunta
              </button>
            </div>
          )}

          {/* Chat Transcript Container */}
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {hasApiKey === false && (
                <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
                  <strong>Aviso:</strong> <code>GEMINI_API_KEY</code> no está
                  configurada en el servidor. Configúrala en{" "}
                  <code>.env.local</code> para recibir respuestas en vivo.
                </div>
              )}

              {messages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center py-4 text-center">
                  <div className="rounded-full bg-emerald-50 p-3 text-emerald-700">
                    <Users className="h-6 w-6" />
                  </div>
                  <h2 className="mt-2.5 text-sm font-bold text-slate-900">
                    Ambas partes están sentadas y listas para escucharte
                  </h2>
                  <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-600">
                    Activa <strong>Mesa Viva (Manos Libres)</strong> para hablar
                    tu DAM con total naturalidad: cada vez que hagas{" "}
                    <strong>3 segundos de silencio</strong> después de preguntar
                    o cerrar una idea,{" "}
                    <strong>
                      {mediationCase.avatarA.nombre.split(" ")[0]} y{" "}
                      {mediationCase.avatarB.nombre.split(" ")[0]}
                    </strong>{" "}
                    responderán automáticamente en voz alta y el Termómetro del
                    DAM irá marcando tu avance.
                  </p>
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                    {!mesaVivaActive ? (
                      <button
                        type="button"
                        onClick={handleToggleMesaViva}
                        disabled={isSending || isEvaluating || isTranscribing}
                        className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-50"
                      >
                        <Headphones className="h-4 w-4" />
                        Activar Mesa Viva (Manos Libres · 3s silencio)
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleToggleMesaViva}
                        className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-red-700"
                      >
                        <MicOff className="h-4 w-4" />
                        Pausar Mesa Viva
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                messages.map((msg) => {
                  if (msg.sender === "system") {
                    return (
                      <div
                        key={msg.id}
                        className="flex items-center justify-center py-1"
                      >
                        <span className="rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-[11px] font-medium text-indigo-800">
                          {msg.content}
                        </span>
                      </div>
                    );
                  }

                  const isMediator = msg.sender === "mediator";
                  const isAvatarA = msg.sender === "avatarA";
                  const senderName = isMediator
                    ? "Tú (Persona Facilitadora)"
                    : isAvatarA
                      ? mediationCase.avatarA.nombre
                      : mediationCase.avatarB.nombre;

                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        isMediator ? "items-end" : "items-start"
                      }`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed shadow-2xs ${
                          isMediator
                            ? msg.isCaucus
                              ? "rounded-br-sm bg-indigo-900 text-white"
                              : "rounded-br-sm bg-[#0F172A] text-white"
                            : msg.isCaucus
                              ? "rounded-bl-sm border border-indigo-200 bg-indigo-50/70 text-slate-900"
                              : isAvatarA
                                ? "rounded-bl-sm border border-slate-200 bg-slate-50 text-slate-900"
                                : "rounded-bl-sm border border-emerald-200/80 bg-emerald-50/40 text-slate-900"
                        }`}
                      >
                        <div className="mb-1 flex items-center justify-between gap-3">
                          <span
                            className={`text-[10px] font-bold tracking-wide uppercase ${
                              isMediator ? "text-slate-300" : "text-slate-500"
                            }`}
                          >
                            {senderName}
                            {msg.isCaucus && " · Caucus"}
                            {isMediator && msg.recipient !== "both"
                              ? ` → ${
                                  msg.recipient === "avatarA"
                                    ? mediationCase.avatarA.nombre.split(" ")[0]
                                    : mediationCase.avatarB.nombre.split(" ")[0]
                                }`
                              : ""}
                          </span>

                          {!isMediator && (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setTeachTarget({
                                    messageId: msg.id,
                                    senderName,
                                    excerpt: msg.content.slice(0, 500),
                                  });
                                  setTeachStage(currentStage);
                                  setTeachKind("avatar_correction");
                                  setTeachTitle(
                                    `Ajuste Etapa ${currentStage} (${senderName.split(" ")[0]})`
                                  );
                                  setTeachLesson("");
                                  setTeachFeedback(null);
                                }}
                                className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold text-indigo-600 hover:bg-indigo-50"
                                title="Enseñar o corregir a la IA sobre este turno"
                              >
                                <Brain className="h-3 w-3" />
                                <span className="hidden sm:inline">Enseñar / Corregir</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handlePlayMessageAudio(
                                    isAvatarA ? "avatarA" : "avatarB",
                                    msg.content
                                  )
                                }
                                className="rounded p-0.5 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700"
                                title="Reproducir voz de esta intervención"
                              >
                                <Volume2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                        <p className="whitespace-pre-wrap">{msg.content}</p>

                        {!isMediator && msg.detectedTechnique && (
                          <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-slate-200/70 pt-1.5">
                            <span className="rounded-md bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700 ring-1 ring-slate-200">
                              Técnica detectada: {msg.detectedTechnique}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}

              {listeningStatusNote && !isSending && !isTranscribing && (
                <div className="flex items-center justify-center py-1">
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-medium text-emerald-700 ring-1 ring-emerald-200">
                    {listeningStatusNote}
                  </span>
                </div>
              )}

              {isTranscribing && (
                <div className="flex items-center justify-between gap-2 text-xs text-indigo-700">
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Transcribiendo tu voz con respaldo Gemini (es-MX)...</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCancelActiveRequest}
                    className="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-50"
                  >
                    <X className="h-3 w-3" />
                    Cancelar
                  </button>
                </div>
              )}

              {isSending && (
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-600" />
                    <span>
                      {caucusTarget
                        ? `${
                            caucusTarget === "avatarA"
                              ? mediationCase.avatarA.nombre
                              : mediationCase.avatarB.nombre
                          } te escuchó y está respondiendo en privado...`
                        : "Las partes te escucharon y están respondiendo..."}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCancelActiveRequest}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <X className="h-3 w-3" />
                    Cancelar
                  </button>
                </div>
              )}

              <div ref={chatEndRef} />
            </div>

            {/* Live Tutor Hint Bar */}
            {tutorMode && latestTutorHint && (
              <div className="shrink-0 border-t border-emerald-200 bg-emerald-50/90 px-4 py-2 text-xs text-emerald-950">
                <div className="flex items-start gap-2">
                  <GraduationCap className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                  <div>
                    <span className="font-bold">Pista del Tutor: </span>
                    <span>{latestTutorHint.hint}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Live Mesa Viva / Mic Capture Banner with Real Audio Volume Meter & 3s Countdown */}
            {(isListening || (mesaVivaActive && speakingRole)) && (
              <div
                className={`shrink-0 border-t px-4 py-2 text-xs ${
                  speakingRole
                    ? "border-emerald-200 bg-emerald-50 text-emerald-950"
                    : "border-red-200 bg-red-50/95 text-red-950"
                }`}
              >
                {speakingRole ? (
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-semibold text-emerald-800">
                      <Volume2 className="h-4 w-4 animate-pulse" />
                      <span>
                        Mesa Viva en pausa anti-eco mientras habla{" "}
                        <strong>
                          {speakingRole === "avatarA"
                            ? mediationCase.avatarA.nombre
                            : mediationCase.avatarB.nombre}
                        </strong>{" "}
                        — tu micrófono se reactivará automáticamente al terminar.
                      </span>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2.5 font-bold text-red-700">
                        <span className="relative flex h-2.5 w-2.5">
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-75" />
                          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-600" />
                        </span>
                        <Radio className="h-3.5 w-3.5" />
                        <span>
                          {mesaVivaActive
                            ? hasSpokenInTurn
                              ? silenceProgressMs > 300
                                ? `Pausa detectada (${silenceSecDisplay}s / ${(silenceTriggerMs / 1000).toFixed(1)}s)...`
                                : `Mesa Viva captando tu voz (${formattedRecTime})`
                              : "Mesa Viva activa — empieza a hablar cuando quieras"
                            : `Grabando (${formattedRecTime})`}
                        </span>

                        {/* Live mic audio level bar */}
                        <div
                          className="flex h-2.5 w-20 items-center overflow-hidden rounded-full bg-red-200"
                          title="Nivel de entrada del micrófono"
                        >
                          <div
                            className="h-full rounded-full bg-red-600 transition-all duration-75"
                            style={{ width: `${Math.max(6, audioLevel)}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {!mesaVivaActive && (
                          <button
                            type="button"
                            onClick={() => stopRecording(false)}
                            className="rounded-lg border border-red-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-100"
                          >
                            Solo transcribir
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => stopRecording(true)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1 text-[11px] font-bold text-white shadow-xs hover:bg-emerald-700"
                        >
                          <Send className="h-3 w-3" />
                          Enviar ahora
                        </button>
                      </div>
                    </div>
                    {interimTranscript && (
                      <p className="mt-1.5 rounded bg-white/80 px-2.5 py-1 text-[11px] italic text-slate-700">
                        Vista previa en vivo: &ldquo;{interimTranscript}&rdquo;
                      </p>
                    )}
                  </>
                )}
              </div>
            )}

            {/* Mic / Room Error Banner */}
            {(micError || roomError) && (
              <div className="flex shrink-0 items-center justify-between gap-2 border-t border-red-200 bg-red-50 px-4 py-2 text-xs text-red-800">
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                  <span>{micError ?? roomError}</span>
                </div>
                {canRetrySend && lastFailedTextRef.current && !isSending && (
                  <button
                    type="button"
                    onClick={() => {
                      const retryText = lastFailedTextRef.current;
                      if (retryText) {
                        void handleSend(retryText);
                      }
                    }}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-red-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-red-700"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reintentar envío
                  </button>
                )}
              </div>
            )}

            {/* Composer */}
            <div className="shrink-0 border-t border-slate-200 bg-slate-50 p-3">
              {/* Recipient Selector */}
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="font-semibold text-slate-500">
                    Dirigido a:
                  </span>
                  {caucusTarget ? (
                    <span className="inline-flex items-center gap-1 rounded-md bg-indigo-600 px-2.5 py-1 font-bold text-white">
                      <Lock className="h-3 w-3" />
                      Solo{" "}
                      {caucusTarget === "avatarA"
                        ? mediationCase.avatarA.nombre
                        : mediationCase.avatarB.nombre}{" "}
                      (Caucus)
                    </span>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => setRecipient("both")}
                        className={`rounded-md px-2.5 py-1 font-semibold transition ${
                          recipient === "both"
                            ? "bg-slate-900 text-white"
                            : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        Ambos
                      </button>
                      <button
                        type="button"
                        onClick={() => setRecipient("avatarA")}
                        className={`rounded-md px-2.5 py-1 font-semibold transition ${
                          recipient === "avatarA"
                            ? "bg-slate-900 text-white"
                            : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        {mediationCase.avatarA.nombre.split(" ")[0]} (Parte A)
                      </button>
                      <button
                        type="button"
                        onClick={() => setRecipient("avatarB")}
                        className={`rounded-md px-2.5 py-1 font-semibold transition ${
                          recipient === "avatarB"
                            ? "bg-slate-900 text-white"
                            : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        {mediationCase.avatarB.nombre.split(" ")[0]} (Parte B)
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="flex items-end gap-2">
                <button
                  type="button"
                  onClick={handleToggleManualMic}
                  disabled={isSending || isEvaluating || isTranscribing}
                  className={`inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition ${
                    isListening || mesaVivaActive
                      ? "border-red-500 bg-red-600 text-white shadow-sm hover:bg-red-700"
                      : "border-emerald-600 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                  } disabled:opacity-50`}
                  title={
                    mesaVivaActive
                      ? "Pausar Mesa Viva"
                      : isListening
                        ? "Detener grabación"
                        : "Grabar intervención manual"
                  }
                >
                  {isListening || mesaVivaActive ? (
                    <>
                      <MicOff className="h-4 w-4" />
                      <span className="hidden sm:inline">
                        {mesaVivaActive ? "Pausar" : "Detener"}
                      </span>
                    </>
                  ) : (
                    <>
                      <Mic className="h-4 w-4" />
                      <span className="hidden sm:inline">Hablar</span>
                    </>
                  )}
                </button>

                <textarea
                  rows={2}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  disabled={isSending || isEvaluating || isTranscribing}
                  placeholder={`Usa «Mesa Viva (${(silenceTriggerMs / 1000).toFixed(1)}s)» para hablar manos libres, o escribe aquí como respaldo... (Enter para enviar)`}
                  className="max-h-28 min-h-[42px] flex-1 resize-none rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none disabled:bg-slate-100"
                />

                <button
                  type="button"
                  onClick={() => {
                    if (isListening) {
                      stopRecording(true);
                    } else {
                      void handleSend();
                    }
                  }}
                  disabled={
                    (!isListening && !input.trim()) ||
                    isSending ||
                    isEvaluating ||
                    isTranscribing
                  }
                  className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSending || isTranscribing ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  <span className="hidden sm:inline">Enviar</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* RIGHT: PANEL DE TRABAJO (35%) */}
        <aside
          className={`min-h-0 overflow-hidden lg:block lg:w-[35%] ${
            mobileView === "panel" ? "flex-1" : "hidden"
          }`}
        >
          <WorkspacePanel
            mediationCase={mediationCase}
            rotafolio={rotafolio}
            convenio={convenio}
            damChecklist={damChecklist}
            tutorMode={tutorMode}
            onUpdateRotafolio={onUpdateRotafolio}
            onUpdateConvenio={onUpdateConvenio}
            onInsertPromptSuggestion={(example) => {
              setInput((prev) =>
                prev.trim() ? `${prev.trim()} ${example}` : example
              );
              setMobileView("sala");
            }}
          />
        </aside>
      </div>

      {teachTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-5 py-3.5 text-white rounded-t-2xl">
              <div className="flex items-center gap-2">
                <Brain className="h-4 w-4 text-indigo-300" />
                <h3 className="text-xs font-bold">
                  Enseñar o corregir a la IA (Memoria RAG)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setTeachTarget(null)}
                className="rounded-md p-1 text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!teachTitle.trim() || !teachLesson.trim() || isSavingTeach) return;
                setIsSavingTeach(true);
                setTeachFeedback(null);
                try {
                  const res = await fetch("/api/rag/learnings", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      stage: teachStage,
                      kind: teachKind,
                      title: teachTitle.trim(),
                      lesson: teachLesson.trim(),
                      sourceTurnExcerpt: teachTarget.excerpt,
                    }),
                  });
                  const data = await res.json();
                  if (!res.ok) {
                    setTeachFeedback({
                      type: "error",
                      text: data.error || "No se pudo guardar en RAG.",
                    });
                    return;
                  }
                  setTeachFeedback({
                    type: "ok",
                    text: "Aprendizaje guardado. Los avatares ya lo aplicarán desde los próximos turnos.",
                  });
                  setTimeout(() => {
                    setTeachTarget(null);
                  }, 1100);
                } catch {
                  setTeachFeedback({
                    type: "error",
                    text: "Error de red al guardar el aprendizaje.",
                  });
                } finally {
                  setIsSavingTeach(false);
                }
              }}
              className="space-y-3 p-5"
            >
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-[11px] text-slate-600">
                <span className="font-bold text-slate-800">{teachTarget.senderName}:</span>{" "}
                &ldquo;{teachTarget.excerpt}&rdquo;
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Etapa
                  </label>
                  <select
                    value={teachStage}
                    onChange={(e) => setTeachStage(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  >
                    <option value={0}>Todas las etapas</option>
                    <option value={1}>Etapa 1 · DAM</option>
                    <option value={2}>Etapa 2 · Narración</option>
                    <option value={3}>Etapa 3 · Clarificación</option>
                    <option value={4}>Etapa 4 · Opciones</option>
                    <option value={5}>Etapa 5 · Evaluación</option>
                    <option value={6}>Etapa 6 · Cierre</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Tipo de ajuste
                  </label>
                  <select
                    value={teachKind}
                    onChange={(e) =>
                      setTeachKind(
                        e.target.value as
                          | "avatar_correction"
                          | "evaluator_rule"
                          | "rubric_note"
                          | "style_preference"
                      )
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  >
                    <option value="avatar_correction">Corrección de Avatar</option>
                    <option value="evaluator_rule">Criterio Evaluador</option>
                    <option value="rubric_note">Nota de Rúbrica</option>
                    <option value="style_preference">Estilo / Lenguaje</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                  Título de la regla
                </label>
                <input
                  type="text"
                  value={teachTitle}
                  onChange={(e) => setTeachTitle(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900"
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                  ¿Qué debió responder o evitar el avatar?
                </label>
                <textarea
                  rows={3}
                  value={teachLesson}
                  onChange={(e) => setTeachLesson(e.target.value)}
                  placeholder="Ej. En DAM 1.1.3 solo responde sobre el tráfico brevemente y no cuentes todavía el conflicto."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                  required
                />
              </div>

              {teachFeedback && (
                <div
                  className={`rounded-lg px-3 py-2 text-xs ${
                    teachFeedback.type === "ok"
                      ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border border-red-200 bg-red-50 text-red-800"
                  }`}
                >
                  {teachFeedback.text}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setTeachTarget(null)}
                  className="rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSavingTeach || !teachTitle.trim() || !teachLesson.trim()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {isSavingTeach ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Brain className="h-3.5 w-3.5" />
                  )}
                  Guardar aprendizaje
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
