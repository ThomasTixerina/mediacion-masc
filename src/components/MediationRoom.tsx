"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  GraduationCap,
  Loader2,
  Lock,
  MessageSquare,
  Mic,
  MicOff,
  Pause,
  Play,
  Scale,
  Send,
  Sparkles,
  Unlock,
  Users,
  Volume2,
  VolumeX,
  Wrench,
} from "lucide-react";
import AvatarCard from "@/components/AvatarCard";
import WorkspacePanel from "@/components/WorkspacePanel";
import {
  createSpeechRecognition,
  isSTTSupported,
  speakAvatarMessage,
  stopSpeaking,
  type SpeechRecognitionLike,
} from "@/lib/speech";
import {
  MEDIATION_STAGES,
  type AvatarState,
  type CaucusTarget,
  type ChatMessage,
  type ChatRoomResponse,
  type ConvenioState,
  type Difficulty,
  type MediationCase,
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
    avatarMessage: ChatMessage;
    avatarAState: AvatarState;
    avatarBState: AvatarState;
    suggestedStage: number;
  }) => void;
  onAppendSystemMessage: (content: string, caucusTarget: CaucusTarget) => void;
  onUpdateRotafolio: (next: RotafolioState) => void;
  onUpdateConvenio: (next: ConvenioState) => void;
  onFinishAndEvaluate: () => void;
  onExitToLobby: () => void;
}

export default function MediationRoom({
  mediationCase,
  difficulty,
  durationMinutes,
  elapsedSeconds,
  currentStage,
  tutorMode,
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
  onExitToLobby,
}: MediationRoomProps) {
  const [input, setInput] = useState("");
  const [recipient, setRecipient] = useState<Recipient>("both");
  const [caucusTarget, setCaucusTarget] = useState<CaucusTarget>(null);
  const [isSending, setIsSending] = useState(false);
  const [roomError, setRoomError] = useState<string | null>(null);

  // Audio TTS & STT states
  const [isMuted, setIsMuted] = useState(false);
  const [speakingRole, setSpeakingRole] = useState<"avatarA" | "avatarB" | null>(
    null
  );
  const [isListening, setIsListening] = useState(false);
  const [sttSupported, setSttSupported] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  // Timer pause state
  const [timerPaused, setTimerPaused] = useState(false);

  // Mobile responsive tab ("sala" vs "panel")
  const [mobileView, setMobileView] = useState<"sala" | "panel">("sala");

  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setSttSupported(isSTTSupported());
    return () => {
      stopSpeaking();
      recognitionRef.current?.stop();
    };
  }, []);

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
  }, [messages.length, isSending]);

  const remainingSeconds = Math.max(0, durationMinutes * 60 - elapsedSeconds);
  const formattedRemaining = `${Math.floor(remainingSeconds / 60)
    .toString()
    .padStart(2, "0")}:${(remainingSeconds % 60).toString().padStart(2, "0")}`;
  const isTimeLow = remainingSeconds <= 300;

  // Equity monitor calculation (% of words/turns between Avatar A and Avatar B)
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

  const handleToggleCaucus = (target: "avatarA" | "avatarB") => {
    stopSpeaking();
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

  const handleToggleMic = () => {
    if (!sttSupported) return;
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const recognition = createSpeechRecognition();
    if (!recognition) return;

    const baseText = input.trim() ? `${input.trim()} ` : "";
    recognition.onresult = (event) => {
      let transcript = "";
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      setInput(baseText + transcript);
    };
    recognition.onerror = () => {
      setIsListening(false);
    };
    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    setIsListening(true);
    recognition.start();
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

  const handleSend = async (customText?: string) => {
    const text = (customText ?? input).trim();
    if (!text || isSending || isEvaluating) return;

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    }
    stopSpeaking();
    setSpeakingRole(null);
    setRoomError(null);
    setIsSending(true);
    if (!customText) setInput("");

    const effectiveRecipient: Recipient = caucusTarget ?? recipient;

    const mediatorMessage: ChatMessage = {
      id: `msg-med-${Date.now()}`,
      sender: "mediator",
      content: text,
      timestamp: new Date().toISOString(),
      recipient: effectiveRecipient,
      isCaucus: caucusTarget !== null,
      caucusTarget,
    };

    try {
      const res = await fetch("/api/chat-room", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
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
          mediatorInput: text,
          recipient: effectiveRecipient,
          caucusTarget,
          difficulty,
          tutorMode,
          currentStage,
          avatarAState,
          avatarBState,
          lastSpeaker: lastAvatarSpeaker,
          rotafolio,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setRoomError(
          data.error || "No se pudo obtener respuesta de las partes."
        );
        if (!customText) setInput(text);
        return;
      }

      const reply = data as ChatRoomResponse;
      const avatarMessage: ChatMessage = {
        id: `msg-av-${Date.now() + 1}`,
        sender: reply.speaker,
        content: reply.message,
        timestamp: new Date().toISOString(),
        recipient: "both",
        isCaucus: caucusTarget !== null,
        caucusTarget,
        detectedTechnique: reply.detectedTechnique,
        tutorHint: reply.tutorHint,
      };

      onNewTurn({
        mediatorMessage,
        avatarMessage,
        avatarAState: reply.avatarAState,
        avatarBState: reply.avatarBState,
        suggestedStage: reply.suggestedStage,
      });

      if (!isMuted) {
        handlePlayMessageAudio(reply.speaker, reply.message);
      }
    } catch {
      setRoomError(
        "Error de red al comunicarse con la Sala de Mediación. Intenta de nuevo."
      );
      if (!customText) setInput(text);
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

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

          {/* Right Controls: Timer, Tutor Toggle, Mute, Evaluate */}
          <div className="flex flex-wrap items-center gap-2">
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
              <span className="hidden sm:inline">Modo Tutor:</span>{" "}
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
              title={isMuted ? "Activar voz de avatares" : "Silenciar voz de avatares"}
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

            {/* Evaluate CTA */}
            <button
              type="button"
              onClick={() => {
                stopSpeaking();
                onFinishAndEvaluate();
              }}
              disabled={isEvaluating || messages.filter((m) => m.sender === "mediator").length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isEvaluating ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Evaluando (20 Criterios)...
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

        {/* 6-Stage Progress Bar */}
        <div className="mt-2.5 flex items-center gap-1 overflow-x-auto pb-0.5">
          {MEDIATION_STAGES.map((stage) => {
            const isCurrent = stage.id === currentStage;
            const isCompleted = stage.id < currentStage;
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
                {isCompleted && <CheckCircle2 className="h-3 w-3" />}
                <span>{stage.label}</span>
              </button>
            );
          })}
        </div>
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
          className={`min-h-0 flex-col gap-3 overflow-hidden lg:flex lg:w-[65%] ${
            mobileView === "sala" ? "flex flex-1" : "hidden"
          }`}
        >
          {/* Avatars Row + Equity Monitor */}
          <div className="shrink-0 space-y-2.5">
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
                disabled={isSending || isEvaluating}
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
                disabled={isSending || isEvaluating}
              />
            </div>

            {/* Equity Monitor Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-[11px] shadow-2xs">
              <div className="flex items-center gap-1.5 font-semibold text-slate-700">
                <Scale className="h-3.5 w-3.5 text-emerald-700" />
                Monitor de Equidad:
              </div>
              <div className="flex min-w-[180px] flex-1 items-center gap-2">
                <span className="font-bold text-slate-800">
                  {mediationCase.avatarA.nombre.split(" ")[0]} {equityStats.pctA}%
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
                  {equityStats.pctB}% {mediationCase.avatarB.nombre.split(" ")[0]}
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
                  . Lo conversado aquí es confidencial y la otra parte no lo escucha.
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
                  <strong>Aviso:</strong> <code>GEMINI_API_KEY</code> no está configurada en el servidor. Configúrala en <code>.env.local</code> para recibir respuestas en vivo.
                </div>
              )}

              {messages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center py-8 text-center">
                  <div className="rounded-full bg-emerald-50 p-3 text-emerald-700">
                    <Users className="h-6 w-6" />
                  </div>
                  <h2 className="mt-3 text-sm font-bold text-slate-900">
                    Ambas partes están sentadas en la Sala de Mediación
                  </h2>
                  <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-500">
                    Inicia con la recepción cordial y tu Discurso de Apertura en Mediación (DAM): explica tu rol neutral, voluntariedad, confidencialidad, reglas de respeto, posibilidad de caucus y efectos de cosa juzgada (Art. 98 LGMASC).
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setInput(
                        `Buenas tardes ${mediationCase.avatarA.nombre.split(" ")[0]} y ${mediationCase.avatarB.nombre.split(" ")[0]}, les doy la bienvenida a este espacio de mediación. Mi nombre es facilitador(a) certificado(a) y mi papel es imparcial y neutral: yo no voy a juzgar ni a decidir por ustedes, sino a acompañarles para que dialoguen y construyan sus propios acuerdos...`
                      )
                    }
                    className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Insertar borrador de Bienvenida y DAM
                  </button>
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
                            className={`text-[10px] font-bold uppercase tracking-wide ${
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

              {isSending && (
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-600" />
                  <span>
                    {caucusTarget
                      ? `${
                          caucusTarget === "avatarA"
                            ? mediationCase.avatarA.nombre
                            : mediationCase.avatarB.nombre
                        } está respondiendo en privado...`
                      : "Las partes están escuchando y preparando su respuesta..."}
                  </span>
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

            {/* Error Banner */}
            {roomError && (
              <div className="flex shrink-0 items-center gap-2 border-t border-red-200 bg-red-50 px-4 py-2 text-xs text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{roomError}</span>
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

                {isListening && (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-red-600">
                    <span className="h-2 w-2 animate-ping rounded-full bg-red-600" />
                    Escuchando micrófono (es-MX)...
                  </span>
                )}
              </div>

              <div className="flex items-end gap-2">
                {sttSupported && (
                  <button
                    type="button"
                    onClick={handleToggleMic}
                    disabled={isSending || isEvaluating}
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition ${
                      isListening
                        ? "border-red-500 bg-red-600 text-white shadow-sm"
                        : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                    } disabled:opacity-50`}
                    title={
                      isListening
                        ? "Detener dictado de voz"
                        : "Hablar por micrófono (es-MX)"
                    }
                  >
                    {isListening ? (
                      <MicOff className="h-4 w-4" />
                    ) : (
                      <Mic className="h-4 w-4" />
                    )}
                  </button>
                )}

                <textarea
                  rows={2}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  disabled={isSending || isEvaluating}
                  placeholder="Escribe o dicta tu intervención como Persona Facilitadora... (Enter para enviar, Shift+Enter para salto de línea)"
                  className="max-h-28 min-h-[42px] flex-1 resize-none rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none disabled:bg-slate-100"
                />

                <button
                  type="button"
                  onClick={() => handleSend()}
                  disabled={!input.trim() || isSending || isEvaluating}
                  className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSending ? (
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
            onUpdateRotafolio={onUpdateRotafolio}
            onUpdateConvenio={onUpdateConvenio}
            onInsertPromptSuggestion={(example) => {
              setInput((prev) => (prev.trim() ? `${prev.trim()} ${example}` : example));
              setMobileView("sala");
            }}
          />
        </aside>
      </div>
    </div>
  );
}
