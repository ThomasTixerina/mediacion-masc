"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Brain,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Clock,
  ExternalLink,
  FileSignature,
  FileText,
  GraduationCap,
  Headphones,
  Lightbulb,
  Loader2,
  Lock,
  Menu,
  MessageSquare,
  Mic,
  MicOff,
  Pause,
  Pin,
  PinOff,
  Play,
  Radio,
  RotateCcw,
  Scale,
  Send,
  Settings,
  Thermometer,
  Unlock,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
} from "lucide-react";
import AvatarCard from "@/components/AvatarCard";
import DamThermometer from "@/components/DamThermometer";
import WorkspacePanel from "@/components/WorkspacePanel";
import {
  canAutoAdvanceStage,
  getNextPendingSubitem,
  getStageProgress,
  normalizeStageChecklists,
  syncLegacyNarrationChecklist,
  type StageNumber,
} from "@/lib/stageStructure";
import {
  createSpeechRecognition,
  isCurrentlySpeaking,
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
  type CaucusMemory,
  type CaucusTarget,
  type ChatMessage,
  type ChatRoomResponse,
  type ConvenioState,
  type DamChecklist,
  type Difficulty,
  type InitialStage,
  type InstitutionMode,
  type MediationCase,
  type NarrationChecklist,
  type NewTurnPayload,
  type Recipient,
  type RotafolioState,
  type StageAlerts,
  type StageChecklists,
} from "@/types/mediation";

interface MediationRoomProps {
  sessionId?: string;
  mediationCase: MediationCase;
  difficulty: Difficulty;
  durationMinutes: 20 | 40 | 60;
  elapsedSeconds: number;
  currentStage: number;
  tutorMode: boolean;
  solicitante?: "avatarA" | "avatarB";
  initialStage?: InitialStage;
  institutionMode?: InstitutionMode;
  noAgreementScenario?: boolean;
  firstSpeaker?: "avatarA" | "avatarB" | null;
  damChecklist: DamChecklist;
  narrationChecklist: NarrationChecklist;
  stageChecklists?: StageChecklists;
  stageAlerts?: StageAlerts;
  caucusMemory?: CaucusMemory;
  sessionRollingSummary?: string | null;
  triggeredGauntletIds?: string[];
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
  onNewTurn: (params: NewTurnPayload) => void;
  onAppendSystemMessage: (content: string, caucusTarget: CaucusTarget) => void;
  onUpdateRotafolio: (next: RotafolioState) => void;
  onUpdateConvenio: (next: ConvenioState) => void;
  onFinishAndEvaluate: () => void;
  onResetCurrentSession: () => void;
  onExitToLobby: () => void;
}

const SILENCE_TRIGGER_OPTIONS = [2000, 3000, 4500] as const;
const DEFAULT_SILENCE_TRIGGER_MS = 3000;

function normalizeForSpeechCompare(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9ñ\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Removes immediate repeated 1-to-4-word loops caused by Web Speech interim bugs
 * (e.g. "un momento un momento" -> "un momento").
 */
function dedupeRepeatedPhrases(text: string): string {
  const words = text.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  if (words.length < 2) return text.trim();

  const out = [...words];
  let changed = true;
  while (changed) {
    changed = false;
    for (let n = 4; n >= 1; n -= 1) {
      for (let i = 0; i <= out.length - 2 * n; i += 1) {
        const a = normalizeForSpeechCompare(out.slice(i, i + n).join(" "));
        const b = normalizeForSpeechCompare(out.slice(i + n, i + 2 * n).join(" "));
        if (a && a === b) {
          out.splice(i + n, n);
          changed = true;
          break;
        }
      }
      if (changed) break;
    }
  }
  return out.join(" ").trim();
}

const SILENCE_HALLUCINATION_PHRASES = new Set([
  "un momento",
  "un momento por favor",
  "gracias",
  "subtitulos",
  "subtitulos realizados por",
  "musica",
  "silencio",
]);

export default function MediationRoom({
  sessionId,
  mediationCase,
  difficulty,
  durationMinutes,
  elapsedSeconds,
  currentStage,
  tutorMode,
  solicitante,
  institutionMode,
  noAgreementScenario,
  firstSpeaker,
  damChecklist,
  narrationChecklist,
  stageChecklists,
  stageAlerts,
  caucusMemory,
  sessionRollingSummary,
  triggeredGauntletIds,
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
  const activeChecklists = useMemo(
    () =>
      normalizeStageChecklists(stageChecklists, damChecklist, narrationChecklist),
    [stageChecklists, damChecklist, narrationChecklist]
  );

  const [stageWarning, setStageWarning] = useState<{
    fromStage: number;
    toStage: number;
    missingCodes: string[];
  } | null>(null);
  const [stageAdvanceBlockedReason, setStageAdvanceBlockedReason] = useState<
    string | null
  >(null);

  useEffect(() => {
    if (!stageWarning) return;
    const t = window.setTimeout(() => setStageWarning(null), 10000);
    return () => window.clearTimeout(t);
  }, [stageWarning]);

  const handleManualStageClick = useCallback(
    (targetStage: number) => {
      if (targetStage > currentStage && currentStage >= 1 && currentStage <= 5) {
        const check = canAutoAdvanceStage(currentStage, activeChecklists);
        if (!check.canAdvance && check.missingCodes.length > 0) {
          setStageWarning({
            fromStage: currentStage,
            toStage: targetStage,
            missingCodes: check.missingCodes,
          });
        } else {
          setStageWarning(null);
        }
      } else {
        setStageWarning(null);
      }
      onStageChange(targetStage);
    },
    [activeChecklists, currentStage, onStageChange]
  );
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
  const [useNeuralVoice, setUseNeuralVoice] = useState(true);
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
  const [showSilenceHint, setShowSilenceHint] = useState(false);
  const silenceHintDismissedKeyRef = useRef<string | null>(null);

  // Option 3 layout UI states (uncluttered rail + on-demand drawer + settings popover)
  const [rightDrawerTab, setRightDrawerTab] = useState<
    "termometro" | "ficha" | "rotafolio" | "convenio" | null
  >(null);
  const [drawerPinned, setDrawerPinned] = useState(false);
  const [showSettingsMenu, setShowSettingsMenu] = useState(false);
  const [mobileRailOpen, setMobileRailOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowSettingsMenu(false);
        setMobileRailOpen(false);
        if (!drawerPinned) {
          setRightDrawerTab(null);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerPinned]);

  const nextPendingStep = useMemo(
    () =>
      getNextPendingSubitem(currentStage, activeChecklists, {
        nameA: mediationCase.avatarA.nombre,
        nameB: mediationCase.avatarB.nombre,
      }),
    [
      activeChecklists,
      currentStage,
      mediationCase.avatarA.nombre,
      mediationCase.avatarB.nombre,
    ]
  );

  // Automatic 12-second silence hint in Estándar mode
  useEffect(() => {
    if (difficulty !== "estandar" || !nextPendingStep) {
      setShowSilenceHint(false);
      return;
    }

    if (
      isSending ||
      isEvaluating ||
      isTranscribing ||
      isListening ||
      speakingRole !== null ||
      input.trim().length > 0
    ) {
      setShowSilenceHint(false);
      return;
    }

    const hintKey = `${currentStage}:${messages.length}:${nextPendingStep.key}`;
    if (silenceHintDismissedKeyRef.current === hintKey) {
      return;
    }

    const timer = window.setTimeout(() => {
      setShowSilenceHint(true);
    }, 12000);

    return () => window.clearTimeout(timer);
  }, [
    currentStage,
    difficulty,
    input,
    isEvaluating,
    isListening,
    isSending,
    isTranscribing,
    messages.length,
    nextPendingStep,
    speakingRole,
  ]);

  const handleOpenExternalGuide = useCallback(() => {
    if (typeof window !== "undefined") {
      window.open("/guia", "lgmasc_guia_externa");
    }
  }, []);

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
  const speechStartTsRef = useRef<number>(0);
  const speechDurationMsRef = useRef<number>(0);
  const lastVoiceTimestampRef = useRef<number>(0);
  const ambientSamplesRef = useRef<number[]>([]);
  const ambientFloorRef = useRef<number>(8);
  const vadTriggeredRef = useRef(false);
  const lastAvatarSpokenTextRef = useRef<string>("");
  const lastAvatarFinishedAtRef = useRef<number>(0);

  // Optional parallel Web Speech API live preview
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const finalPreviewRef = useRef("");
  const livePreviewRef = useRef("");

  // Timer pause state & inline reset confirm
  const [timerPaused, setTimerPaused] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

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
    speechStartTsRef.current = 0;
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
    (delayMs = 950) => {
      clearResumeTimer();
      if (!mesaVivaRef.current) return;
      resumeTimerRef.current = window.setTimeout(() => {
        resumeTimerRef.current = null;
        if (!mesaVivaRef.current) return;
        // Wait if TTS audio is still playing so mic doesn't capture avatar echo
        if (isCurrentlySpeaking()) {
          scheduleMesaVivaResume(350);
          return;
        }
        void startMicrophoneRef.current();
      }, delayMs);
    },
    [clearResumeTimer]
  );

  const isLikelyAvatarEcho = useCallback((candidateText: string): boolean => {
    if (!mesaVivaRef.current) return false;
    const elapsedSinceAvatar = performance.now() - lastAvatarFinishedAtRef.current;
    if (elapsedSinceAvatar > 4500 || !lastAvatarSpokenTextRef.current) {
      return false;
    }
    const normCandidate = normalizeForSpeechCompare(candidateText);
    if (!normCandidate) return false;
    const wordCount = normCandidate.split(" ").filter(Boolean).length;
    if (wordCount > 5) return false;
    return lastAvatarSpokenTextRef.current.includes(normCandidate);
  }, []);

  const handleToggleCaucus = (target: "avatarA" | "avatarB") => {
    stopSpeaking();
    deactivateMesaViva();
    setSpeakingRole(null);
    const getPartyName = (role: "avatarA" | "avatarB") =>
      role === "avatarA"
        ? mediationCase.avatarA.nombre
        : mediationCase.avatarB.nombre;

    if (caucusTarget === target) {
      setCaucusTarget(null);
      setRecipient("both");
      onAppendSystemMessage(
        `Cierre de sesión privada (caucus) con ${getPartyName(
          target
        )}. Ambas partes regresan a la sesión conjunta.`,
        null
      );
    } else {
      if (caucusTarget !== null) {
        // Switching directly A -> B or B -> A: close previous caucus FIRST with caucusTarget = null
        onAppendSystemMessage(
          `Cierre de sesión privada (caucus) con ${getPartyName(
            caucusTarget
          )}.`,
          null
        );
      }
      setCaucusTarget(target);
      setRecipient(target);
      onAppendSystemMessage(
        `Inicio de sesión privada (caucus) exclusivamente con ${getPartyName(
          target
        )}. La otra parte espera fuera de sala y no escucha esta conversación.`,
        null
      );
    }
  };

  const handlePlayMessageAudio = (role: "avatarA" | "avatarB", text: string) => {
    const gender =
      role === "avatarA"
        ? mediationCase.avatarA.genero
        : mediationCase.avatarB.genero;
    const emotion =
      role === "avatarA" ? avatarAState.emocion : avatarBState.emocion;
    speakAvatarMessage({
      text,
      role,
      gender,
      emotion,
      useNeural: useNeuralVoice,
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
      setStageAdvanceBlockedReason(null);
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
              ...(mediationCase.temasPotencialesAgenda
                ? { temasPotencialesAgenda: mediationCase.temasPotencialesAgenda }
                : {}),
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
            firstSpeaker,
            institutionMode,
            noAgreementScenario,
            damChecklist: activeChecklists.stage1,
            narrationChecklist: syncLegacyNarrationChecklist(
              activeChecklists.stage2
            ),
            stageChecklists: activeChecklists,
            stageAlerts,
            caucusMemory,
            lastSpeaker: lastAvatarSpeaker,
            rotafolio,
            convenio,
            sessionRollingSummary,
            triggeredGauntletIds: triggeredGauntletIds ?? [],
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

        const syncedDamChecklist =
          reply.damChecklist ?? reply.stageChecklists?.stage1;
        const syncedNarrationChecklist =
          reply.narrationChecklist ??
          (reply.stageChecklists
            ? syncLegacyNarrationChecklist(reply.stageChecklists.stage2)
            : undefined);

        if (reply.stageAdvanceBlockedReason) {
          setStageAdvanceBlockedReason(reply.stageAdvanceBlockedReason);
        }

        // Director decided mediator is mid-thought: record mediator text & update thermometer without interrupting
        if (reply.directorAction === "LISTEN_AND_WAIT") {
          onNewTurn({
            mediatorMessage: finalMediatorMessage,
            avatarMessages: [],
            avatarAState: reply.avatarAState,
            avatarBState: reply.avatarBState,
            suggestedStage: reply.suggestedStage,
            damChecklist: syncedDamChecklist,
            narrationChecklist: syncedNarrationChecklist,
            stageChecklists: reply.stageChecklists,
            stageAlerts: reply.stageAlerts,
            caucusMemory: reply.caucusMemory,
            firstSpeaker: reply.firstSpeaker,
            sessionRollingSummary: reply.sessionRollingSummary,
            triggeredGauntletIds: reply.triggeredGauntletIds,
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
          damChecklist: syncedDamChecklist,
          narrationChecklist: syncedNarrationChecklist,
          stageChecklists: reply.stageChecklists,
          stageAlerts: reply.stageAlerts,
          caucusMemory: reply.caucusMemory,
          firstSpeaker: reply.firstSpeaker,
          sessionRollingSummary: reply.sessionRollingSummary,
          triggeredGauntletIds: reply.triggeredGauntletIds,
        });

        if (!isMuted) {
          lastAvatarSpokenTextRef.current = normalizeForSpeechCompare(
            replyList.map((item) => item.message).join(" ")
          );
          speakAvatarQueue(
            replyList.map((item) => ({
              text: item.message,
              role: item.speaker,
              gender:
                item.speaker === "avatarA"
                  ? mediationCase.avatarA.genero
                  : mediationCase.avatarB.genero,
              emotion:
                item.speaker === "avatarA"
                  ? reply.avatarAState.emocion
                  : reply.avatarBState.emocion,
              useNeural: useNeuralVoice,
            })),
            {
              onRoleStart: (role) => setSpeakingRole(role),
              onComplete: () => {
                setSpeakingRole(null);
                lastAvatarFinishedAtRef.current = performance.now();
                // Longer Echo Guard before reopening mic in Mesa Viva
                scheduleMesaVivaResume(950);
              },
            }
          );
        } else {
          lastAvatarFinishedAtRef.current = performance.now();
          scheduleMesaVivaResume(600);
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
      activeChecklists,
      avatarAState,
      avatarBState,
      caucusMemory,
      caucusTarget,
      convenio,
      currentStage,
      difficulty,
      firstSpeaker,
      institutionMode,
      isEvaluating,
      isMuted,
      isSending,
      lastAvatarSpeaker,
      mediationCase,
      messages,
      noAgreementScenario,
      onNewTurn,
      recipient,
      rotafolio,
      scheduleMesaVivaResume,
      sessionRollingSummary,
      solicitante,
      stageAlerts,
      triggeredGauntletIds,
      tutorMode,
      useNeuralVoice,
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
    finalPreviewRef.current = "";
    livePreviewRef.current = "";
    speechDetectedRef.current = false;
    speechFramesRef.current = 0;
    speechStartTsRef.current = 0;
    speechDurationMsRef.current = 0;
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
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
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
                18,
                Math.round(ambientFloorRef.current + 12)
              );

              if (scaled >= speechThreshold) {
                speechFramesRef.current += 1;
                lastVoiceTimestampRef.current = now;
                if (!speechDetectedRef.current && speechFramesRef.current >= 12) {
                  speechDetectedRef.current = true;
                  speechStartTsRef.current = now;
                  setHasSpokenInTurn(true);
                  setListeningStatusNote(null);
                }
                if (speechDetectedRef.current) {
                  speechDurationMsRef.current = now - speechStartTsRef.current;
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
                  // Ignore ultra-short transient noise (< 350ms speech)
                  if (speechDurationMsRef.current < 350) {
                    speechDetectedRef.current = false;
                    speechFramesRef.current = 0;
                    speechStartTsRef.current = 0;
                    speechDurationMsRef.current = 0;
                    setHasSpokenInTurn(false);
                    setSilenceProgressMs(0);
                  } else {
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
        const capturedSpeechMs = speechDurationMsRef.current;
        const finalPreview = dedupeRepeatedPhrases(
          normalizeMediationText(finalPreviewRef.current.trim())
        );
        const fallbackPreview = dedupeRepeatedPhrases(
          normalizeMediationText(livePreviewRef.current.trim())
        );
        const chunks = audioChunksRef.current;
        const blobType = recorder.mimeType || "audio/webm";
        cleanupAudioHardware();

        const isSilenceHallucination = (txt: string) => {
          if (!mesaVivaRef.current) return false;
          const norm = normalizeForSpeechCompare(txt);
          if (!norm) return true;
          if (
            capturedSpeechMs < 1500 &&
            SILENCE_HALLUCINATION_PHRASES.has(norm)
          ) {
            return true;
          }
          return false;
        };

        // Fast path (0 ms) only when Web Speech has clear, non-trivial text (>= 2 words or final >= 5 chars)
        const fastPreviewWords = fallbackPreview.split(/\s+/).filter(Boolean);
        const canUseFastPreview =
          shouldSend &&
          (fastPreviewWords.length >= 2 || finalPreview.length >= 5);

        if (canUseFastPreview) {
          const bestPreview =
            finalPreview.length >= 5 ? finalPreview : fallbackPreview;
          if (
            isLikelyAvatarEcho(bestPreview) ||
            isSilenceHallucination(bestPreview)
          ) {
            setInterimTranscript("");
            scheduleMesaVivaResume(450);
            return;
          }
          const existingInput = inputRef.current.trim();
          const merged = existingInput
            ? `${existingInput} ${bestPreview}`
            : bestPreview;
          setInput("");
          setInterimTranscript("");
          void handleSendRef.current(merged);
          return;
        }

        if (chunks.length === 0) {
          scheduleMesaVivaResume(400);
          return;
        }

        const audioBlob = new Blob(chunks, { type: blobType });
        // Skip tiny silence/click clips before hitting /api/transcribe
        if (
          shouldSend &&
          audioBlob.size < 3200 &&
          finalPreview.split(/\s+/).filter(Boolean).length < 2
        ) {
          setInterimTranscript("");
          scheduleMesaVivaResume(400);
          return;
        }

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

          const finalText = dedupeRepeatedPhrases(
            normalizeMediationText(
              String(data.transcript || finalPreview || fallbackPreview || "")
            )
          );
          if (
            !finalText ||
            isLikelyAvatarEcho(finalText) ||
            isSilenceHallucination(finalText)
          ) {
            if (mesaVivaRef.current) {
              // No clear speech or avatar echo detected in hands-free mode: resume listening silently
              scheduleMesaVivaResume(450);
            } else if (!finalText) {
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
          if (
            fallbackPreview &&
            shouldSend &&
            !isLikelyAvatarEcho(fallbackPreview) &&
            !isSilenceHallucination(fallbackPreview)
          ) {
            setInput("");
            void handleSendRef.current(fallbackPreview);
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
              const finalParts: string[] = [];
              const interimParts: string[] = [];
              for (let i = 0; i < event.results.length; i++) {
                const res = event.results[i];
                const piece = res[0]?.transcript?.trim();
                if (!piece) continue;
                if (res.isFinal) {
                  finalParts.push(piece);
                } else {
                  interimParts.push(piece);
                }
              }
              const finalJoined = dedupeRepeatedPhrases(finalParts.join(" "));
              const combined = dedupeRepeatedPhrases(
                [...finalParts, ...interimParts].join(" ")
              );
              finalPreviewRef.current = finalJoined;
              livePreviewRef.current = combined;
              setInterimTranscript(combined);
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
  }, [
    cleanupAudioHardware,
    clearResumeTimer,
    isLikelyAvatarEcho,
    scheduleMesaVivaResume,
  ]);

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
  const currentStageProgress = getStageProgress(
    currentStage as StageNumber,
    activeChecklists
  );
  const rotafolioCount =
    rotafolio.agendaItems.length + rotafolio.optionMatrix.length;
  const toggleDrawerTab = (
    tab: "termometro" | "ficha" | "rotafolio" | "convenio"
  ) => {
    setRightDrawerTab((prev) => (prev === tab ? null : tab));
    setMobileRailOpen(false);
  };
  const drawerTitleMap: Record<
    "termometro" | "ficha" | "rotafolio" | "convenio",
    string
  > = {
    termometro: "Termómetro de Avance",
    ficha: "Ficha del Caso",
    rotafolio: "Rotafolio Digital",
    convenio: "Borrador de Convenio",
  };

  const renderRailContent = () => (
    <div className="flex h-full flex-col justify-between gap-6 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <div className="flex flex-col gap-5 overflow-y-auto">
        {/* Exit & Case Identity */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                stopSpeaking();
                deactivateMesaViva();
                onExitToLobby();
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#55423D] transition hover:text-[#1B1C1A]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Lobby</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileRailOpen(false)}
              className="rounded-md p-1 text-[#55423D] hover:bg-[#EFEEEB] lg:hidden"
              aria-label="Cerrar menú lateral"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="flex flex-col gap-2">
            <h1 className="font-display text-lg font-semibold leading-snug text-[#1B1C1A]">
              {mediationCase.titulo}
            </h1>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded-full bg-[#D8F3EF] px-2.5 py-0.5 text-[11px] font-semibold text-[#004D47]">
                {mediationCase.materia}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  difficulty === "gauntlet"
                    ? "bg-[#FEF3C7] text-[#78350F]"
                    : "bg-[#EFEEEB] text-[#55423D]"
                }`}
              >
                {difficulty === "gauntlet" ? "Gauntlet" : "Estándar"}
              </span>
            </div>
          </div>
        </div>

        {/* 6-Stage Vertical Progress Navigation */}
        <nav aria-label="Etapas de mediación" className="flex flex-col gap-1">
          <div className="mb-1 flex items-center justify-between px-1 text-[11px] font-medium text-[#55423D]">
            <span>
              Etapa {currentStage} ·{" "}
              {MEDIATION_STAGES.find((s) => s.id === currentStage)?.short ?? ""}
            </span>
            <span className="font-mono tabular-nums text-[#5E1700]">
              {currentStageProgress.pct}%
            </span>
          </div>
          {MEDIATION_STAGES.map((stage) => {
            const isCurrent = stage.id === currentStage;
            const isCompleted = stage.id < currentStage;
            const stageProg = getStageProgress(
              stage.id as StageNumber,
              activeChecklists
            );
            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => {
                  handleManualStageClick(stage.id);
                  setMobileRailOpen(false);
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs transition ${
                  isCurrent
                    ? "border border-[#DFD9D4] bg-white font-semibold text-[#5E1700] shadow-2xs"
                    : "border border-transparent text-[#55423D] hover:bg-[#EFEEEB] hover:text-[#1B1C1A]"
                }`}
              >
                <span className="flex min-w-0 items-center gap-2">
                  {(isCompleted || stageProg.isComplete) && (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#006A63]" />
                  )}
                  <span className="truncate">{stage.label}</span>
                </span>
                <span
                  className={`shrink-0 font-mono text-[11px] tabular-nums ${
                    isCurrent
                      ? "font-semibold text-[#5E1700]"
                      : stageProg.isComplete
                        ? "text-[#006A63]"
                        : "text-[#7A655F]"
                  }`}
                >
                  {stageProg.pct}%
                </span>
              </button>
            );
          })}
        </nav>

        {/* Support Tools & Guía Paso a Paso */}
        <div className="flex flex-col gap-1 border-t border-[#DFD9D4] pt-4">
          <span className="mb-1 px-2 text-[10px] font-semibold tracking-wider text-[#7A655F] uppercase">
            Herramientas
          </span>

          {tutorMode && (
            <button
              type="button"
              onClick={() => {
                handleOpenExternalGuide();
                setMobileRailOpen(false);
              }}
              className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#1B1C1A] transition hover:bg-[#EFEEEB]"
              title="Abrir guía paso a paso sincronizada en otra pestaña"
            >
              <span className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-[#006A63]" />
                <span>Guía Paso a Paso</span>
              </span>
              <ExternalLink className="h-3 w-3 text-[#7A655F]" />
            </button>
          )}

          <button
            type="button"
            onClick={() => toggleDrawerTab("termometro")}
            className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium transition ${
              rightDrawerTab === "termometro"
                ? "bg-white text-[#5E1700] ring-1 ring-[#DFD9D4]"
                : "text-[#1B1C1A] hover:bg-[#EFEEEB]"
            }`}
          >
            <span className="flex items-center gap-2">
              <Thermometer className="h-4 w-4 text-[#5E1700]" />
              <span>Termómetro de Avance</span>
            </span>
            <span className="rounded-full bg-[#EFEEEB] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#55423D] tabular-nums">
              {currentStageProgress.pct}%
            </span>
          </button>

          <button
            type="button"
            onClick={() => toggleDrawerTab("rotafolio")}
            className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium transition ${
              rightDrawerTab === "rotafolio"
                ? "bg-white text-[#5E1700] ring-1 ring-[#DFD9D4]"
                : "text-[#1B1C1A] hover:bg-[#EFEEEB]"
            }`}
          >
            <span className="flex items-center gap-2">
              <ClipboardList className="h-4 w-4 text-[#55423D]" />
              <span>Rotafolio</span>
            </span>
            {rotafolioCount > 0 && (
              <span className="rounded-full bg-[#D8F3EF] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#004D47] tabular-nums">
                {rotafolioCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => toggleDrawerTab("convenio")}
            className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium transition ${
              rightDrawerTab === "convenio"
                ? "bg-white text-[#5E1700] ring-1 ring-[#DFD9D4]"
                : "text-[#1B1C1A] hover:bg-[#EFEEEB]"
            }`}
          >
            <span className="flex items-center gap-2">
              <FileSignature className="h-4 w-4 text-[#55423D]" />
              <span>Convenio</span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => toggleDrawerTab("ficha")}
            className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium transition ${
              rightDrawerTab === "ficha"
                ? "bg-white text-[#5E1700] ring-1 ring-[#DFD9D4]"
                : "text-[#1B1C1A] hover:bg-[#EFEEEB]"
            }`}
          >
            <span className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-[#55423D]" />
              <span>Ficha del Caso</span>
            </span>
          </button>
        </div>
      </div>

      {/* Bottom Reset Control */}
      <div className="shrink-0 pt-2">
        {confirmReset ? (
          <div className="flex flex-col gap-2 rounded-lg border border-[#B45309]/40 bg-[#FEF3C7] p-2.5 text-xs">
            <span className="font-semibold text-[#78350F]">
              ¿Reiniciar sesión desde cero?
            </span>
            <div className="flex items-center gap-2">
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
                className="flex-1 rounded-md bg-[#5E1700] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#7C2D12]"
              >
                Sí, reiniciar
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-md border border-[#DFD9D4] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#1B1C1A] hover:bg-[#F5F3F0]"
              >
                No
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            disabled={isEvaluating || isSending}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#DFD9D4] bg-[#FBF9F6] px-3 py-2 text-xs font-semibold text-[#55423D] transition hover:bg-[#EFEEEB] hover:text-[#1B1C1A] disabled:opacity-50"
            title="Reiniciar esta simulación desde cero sin guardar"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reiniciar</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="relative flex h-dvh overflow-hidden bg-[#FBF9F6] text-[#1B1C1A]">
      {/* Left Vertical Navigation Rail (Desktop) */}
      <aside
        aria-label="Etapas y herramientas"
        className="hidden w-64 shrink-0 border-r border-[#DFD9D4] bg-[#F5F3F0] lg:flex lg:flex-col"
      >
        {renderRailContent()}
      </aside>

      {/* Mobile Slide-Over Rail */}
      {mobileRailOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <button
            type="button"
            aria-label="Cerrar menú"
            onClick={() => setMobileRailOpen(false)}
            className="fixed inset-0 bg-[#1B1C1A]/30 backdrop-blur-[1px]"
          />
          <aside className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r border-[#DFD9D4] bg-[#F5F3F0] shadow-lg">
            {renderRailContent()}
          </aside>
        </div>
      )}

      {/* Main Center Stage */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Clean Minimal Top Bar */}
        <header className="relative z-20 flex shrink-0 items-center justify-between gap-2 border-b border-[#DFD9D4] bg-[#FBF9F6] px-3 py-2 sm:gap-3 sm:px-6 sm:py-2.5">
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setMobileRailOpen(true)}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#DFD9D4] bg-white text-[#1B1C1A] hover:bg-[#F5F3F0] lg:hidden"
              aria-label="Abrir etapas y herramientas"
            >
              <Menu className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => toggleDrawerTab("termometro")}
              className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full border border-[#5E1700]/25 bg-white px-2.5 font-mono text-[11px] font-semibold text-[#5E1700] tabular-nums lg:hidden"
              aria-label={`Etapa ${currentStage}, avance ${currentStageProgress.pct}%. Abrir termómetro`}
            >
              E{currentStage} · {currentStageProgress.pct}%
            </button>

            <button
              type="button"
              onClick={onToggleTutorMode}
              className={`inline-flex h-9 shrink-0 items-center gap-1 rounded-full border px-2.5 text-[11px] font-semibold transition sm:h-auto sm:gap-1.5 sm:px-3 sm:py-1 ${
                tutorMode
                  ? "border-[#006A63]/25 bg-[#D8F3EF] text-[#004D47] hover:bg-[#BCEBE4]"
                  : "border-[#DFD9D4] bg-[#F5F3F0] text-[#55423D] hover:bg-[#EFEEEB]"
              }`}
              title={`${tutorMode ? "Desactivar" : "Activar"} pistas pedagógicas en vivo (Tutor ${tutorMode ? "ON" : "OFF"})`}
            >
              <GraduationCap className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">Tutor: {tutorMode ? "ON" : "OFF"}</span>
              <span className="sr-only sm:hidden">Tutor</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (!isMuted) {
                  stopSpeaking();
                  setSpeakingRole(null);
                }
                setIsMuted((m) => !m);
              }}
              className={`hidden items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition sm:inline-flex ${
                isMuted
                  ? "border-[#B45309]/30 bg-[#FEF3C7] text-[#78350F]"
                  : "border-[#DFD9D4] bg-[#EFEEEB] text-[#1B1C1A] hover:bg-[#E4E2DF]"
              }`}
              title={
                isMuted ? "Activar voz de avatares" : "Silenciar voz de avatares"
              }
            >
              {isMuted ? (
                <VolumeX className="h-3.5 w-3.5" />
              ) : (
                <Volume2 className="h-3.5 w-3.5 text-[#006A63]" />
              )}
              <span>
                {isMuted
                  ? "Silenciado"
                  : `Voz ON · ${useNeuralVoice ? "Neural MX" : "Local"}`}
              </span>
            </button>

            {/* Compact Settings Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowSettingsMenu((v) => !v)}
                className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition sm:h-8 sm:w-8 ${
                  showSettingsMenu
                    ? "border-[#5E1700]/40 bg-white text-[#5E1700]"
                    : "border-[#DFD9D4] bg-[#F5F3F0] text-[#55423D] hover:bg-[#EFEEEB] hover:text-[#1B1C1A]"
                }`}
                title="Ajustes de voz, silencio y telemetría"
                aria-label="Abrir ajustes de sala"
              >
                <Settings className="h-4 w-4" />
              </button>

              {showSettingsMenu && (
                <>
                  <button
                    type="button"
                    aria-label="Cerrar ajustes"
                    onClick={() => setShowSettingsMenu(false)}
                    className="fixed inset-0 z-20 cursor-default"
                  />
                  <div className="fixed inset-x-3 top-14 z-30 rounded-xl border border-[#DFD9D4] bg-white p-3.5 shadow-lg sm:absolute sm:inset-x-auto sm:left-0 sm:top-10 sm:w-72">
                    <div className="flex items-center justify-between border-b border-[#DFD9D4] pb-2">
                      <span className="text-xs font-semibold text-[#1B1C1A]">
                        Ajustes de audio y sala
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowSettingsMenu(false)}
                        className="rounded p-0.5 text-[#7A655F] hover:bg-[#F5F3F0]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="mt-3 space-y-3 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-[#55423D]">
                          Salida de voz
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            if (!isMuted) {
                              stopSpeaking();
                              setSpeakingRole(null);
                            }
                            setIsMuted((m) => !m);
                          }}
                          className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold ${
                            isMuted
                              ? "border-[#B45309]/30 bg-[#FEF3C7] text-[#78350F]"
                              : "border-[#006A63]/30 bg-[#D8F3EF] text-[#004D47]"
                          }`}
                        >
                          {isMuted ? "Silenciado" : "Voz ON"}
                        </button>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="font-medium text-[#55423D]">
                          Motor de voz
                        </span>
                        <button
                          type="button"
                          disabled={isMuted}
                          onClick={() => {
                            stopSpeaking();
                            setSpeakingRole(null);
                            setUseNeuralVoice((v) => !v);
                          }}
                          className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold disabled:opacity-40 ${
                            useNeuralVoice
                              ? "border-[#006A63]/30 bg-[#D8F3EF] text-[#004D47]"
                              : "border-[#DFD9D4] bg-[#F5F3F0] text-[#1B1C1A]"
                          }`}
                        >
                          {useNeuralVoice ? "Voz Neural MX" : "Voz Navegador"}
                        </button>
                      </div>

                      <div>
                        <span className="mb-1.5 block font-medium text-[#55423D]">
                          Pausa de silencio (Mesa Viva)
                        </span>
                        <div className="grid grid-cols-3 gap-1 rounded-lg border border-[#DFD9D4] bg-[#F5F3F0] p-0.5 font-mono text-[11px] font-semibold">
                          {SILENCE_TRIGGER_OPTIONS.map((ms) => (
                            <button
                              key={ms}
                              type="button"
                              onClick={() => setSilenceTriggerMs(ms)}
                              className={`rounded-md py-1 transition ${
                                silenceTriggerMs === ms
                                  ? "bg-[#006A63] text-white"
                                  : "text-[#55423D] hover:text-[#1B1C1A]"
                              }`}
                            >
                              {(ms / 1000).toFixed(1)}s
                            </button>
                          ))}
                        </div>
                      </div>

                      {lastTurnTelemetry && (
                        <div className="flex flex-wrap items-center gap-1.5 border-t border-[#DFD9D4] pt-2.5">
                          <span
                            className="inline-flex items-center gap-1 rounded-full bg-[#D8F3EF] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#004D47] tabular-nums"
                            title={
                              lastTurnTelemetry.modelUsed
                                ? `Modelo: ${lastTurnTelemetry.modelUsed}`
                                : "Latencia del último turno"
                            }
                          >
                            <Zap className="h-3 w-3" />
                            {(lastTurnTelemetry.latencyMs / 1000).toFixed(1)}s
                          </span>
                          {typeof lastTurnTelemetry.ragHitsCount === "number" &&
                            lastTurnTelemetry.ragHitsCount > 0 && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#E0EFF8] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#00334F] tabular-nums">
                                <Brain className="h-3 w-3" />
                                RAG · {lastTurnTelemetry.ragHitsCount}
                              </span>
                            )}
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            {/* Timer */}
            <div
              className={`flex items-center gap-1 rounded-lg border px-2 py-1.5 font-mono text-[11px] font-medium tabular-nums sm:gap-1.5 sm:px-2.5 sm:text-xs ${
                isTimeLow
                  ? "border-[#B45309]/40 bg-[#FEF3C7] text-[#78350F]"
                  : "border-[#DFD9D4] bg-[#F5F3F0] text-[#1B1C1A]"
              }`}
            >
              <Clock className="hidden h-3.5 w-3.5 text-[#55423D] sm:block" />
              <span>{formattedRemaining}</span>
              <button
                type="button"
                onClick={() => setTimerPaused((p) => !p)}
                className="-my-2 -mr-1 ml-0.5 rounded p-2.5 hover:bg-[#EFEEEB] sm:my-0 sm:mr-0 sm:p-0.5"
                title={timerPaused ? "Reanudar cronómetro" : "Pausar cronómetro"}
                aria-label={timerPaused ? "Reanudar cronómetro" : "Pausar cronómetro"}
              >
                {timerPaused ? (
                  <Play className="h-3 w-3" />
                ) : (
                  <Pause className="h-3 w-3" />
                )}
              </button>
            </div>

            {/* Primary Evaluate CTA */}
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
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#5E1700] px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#7C2D12] disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-0 sm:px-3.5 sm:text-xs"
            >
              {isEvaluating ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span className="hidden sm:inline">Evaluando...</span>
                </>
              ) : (
                <>
                  <ClipboardCheck className="h-3.5 w-3.5" />
                  <span className="sm:hidden">Evaluar</span>
                  <span className="hidden sm:inline">Finalizar y Evaluar</span>
                </>
              )}
            </button>
          </div>
        </header>

        {/* Workspace Area: Center Room + Optional Pinned Right Panel */}
        <div className="relative flex min-h-0 flex-1 overflow-hidden">
          <main className="mx-auto flex min-h-0 w-full max-w-4xl flex-1 flex-col gap-2.5 overflow-hidden px-3 py-2.5 sm:gap-3 sm:px-6 sm:py-3.5">
            {stageWarning && (
              <div className="flex shrink-0 items-center justify-between gap-2 rounded-lg border border-[#B45309]/35 bg-[#FEF3C7] px-3 py-1.5 text-[11px] text-[#78350F]">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#B45309]" />
                  <span>
                    Avanzaste manualmente de Etapa {stageWarning.fromStage} a Etapa{" "}
                    {stageWarning.toStage} con obligatorios pendientes:{" "}
                    <strong>{stageWarning.missingCodes.join(", ")}</strong>. Esto se
                    reflejará en la evaluación.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setStageWarning(null)}
                  className="rounded p-0.5 text-[#78350F] hover:bg-[#FDE68A]/60"
                  aria-label="Cerrar advertencia"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {/* Parties & Discreet Equity Bar */}
            <section aria-label="Partes" className="shrink-0 space-y-1.5 sm:space-y-2">
              <div className="grid grid-cols-2 gap-1.5 sm:gap-3">
                <AvatarCard
                  role="avatarA"
                  profile={mediationCase.avatarA}
                  state={avatarAState}
                  avatarSeed={`${sessionId ?? mediationCase.id}:avatarA:${mediationCase.avatarA.nombre}`}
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
                  avatarSeed={`${sessionId ?? mediationCase.id}:avatarB:${mediationCase.avatarB.nombre}`}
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

              <div className="flex items-center gap-2 rounded-lg border border-[#DFD9D4] bg-[#F5F3F0] px-2.5 py-1.5 text-[11px] sm:flex-wrap sm:justify-between sm:gap-2 sm:px-3">
                <div className="flex shrink-0 items-center gap-1.5 font-medium text-[#55423D]">
                  <Scale className="h-3.5 w-3.5 text-[#5E1700]" />
                  <span className="hidden sm:inline">Equidad de palabra</span>
                  <span className="sm:hidden">Equidad</span>
                  {equityStats.imbalanced && (
                    <span
                      className="h-1.5 w-1.5 rounded-full bg-[#B45309] sm:hidden"
                      aria-label="Desbalance de participación"
                    />
                  )}
                </div>
                <div className="flex min-w-[60px] flex-1 items-center gap-2">
                  <div className="flex h-1.5 flex-1 overflow-hidden rounded-full bg-[#E4E2DF]">
                    <div
                      className="bg-[#5E1700] transition-all duration-500"
                      style={{ width: `${equityStats.pctA}%` }}
                    />
                    <div
                      className="bg-[#00334F] transition-all duration-500"
                      style={{ width: `${equityStats.pctB}%` }}
                    />
                  </div>
                </div>
                <span className="hidden font-mono text-[11px] font-medium text-[#1B1C1A] tabular-nums sm:inline">
                  {mediationCase.avatarA.nombre.split(" ")[0]} {equityStats.pctA}%
                  {" / "}
                  {mediationCase.avatarB.nombre.split(" ")[0]} {equityStats.pctB}%
                </span>
                <span className="shrink-0 font-mono text-[10px] font-medium text-[#1B1C1A] tabular-nums sm:hidden">
                  {equityStats.pctA}/{equityStats.pctB}
                </span>
                {equityStats.imbalanced && (
                  <span className="hidden rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[10px] font-semibold text-[#78350F] sm:inline">
                    Desbalance — invita a la otra parte
                  </span>
                )}
              </div>
            </section>

            {/* Active Caucus Banner */}
            {caucusTarget && (
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-lg border border-[#00334F]/25 bg-[#E0EFF8] px-3.5 py-2 text-xs text-[#00334F]">
                <div className="flex items-center gap-2">
                  <Lock className="h-4 w-4 shrink-0" />
                  <span>
                    <strong>Sesión Privada (Caucus) activa</strong> con{" "}
                    <strong>
                      {caucusTarget === "avatarA"
                        ? mediationCase.avatarA.nombre
                        : mediationCase.avatarB.nombre}
                    </strong>
                    . Lo conversado aquí es confidencial.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleCaucus(caucusTarget)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#00334F] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#00446A]"
                >
                  <Unlock className="h-3 w-3" />
                  Volver a Conjunta
                </button>
              </div>
            )}

            {/* Live Transcript Card */}
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-[#DFD9D4] bg-white">
              <div className="flex-1 space-y-3 overflow-y-auto p-3 sm:p-5">
                {hasApiKey === false && (
                  <div className="rounded-lg border border-[#B45309]/30 bg-[#FEF3C7] p-3 text-xs text-[#78350F]">
                    <strong>Aviso:</strong> <code>GEMINI_API_KEY</code> no está
                    configurada en el servidor. Configúrala en{" "}
                    <code>.env.local</code> para recibir respuestas en vivo.
                  </div>
                )}

                {messages.length === 0 ? (
                  <div className="flex min-h-full flex-col items-center justify-center py-4 text-center sm:py-6">
                    <div className="rounded-full bg-[#D8F3EF] p-2.5 text-[#006A63] sm:p-3.5">
                      <Users className="h-5 w-5 sm:h-6 sm:w-6" />
                    </div>
                    <h2 className="mt-2.5 font-display text-base font-semibold text-[#1B1C1A] sm:mt-3 sm:text-lg">
                      Ambas partes están listas para escucharte
                    </h2>
                    <p className="mt-1.5 max-w-md text-[11px] leading-relaxed text-[#55423D] sm:mt-1.5 sm:text-xs">
                      Activa <strong>Mesa Viva (Manos Libres)</strong> para hablar
                      con naturalidad: tras{" "}
                      <strong className="font-mono text-[#1B1C1A]">
                        {(silenceTriggerMs / 1000).toFixed(1)}s
                      </strong>{" "}
                      de silencio,{" "}
                      <strong>
                        {mediationCase.avatarA.nombre.split(" ")[0]} y{" "}
                        {mediationCase.avatarB.nombre.split(" ")[0]}
                      </strong>{" "}
                      responderán automáticamente en voz alta.
                    </p>
                    <div className="mt-3 flex flex-wrap items-center justify-center gap-2.5 sm:mt-4">
                      {!mesaVivaActive ? (
                        <button
                          type="button"
                          onClick={handleToggleMesaViva}
                          disabled={isSending || isEvaluating || isTranscribing}
                          className="inline-flex items-center gap-2 rounded-lg bg-[#006A63] px-4 py-2 text-[11px] font-semibold text-white transition hover:bg-[#00524C] disabled:opacity-50 sm:px-5 sm:py-2.5 sm:text-xs"
                        >
                          <Headphones className="h-4 w-4" />
                          Activar Mesa Viva (
                          {(silenceTriggerMs / 1000).toFixed(1)}s silencio)
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleToggleMesaViva}
                          className="inline-flex items-center gap-2 rounded-lg bg-[#BA1A1A] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#93000A]"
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
                          <span className="rounded-full border border-[#00334F]/15 bg-[#E0EFF8] px-3 py-1 text-[11px] font-medium text-[#00334F]">
                            {msg.content}
                          </span>
                        </div>
                      );
                    }

                    const isMediator = msg.sender === "mediator";
                    const isAvatarA = msg.sender === "avatarA";
                    const senderName = isMediator
                      ? "Mediador"
                      : isAvatarA
                        ? mediationCase.avatarA.nombre
                        : mediationCase.avatarB.nombre;

                    if (isMediator) {
                      return (
                        <div
                          key={msg.id}
                          className={`flex flex-col gap-1 border-l-2 py-1 pl-3.5 ${
                            msg.isCaucus
                              ? "border-[#00334F]"
                              : "border-[#5E1700]"
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-[11px] font-semibold ${
                                msg.isCaucus
                                  ? "text-[#00334F]"
                                  : "text-[#5E1700]"
                              }`}
                            >
                              {senderName}
                              {msg.isCaucus && " · Caucus"}
                              {msg.recipient !== "both"
                                ? ` → ${
                                    msg.recipient === "avatarA"
                                      ? mediationCase.avatarA.nombre.split(" ")[0]
                                      : mediationCase.avatarB.nombre.split(" ")[0]
                                  }`
                                : ""}
                            </span>
                          </div>
                          <p className="max-w-prose whitespace-pre-wrap text-sm leading-relaxed text-[#1B1C1A]">
                            {msg.content}
                          </p>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={msg.id}
                        className={`rounded-xl p-3.5 ${
                          msg.isCaucus
                            ? "border border-[#00334F]/20 bg-[#E0EFF8]/50"
                            : "bg-[#F5F3F0]"
                        }`}
                      >
                        <div className="mb-1 flex items-center justify-between gap-3">
                          <span className="text-xs font-semibold text-[#1B1C1A]">
                            {senderName}
                            {msg.isCaucus && (
                              <span className="ml-1.5 text-[10px] font-medium text-[#00334F]">
                                · Caucus privado
                              </span>
                            )}
                          </span>

                          <div className="flex items-center gap-1.5">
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
                              className="inline-flex min-h-8 min-w-8 items-center justify-center gap-1 rounded-md px-2 py-1 text-[10px] font-medium text-[#55423D] transition hover:bg-white hover:text-[#00334F] sm:min-h-0 sm:min-w-0 sm:px-1.5 sm:py-0.5"
                              title="Enseñar o corregir a la IA sobre este turno"
                              aria-label="Enseñar o corregir a la IA sobre este turno"
                            >
                              <Brain className="h-3 w-3" />
                              <span className="hidden sm:inline">
                                Enseñar / Corregir
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handlePlayMessageAudio(
                                  isAvatarA ? "avatarA" : "avatarB",
                                  msg.content
                                )
                              }
                              className="inline-flex min-h-8 min-w-8 items-center justify-center gap-1 rounded-md px-2 py-1 text-[10px] font-medium text-[#55423D] transition hover:bg-white hover:text-[#006A63] sm:min-h-0 sm:min-w-0 sm:px-1.5 sm:py-0.5"
                              title="Reproducir voz de esta intervención"
                              aria-label="Reproducir voz de esta intervención"
                            >
                              <Volume2 className="h-3.5 w-3.5" />
                              <span className="hidden sm:inline">Audio</span>
                            </button>
                          </div>
                        </div>
                        <p className="max-w-prose whitespace-pre-wrap text-sm leading-relaxed text-[#1B1C1A]">
                          {msg.content}
                        </p>

                        {msg.detectedTechnique && (
                          <div className="mt-2.5">
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DFD9D4] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#006A63]">
                              <CheckCircle2 className="h-3 w-3 shrink-0" />
                              Técnica detectada: {msg.detectedTechnique}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}

                {listeningStatusNote && !isSending && !isTranscribing && (
                  <div className="flex items-center justify-center py-1">
                    <span className="rounded-full border border-[#006A63]/20 bg-[#D8F3EF] px-3 py-1 text-[11px] font-medium text-[#004D47]">
                      {listeningStatusNote}
                    </span>
                  </div>
                )}

                {isTranscribing && (
                  <div className="flex items-center justify-between gap-2 text-xs text-[#00334F]">
                    <div className="flex items-center gap-2">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Transcribiendo tu voz con respaldo Gemini (es-MX)...</span>
                    </div>
                    <button
                      type="button"
                      onClick={handleCancelActiveRequest}
                      className="inline-flex items-center gap-1 rounded-md border border-[#DFD9D4] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#1B1C1A] hover:bg-[#F5F3F0]"
                    >
                      <X className="h-3 w-3" />
                      Cancelar
                    </button>
                  </div>
                )}

                {isSending && (
                  <div className="flex items-center justify-between gap-2 text-xs text-[#55423D]">
                    <div className="flex items-center gap-2">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#006A63]" />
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
                      className="inline-flex items-center gap-1 rounded-md border border-[#DFD9D4] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#1B1C1A] hover:bg-[#F5F3F0]"
                    >
                      <X className="h-3 w-3" />
                      Cancelar
                    </button>
                  </div>
                )}

                <div ref={chatEndRef} />
              </div>

              {/* Stage Advance Blocked Notice */}
              {tutorMode && stageAdvanceBlockedReason && (
                <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[#B45309]/25 bg-[#FEF3C7] px-4 py-1.5 text-[11px] text-[#78350F]">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B45309]" />
                    <span>
                      <strong className="font-semibold">
                        Avance automático retenido:{" "}
                      </strong>
                      {stageAdvanceBlockedReason}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStageAdvanceBlockedReason(null)}
                    className="rounded p-0.5 text-[#78350F] hover:bg-[#FDE68A]/60"
                    aria-label="Cerrar aviso"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              {/* Live Tutor Hint Banner */}
              {tutorMode && latestTutorHint && (
                <div className="shrink-0 border-t border-[#006A63]/15 bg-[#D8F3EF] px-4 py-2 text-xs text-[#004D47]">
                  <div className="flex items-start gap-2">
                    <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[#006A63]" />
                    <div>
                      <span className="font-semibold">Pista del Tutor: </span>
                      <span>{latestTutorHint.hint}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Live Mesa Viva / Mic Capture Banner */}
              {(isListening || (mesaVivaActive && speakingRole)) && (
                <div
                  className={`shrink-0 border-t px-4 py-2 text-xs ${
                    speakingRole
                      ? "border-[#006A63]/20 bg-[#D8F3EF]/80 text-[#004D47]"
                      : "border-[#BA1A1A]/20 bg-[#FFDAD6]/70 text-[#93000A]"
                  }`}
                >
                  {speakingRole ? (
                    <div className="flex items-center gap-2 font-medium">
                      <Volume2 className="h-4 w-4 animate-pulse text-[#006A63]" />
                      <span>
                        Mesa Viva en pausa anti-eco mientras habla{" "}
                        <strong>
                          {speakingRole === "avatarA"
                            ? mediationCase.avatarA.nombre
                            : mediationCase.avatarB.nombre}
                        </strong>{" "}
                        — tu micrófono se reactivará solo.
                      </span>
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 font-semibold">
                          <span className="relative flex h-2 w-2">
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#BA1A1A] opacity-75" />
                            <span className="relative inline-flex h-2 w-2 rounded-full bg-[#BA1A1A]" />
                          </span>
                          <Radio className="h-3.5 w-3.5" />
                          <span>
                            {mesaVivaActive
                              ? hasSpokenInTurn
                                ? silenceProgressMs > 300
                                  ? `Pausa detectada (${silenceSecDisplay}s / ${(silenceTriggerMs / 1000).toFixed(1)}s)...`
                                  : `Mesa Viva captando (${formattedRecTime})`
                                : "Mesa Viva activa — habla cuando quieras"
                              : `Grabando (${formattedRecTime})`}
                          </span>

                          <div
                            className="flex h-2 w-20 items-center overflow-hidden rounded-full bg-white/80"
                            title="Nivel de entrada del micrófono"
                          >
                            <div
                              className="h-full rounded-full bg-[#BA1A1A] transition-all duration-75"
                              style={{ width: `${Math.max(6, audioLevel)}%` }}
                            />
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {!mesaVivaActive && (
                            <button
                              type="button"
                              onClick={() => stopRecording(false)}
                              className="rounded-md border border-[#BA1A1A]/30 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#93000A] hover:bg-[#F5F3F0]"
                            >
                              Solo transcribir
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => stopRecording(true)}
                            className="inline-flex items-center gap-1 rounded-md bg-[#006A63] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#00524C]"
                          >
                            <Send className="h-3 w-3" />
                            Enviar ahora
                          </button>
                        </div>
                      </div>
                      {interimTranscript && (
                        <p className="mt-1.5 rounded-md bg-white/85 px-2.5 py-1 text-[11px] italic text-[#1B1C1A]">
                          Vista previa: &ldquo;{interimTranscript}&rdquo;
                        </p>
                      )}
                    </>
                  )}
                </div>
              )}

              {/* Mic / Room Error Banner */}
              {(micError || roomError) && (
                <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[#BA1A1A]/20 bg-[#FFDAD6] px-4 py-2 text-xs text-[#93000A]">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#BA1A1A]" />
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
                      className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#BA1A1A] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#93000A]"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Reintentar
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Voice-First Composer */}
            <section className="shrink-0 rounded-xl border border-[#DFD9D4] bg-white p-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] sm:p-3">
              {/* Silence Hint Card (Modo Estándar) */}
              {difficulty === "estandar" &&
                showSilenceHint &&
                nextPendingStep && (
                  <div className="mb-2.5 rounded-lg border border-[#006A63]/20 bg-[#D8F3EF]/80 p-2.5 text-xs text-[#004D47]">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2">
                        <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[#006A63]" />
                        <div>
                          <p className="font-semibold">
                            Pista de continuidad · {nextPendingStep.code}{" "}
                            {nextPendingStep.title}
                          </p>
                          <p className="mt-0.5 text-[11px] italic">
                            &ldquo;{nextPendingStep.example}&rdquo;
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        {tutorMode && (
                          <button
                            type="button"
                            onClick={handleOpenExternalGuide}
                            className="inline-flex items-center gap-1 rounded-md border border-[#006A63]/25 bg-white px-2 py-1 text-[10px] font-semibold text-[#004D47] hover:bg-[#F5F3F0]"
                          >
                            <ExternalLink className="h-3 w-3" />
                            /guia
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            silenceHintDismissedKeyRef.current = `${currentStage}:${messages.length}:${nextPendingStep.key}`;
                            setShowSilenceHint(false);
                          }}
                          className="rounded p-1 text-[#004D47] hover:bg-white/60"
                          aria-label="Cerrar pista"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                )}

              {/* Top Controls Row */}
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleToggleMesaViva}
                    disabled={isEvaluating}
                    className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                      mesaVivaActive
                        ? "bg-[#BA1A1A] text-white hover:bg-[#93000A]"
                        : "bg-[#D8F3EF] text-[#004D47] hover:bg-[#BCEBE4]"
                    }`}
                    title={`Escucha continua manos libres (${(silenceTriggerMs / 1000).toFixed(1)}s de silencio)`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        mesaVivaActive ? "bg-white" : "bg-[#006A63]"
                      }`}
                    />
                    <span>
                      {mesaVivaActive ? (
                        "Mesa Viva: ON"
                      ) : (
                        <>
                          Mesa Viva
                          <span className="hidden sm:inline">
                            {" "}({(silenceTriggerMs / 1000).toFixed(1)}s)
                          </span>
                        </>
                      )}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleManualMic}
                    disabled={isSending || isEvaluating || isTranscribing}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold text-white transition ${
                      isListening || mesaVivaActive
                        ? "bg-[#BA1A1A] hover:bg-[#93000A]"
                        : "bg-[#006A63] hover:bg-[#00524C]"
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
                        <MicOff className="h-3.5 w-3.5" />
                        <span>{mesaVivaActive ? "Pausar" : "Detener"}</span>
                      </>
                    ) : (
                      <>
                        <Mic className="h-3.5 w-3.5" />
                        <span>Hablar</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="hidden font-medium text-[#55423D] sm:inline">
                    Dirigido a:
                  </span>
                  {caucusTarget ? (
                    <span className="inline-flex items-center gap-1 rounded-md bg-[#00334F] px-2.5 py-1 font-semibold text-white">
                      <Lock className="h-3 w-3" />
                      Solo{" "}
                      {caucusTarget === "avatarA"
                        ? mediationCase.avatarA.nombre.split(" ")[0]
                        : mediationCase.avatarB.nombre.split(" ")[0]}
                    </span>
                  ) : (
                    <div className="inline-flex items-center gap-0.5 rounded-lg border border-[#DFD9D4] bg-[#F5F3F0] p-0.5">
                      <button
                        type="button"
                        onClick={() => setRecipient("both")}
                        className={`rounded-md px-2.5 py-1 font-medium transition ${
                          recipient === "both"
                            ? "border border-[#DFD9D4] bg-white font-semibold text-[#5E1700]"
                            : "text-[#55423D] hover:text-[#1B1C1A]"
                        }`}
                      >
                        Ambos
                      </button>
                      <button
                        type="button"
                        onClick={() => setRecipient("avatarA")}
                        className={`rounded-md px-2.5 py-1 font-medium transition ${
                          recipient === "avatarA"
                            ? "border border-[#DFD9D4] bg-white font-semibold text-[#5E1700]"
                            : "text-[#55423D] hover:text-[#1B1C1A]"
                        }`}
                      >
                        {mediationCase.avatarA.nombre.split(" ")[0]}
                      </button>
                      <button
                        type="button"
                        onClick={() => setRecipient("avatarB")}
                        className={`rounded-md px-2.5 py-1 font-medium transition ${
                          recipient === "avatarB"
                            ? "border border-[#DFD9D4] bg-white font-semibold text-[#5E1700]"
                            : "text-[#55423D] hover:text-[#1B1C1A]"
                        }`}
                      >
                        {mediationCase.avatarB.nombre.split(" ")[0]}
                      </button>
                    </div>
                  )}

                  {difficulty === "estandar" && nextPendingStep && (
                    <button
                      type="button"
                      onClick={() => {
                        silenceHintDismissedKeyRef.current = null;
                        setShowSilenceHint((prev) => !prev);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#DFD9D4] bg-white px-2.5 py-1 font-medium text-[#1B1C1A] transition hover:bg-[#F5F3F0]"
                    >
                      <Lightbulb className="h-3 w-3 text-[#006A63]" />
                      <span>¿Qué sigue?</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Text Input Fallback Row */}
              <div className="flex items-end gap-2">
                <textarea
                  rows={1}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  disabled={isSending || isEvaluating || isTranscribing}
                  placeholder="Escribe tu intervención…"
                  title="Presiona Enter para enviar"
                  className="max-h-24 min-h-[40px] flex-1 resize-none rounded-lg border border-[#DFD9D4] bg-[#FBF9F6] px-3.5 py-2 text-base text-[#1B1C1A] placeholder:text-[#7A655F] focus:border-[#5E1700] focus:bg-white focus:outline-none disabled:bg-[#F5F3F0] sm:text-sm"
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
                  aria-label="Enviar intervención"
                  className="inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#5E1700] text-xs font-semibold text-white transition hover:bg-[#7C2D12] disabled:cursor-not-allowed disabled:opacity-50 sm:h-[40px] sm:w-auto sm:px-4"
                >
                  {isSending || isTranscribing ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                  )}
                  <span className="hidden sm:inline">Enviar</span>
                </button>
              </div>
            </section>
          </main>

          {/* On-Demand Right Drawer (or Pinned Panel on xl) */}
          {rightDrawerTab && (
            <>
              {!drawerPinned ? (
                <button
                  type="button"
                  aria-label="Cerrar panel"
                  onClick={() => setRightDrawerTab(null)}
                  className="fixed inset-0 z-30 bg-[#1B1C1A]/20 backdrop-blur-[1px] xl:bg-[#1B1C1A]/15"
                />
              ) : (
                <button
                  type="button"
                  aria-label="Cerrar panel"
                  onClick={() => setRightDrawerTab(null)}
                  className="fixed inset-0 z-30 bg-[#1B1C1A]/20 backdrop-blur-[1px] xl:hidden"
                />
              )}
              <aside
                aria-label={drawerTitleMap[rightDrawerTab]}
                className={`flex flex-col border-l border-[#DFD9D4] bg-white ${
                  drawerPinned
                    ? "fixed bottom-0 right-0 top-0 z-40 w-full max-w-[460px] shadow-xl xl:static xl:z-auto xl:h-full xl:w-[420px] xl:max-w-none xl:shrink-0 xl:shadow-none"
                    : "fixed bottom-0 right-0 top-0 z-40 w-full max-w-[460px] shadow-xl"
                }`}
              >
                <header className="flex shrink-0 items-center justify-between gap-2 border-b border-[#DFD9D4] bg-[#FBF9F6] px-4 py-3">
                  <h2 className="font-display text-base font-semibold text-[#1B1C1A]">
                    {drawerTitleMap[rightDrawerTab]}
                  </h2>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setDrawerPinned((p) => !p)}
                      className={`hidden items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition xl:inline-flex ${
                        drawerPinned
                          ? "border-[#006A63]/30 bg-[#D8F3EF] text-[#004D47]"
                          : "border-[#DFD9D4] bg-white text-[#55423D] hover:bg-[#F5F3F0]"
                      }`}
                      title={
                        drawerPinned
                          ? "Desanclar panel (modo flotante)"
                          : "Anclar panel junto a la sala"
                      }
                    >
                      {drawerPinned ? (
                        <>
                          <PinOff className="h-3 w-3" />
                          <span>Desanclar</span>
                        </>
                      ) : (
                        <>
                          <Pin className="h-3 w-3" />
                          <span>Anclar</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDrawerPinned(false);
                        setRightDrawerTab(null);
                      }}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#55423D] hover:bg-[#EFEEEB] hover:text-[#1B1C1A]"
                      aria-label="Cerrar panel"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </header>

                <div className="min-h-0 flex-1 overflow-y-auto p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                  {rightDrawerTab === "termometro" ? (
                    <DamThermometer
                      checklist={activeChecklists.stage1}
                      narrationChecklist={syncLegacyNarrationChecklist(
                        activeChecklists.stage2
                      )}
                      stageChecklists={activeChecklists}
                      currentStage={currentStage}
                      onSelectStage={handleManualStageClick}
                      institutionMode={institutionMode}
                      caucusMemory={caucusMemory}
                      tutorMode={tutorMode}
                      defaultExpanded
                    />
                  ) : (
                    <WorkspacePanel
                      mediationCase={mediationCase}
                      rotafolio={rotafolio}
                      convenio={convenio}
                      damChecklist={activeChecklists.stage1}
                      tutorMode={tutorMode}
                      institutionMode={institutionMode}
                      currentStage={currentStage}
                      caucusMemory={caucusMemory}
                      activeTabOverride={rightDrawerTab}
                      onTabChange={(t) => setRightDrawerTab(t)}
                      onUpdateRotafolio={onUpdateRotafolio}
                      onUpdateConvenio={onUpdateConvenio}
                      onInsertPromptSuggestion={(example) => {
                        setInput((prev) =>
                          prev.trim() ? `${prev.trim()} ${example}` : example
                        );
                        if (!drawerPinned) {
                          setRightDrawerTab(null);
                        }
                      }}
                    />
                  )}
                </div>
              </aside>
            </>
          )}
        </div>
      </div>

      {teachTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B1C1A]/45 p-4 backdrop-blur-xs">
          <div className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#DFD9D4] bg-white shadow-2xl">
            <div className="flex items-center justify-between rounded-t-2xl border-b border-[#DFD9D4] bg-[#F5F3F0] px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Brain className="h-4 w-4 text-[#00334F]" />
                <h3 className="font-display text-sm font-semibold text-[#1B1C1A]">
                  Enseñar o corregir a la IA (Memoria RAG)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setTeachTarget(null)}
                className="rounded-md p-1 text-[#55423D] hover:bg-[#EFEEEB] hover:text-[#1B1C1A]"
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
              <div className="rounded-lg border border-[#DFD9D4] bg-[#FBF9F6] p-2.5 text-[11px] text-[#55423D]">
                <span className="font-semibold text-[#1B1C1A]">
                  {teachTarget.senderName}:
                </span>{" "}
                &ldquo;{teachTarget.excerpt}&rdquo;
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[#55423D]">
                    Etapa
                  </label>
                  <select
                    value={teachStage}
                    onChange={(e) => setTeachStage(Number(e.target.value))}
                    className="w-full rounded-lg border border-[#DFD9D4] bg-white px-2.5 py-1.5 text-base text-[#1B1C1A] sm:text-xs"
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
                  <label className="mb-1 block text-[11px] font-semibold text-[#55423D]">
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
                    className="w-full rounded-lg border border-[#DFD9D4] bg-white px-2.5 py-1.5 text-base text-[#1B1C1A] sm:text-xs"
                  >
                    <option value="avatar_correction">Corrección de Avatar</option>
                    <option value="evaluator_rule">Criterio Evaluador</option>
                    <option value="rubric_note">Nota de Rúbrica</option>
                    <option value="style_preference">Estilo / Lenguaje</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#55423D]">
                  Título de la regla
                </label>
                <input
                  type="text"
                  value={teachTitle}
                  onChange={(e) => setTeachTitle(e.target.value)}
                  className="w-full rounded-lg border border-[#DFD9D4] bg-white px-3 py-1.5 text-base text-[#1B1C1A] sm:text-xs"
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#55423D]">
                  ¿Qué debió responder o evitar el avatar?
                </label>
                <textarea
                  rows={3}
                  value={teachLesson}
                  onChange={(e) => setTeachLesson(e.target.value)}
                  placeholder="Ej. En DAM 1.1.3 solo responde sobre el tráfico brevemente y no cuentes todavía el conflicto."
                  className="w-full rounded-lg border border-[#DFD9D4] bg-white px-3 py-2 text-base text-[#1B1C1A] sm:text-xs"
                  required
                />
              </div>

              {teachFeedback && (
                <div
                  className={`rounded-lg px-3 py-2 text-xs ${
                    teachFeedback.type === "ok"
                      ? "border border-[#006A63]/25 bg-[#D8F3EF] text-[#004D47]"
                      : "border border-[#BA1A1A]/25 bg-[#FFDAD6] text-[#93000A]"
                  }`}
                >
                  {teachFeedback.text}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setTeachTarget(null)}
                  className="rounded-lg border border-[#DFD9D4] px-3.5 py-1.5 text-xs font-semibold text-[#55423D] hover:bg-[#F5F3F0]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSavingTeach || !teachTitle.trim() || !teachLesson.trim()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#00334F] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#00446A] disabled:opacity-50"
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
