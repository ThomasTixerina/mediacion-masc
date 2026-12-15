"use client";

import React, { useCallback, useEffect, useState } from "react";
import EvaluationReport from "@/components/EvaluationReport";
import HistoryView from "@/components/HistoryView";
import Lobby from "@/components/Lobby";
import MediationRoom from "@/components/MediationRoom";
import { PRELOADED_CASES } from "@/lib/cases";
import { normalizeDamChecklist } from "@/lib/damStructure";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  clearAllSessionRecords,
  createEmptyConvenio,
  createEmptyRotafolio,
  deleteCustomCase,
  deleteSessionRecord,
  loadActiveSession,
  loadCustomCases,
  loadSessions,
  saveActiveSession,
  saveCustomCase,
  saveSessionRecord,
} from "@/lib/storage";
import {
  COMPLETED_DAM_BEFORE_TURN_CHECKLIST,
  DEFAULT_DAM_CHECKLIST,
  DEFAULT_NARRATION_CHECKLIST,
  type AvatarState,
  type CaucusTarget,
  type ChatMessage,
  type ConvenioState,
  type DamChecklist,
  type Difficulty,
  type EvaluationReportData,
  type MediationCase,
  type MediationSessionRecord,
  type NarrationChecklist,
  type RotafolioState,
  type RubricNumericScore,
} from "@/types/mediation";

type AppView = "lobby" | "room" | "report" | "history";

function buildFreshSession(params: {
  mediationCase: MediationCase;
  difficulty: Difficulty;
  durationMinutes: 20 | 40 | 60;
  tutorMode: boolean;
  initialStage?: 1 | 2;
}): MediationSessionRecord {
  const now = new Date().toISOString();
  const startStage = params.initialStage ?? 1;
  const initialMessages: ChatMessage[] =
    startStage === 2
      ? [
          {
            id: `msg-sys-init-${Date.now()}`,
            sender: "system",
            content:
              "Práctica enfocada en Etapa 2: Narración (Pasos 0 a 6). El Discurso de Apertura previo se da por cubierto; ambas partes están listas para confirmar confidencialidad/arranque y acordar quién inicia.",
            timestamp: now,
            recipient: "both",
            isCaucus: false,
            caucusTarget: null,
          },
        ]
      : [];

  return {
    id: `session-${Date.now()}`,
    createdAt: now,
    updatedAt: now,
    mediationCase: params.mediationCase,
    difficulty: params.difficulty,
    durationMinutes: params.durationMinutes,
    elapsedSeconds: 0,
    currentStage: startStage,
    tutorMode: params.tutorMode,
    solicitante: Math.random() < 0.5 ? "avatarA" : "avatarB",
    damChecklist:
      startStage === 2
        ? { ...COMPLETED_DAM_BEFORE_TURN_CHECKLIST }
        : { ...DEFAULT_DAM_CHECKLIST },
    narrationChecklist: { ...DEFAULT_NARRATION_CHECKLIST },
    avatarAState: {
      emocion: params.mediationCase.avatarA.emocionInicial,
      estres: params.mediationCase.avatarA.estresInicial,
    },
    avatarBState: {
      emocion: params.mediationCase.avatarB.emocionInicial,
      estres: params.mediationCase.avatarB.estresInicial,
    },
    messages: initialMessages,
    rotafolio: createEmptyRotafolio(),
    convenio: createEmptyConvenio(),
    evaluation: null,
  };
}

export default function HomePage() {
  const [view, setView] = useState<AppView>("lobby");
  const [hasApiKey, setHasApiKey] = useState<boolean | null>(null);
  const [hasSupabaseConfig, setHasSupabaseConfig] = useState<boolean | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  const [customCases, setCustomCases] = useState<MediationCase[]>([]);
  const [pastSessions, setPastSessions] = useState<MediationSessionRecord[]>([]);

  // Live unfinished session in progress (cleared automatically once evaluated!)
  const [activeSession, setActiveSession] =
    useState<MediationSessionRecord | null>(null);

  // Archived evaluated session currently opened in EvaluationReport
  const [reportSession, setReportSession] =
    useState<MediationSessionRecord | null>(null);

  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evalError, setEvalError] = useState<string | null>(null);

  // Hydrate localStorage & check server API key availability
  useEffect(() => {
    setCustomCases(loadCustomCases());
    setPastSessions(loadSessions());
    const savedActive = loadActiveSession();
    // Only restore unfinished sessions as active; evaluated sessions live exclusively in History
    if (savedActive && !savedActive.evaluation) {
      setActiveSession({
        ...savedActive,
        damChecklist: normalizeDamChecklist(savedActive.damChecklist),
      });
    } else if (savedActive?.evaluation) {
      saveActiveSession(null);
    }

    fetch("/api/health")
      .then((r) => r.json())
      .then((data) => {
        setHasApiKey(Boolean(data?.hasApiKey));
        setHasSupabaseConfig(
          typeof data?.hasSupabaseConfig === "boolean"
            ? data.hasSupabaseConfig
            : isSupabaseConfigured()
        );
      })
      .catch(() => {
        setHasApiKey(null);
        setHasSupabaseConfig(isSupabaseConfigured());
      });

    if (!isSupabaseConfigured()) return;

    const supabase = createClient();
    supabase.auth
      .getUser()
      .then(({ data }) => {
        setUserEmail(data.user?.email ?? null);
      })
      .catch(() => setUserEmail(null));

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserEmail(session?.user?.email ?? null);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const handleSignOut = useCallback(async () => {
    if (!isSupabaseConfigured()) return;
    const supabase = createClient();
    await supabase.auth.signOut();
    setUserEmail(null);
    window.location.href = "/login";
  }, []);

  const persistActiveSession = useCallback(
    (updater: (prev: MediationSessionRecord) => MediationSessionRecord) => {
      setActiveSession((prev) => {
        if (!prev) return prev;
        const next: MediationSessionRecord = {
          ...updater(prev),
          updatedAt: new Date().toISOString(),
        };
        saveActiveSession(next);
        return next;
      });
    },
    []
  );

  const handleStartSimulation = useCallback(
    (params: {
      mediationCase: MediationCase;
      difficulty: Difficulty;
      durationMinutes: 20 | 40 | 60;
      tutorMode: boolean;
      initialStage?: 1 | 2;
    }) => {
      const fresh = buildFreshSession(params);
      setActiveSession(fresh);
      saveActiveSession(fresh);
      setEvalError(null);
      setView("room");
    },
    []
  );

  const handleResetCurrentSession = useCallback(() => {
    if (!activeSession) return;
    handleStartSimulation({
      mediationCase: activeSession.mediationCase,
      difficulty: activeSession.difficulty,
      durationMinutes: activeSession.durationMinutes,
      tutorMode: activeSession.tutorMode,
    });
  }, [activeSession, handleStartSimulation]);

  const handleDiscardActiveSession = useCallback(() => {
    setActiveSession(null);
    saveActiveSession(null);
  }, []);

  const handleTickSecond = useCallback(() => {
    persistActiveSession((prev) => ({
      ...prev,
      elapsedSeconds: prev.elapsedSeconds + 1,
    }));
  }, [persistActiveSession]);

  const handleStageChange = useCallback(
    (stage: number) => {
      persistActiveSession((prev) => ({ ...prev, currentStage: stage }));
    },
    [persistActiveSession]
  );

  const handleToggleTutorMode = useCallback(() => {
    persistActiveSession((prev) => ({ ...prev, tutorMode: !prev.tutorMode }));
  }, [persistActiveSession]);

  const handleNewTurn = useCallback(
    (params: {
      mediatorMessage: ChatMessage;
      avatarMessages: ChatMessage[];
      avatarAState: AvatarState;
      avatarBState: AvatarState;
      suggestedStage: number;
      damChecklist?: DamChecklist;
      narrationChecklist?: NarrationChecklist;
    }) => {
      persistActiveSession((prev) => ({
        ...prev,
        messages: [
          ...prev.messages,
          params.mediatorMessage,
          ...params.avatarMessages,
        ],
        avatarAState: params.avatarAState,
        avatarBState: params.avatarBState,
        damChecklist:
          params.damChecklist ?? prev.damChecklist ?? DEFAULT_DAM_CHECKLIST,
        narrationChecklist:
          params.narrationChecklist ??
          prev.narrationChecklist ??
          DEFAULT_NARRATION_CHECKLIST,
        currentStage: Math.max(prev.currentStage, params.suggestedStage),
      }));
    },
    [persistActiveSession]
  );

  const handleAppendSystemMessage = useCallback(
    (content: string, caucusTarget: CaucusTarget) => {
      const sysMsg: ChatMessage = {
        id: `msg-sys-${Date.now()}`,
        sender: "system",
        content,
        timestamp: new Date().toISOString(),
        recipient: "both",
        isCaucus: caucusTarget !== null,
        caucusTarget,
      };
      persistActiveSession((prev) => ({
        ...prev,
        messages: [...prev.messages, sysMsg],
      }));
    },
    [persistActiveSession]
  );

  const handleUpdateRotafolio = useCallback(
    (rotafolio: RotafolioState) => {
      persistActiveSession((prev) => ({ ...prev, rotafolio }));
    },
    [persistActiveSession]
  );

  const handleUpdateConvenio = useCallback(
    (convenio: ConvenioState) => {
      persistActiveSession((prev) => ({ ...prev, convenio }));
    },
    [persistActiveSession]
  );

  const handleFinishAndEvaluate = async () => {
    if (!activeSession || isEvaluating) return;
    setIsEvaluating(true);
    setEvalError(null);

    try {
      const res = await fetch("/api/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mediationCase: {
            titulo: activeSession.mediationCase.titulo,
            materia: activeSession.mediationCase.materia,
            involucraNNA: activeSession.mediationCase.involucraNNA,
            resumenPublico: activeSession.mediationCase.resumenPublico,
            avatarA: activeSession.mediationCase.avatarA,
            avatarB: activeSession.mediationCase.avatarB,
          },
          messages: activeSession.messages,
          rotafolio: activeSession.rotafolio,
          convenio: activeSession.convenio,
          difficulty: activeSession.difficulty,
          durationMinutes: activeSession.durationMinutes,
          elapsedSeconds: activeSession.elapsedSeconds,
          currentStage: activeSession.currentStage,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setEvalError(
          data.error ||
            "No fue posible completar la evaluación de los 20 criterios."
        );
        return;
      }

      const evaluation = data.evaluation as EvaluationReportData;
      const archivedSession: MediationSessionRecord = {
        ...activeSession,
        evaluation,
        updatedAt: new Date().toISOString(),
      };

      // 1. Archive evaluated session into History
      setPastSessions(saveSessionRecord(archivedSession));
      // 2. Clean & reset active room state so next practice starts 100% from scratch
      setActiveSession(null);
      saveActiveSession(null);
      // 3. Open archived report
      setReportSession(archivedSession);
      setView("report");
    } catch {
      setEvalError(
        "Error de red al solicitar la evaluación. Verifica tu conexión y la configuración del servidor."
      );
    } finally {
      setIsEvaluating(false);
    }
  };

  const handleUpdateSelfAssessment = useCallback(
    (newScore: RubricNumericScore) => {
      setReportSession((prev) => {
        if (!prev || !prev.evaluation) return prev;
        const updated: MediationSessionRecord = {
          ...prev,
          updatedAt: new Date().toISOString(),
          evaluation: {
            ...prev.evaluation,
            criterios: prev.evaluation.criterios.map((c) =>
              c.id === 5 ? { ...c, score: newScore } : c
            ),
          },
        };
        setPastSessions(saveSessionRecord(updated));
        return updated;
      });
    },
    []
  );

  if (view === "history") {
    return (
      <HistoryView
        sessions={pastSessions}
        onBackToLobby={() => setView("lobby")}
        onOpenReport={(session) => {
          setReportSession(session);
          setView("report");
        }}
        onRepeatCaseFromScratch={(session) => {
          handleStartSimulation({
            mediationCase: session.mediationCase,
            difficulty: session.difficulty,
            durationMinutes: session.durationMinutes,
            tutorMode: session.tutorMode,
          });
        }}
        onDeleteSession={(sessionId) => {
          setPastSessions(deleteSessionRecord(sessionId));
          setReportSession((prev) => (prev?.id === sessionId ? null : prev));
        }}
        onClearAllHistory={() => {
          setPastSessions(clearAllSessionRecords());
          setReportSession(null);
        }}
      />
    );
  }

  if (view === "report" && reportSession?.evaluation) {
    return (
      <EvaluationReport
        mediationCase={reportSession.mediationCase}
        difficulty={reportSession.difficulty}
        elapsedSeconds={reportSession.elapsedSeconds}
        evaluation={reportSession.evaluation}
        messages={reportSession.messages}
        rotafolio={reportSession.rotafolio}
        convenio={reportSession.convenio}
        onUpdateSelfAssessment={handleUpdateSelfAssessment}
        onOpenHistory={() => setView("history")}
        onRepeatCaseFromScratch={() => {
          handleStartSimulation({
            mediationCase: reportSession.mediationCase,
            difficulty: reportSession.difficulty,
            durationMinutes: reportSession.durationMinutes,
            tutorMode: reportSession.tutorMode,
          });
        }}
        onNewSimulation={() => setView("lobby")}
      />
    );
  }

  if (view === "room" && activeSession) {
    return (
      <div className="relative">
        {evalError && (
          <div className="fixed right-4 bottom-4 z-50 max-w-md rounded-xl border border-red-300 bg-red-50 p-3.5 text-xs text-red-800 shadow-lg">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-bold">Error al emitir evaluación</p>
                <p className="mt-0.5">{evalError}</p>
              </div>
              <button
                type="button"
                onClick={() => setEvalError(null)}
                className="font-bold text-red-700 hover:underline"
              >
                Cerrar
              </button>
            </div>
          </div>
        )}
        <MediationRoom
          mediationCase={activeSession.mediationCase}
          difficulty={activeSession.difficulty}
          durationMinutes={activeSession.durationMinutes}
          elapsedSeconds={activeSession.elapsedSeconds}
          currentStage={activeSession.currentStage}
          tutorMode={activeSession.tutorMode}
          solicitante={activeSession.solicitante}
          damChecklist={normalizeDamChecklist(activeSession.damChecklist)}
          narrationChecklist={
            activeSession.narrationChecklist ?? DEFAULT_NARRATION_CHECKLIST
          }
          avatarAState={activeSession.avatarAState}
          avatarBState={activeSession.avatarBState}
          messages={activeSession.messages}
          rotafolio={activeSession.rotafolio}
          convenio={activeSession.convenio}
          hasApiKey={hasApiKey}
          isEvaluating={isEvaluating}
          onTickSecond={handleTickSecond}
          onStageChange={handleStageChange}
          onToggleTutorMode={handleToggleTutorMode}
          onNewTurn={handleNewTurn}
          onAppendSystemMessage={handleAppendSystemMessage}
          onUpdateRotafolio={handleUpdateRotafolio}
          onUpdateConvenio={handleUpdateConvenio}
          onFinishAndEvaluate={handleFinishAndEvaluate}
          onResetCurrentSession={handleResetCurrentSession}
          onExitToLobby={() => setView("lobby")}
        />
      </div>
    );
  }

  return (
    <Lobby
      preloadedCases={PRELOADED_CASES}
      customCases={customCases}
      pastSessions={pastSessions}
      activeSession={activeSession}
      hasApiKey={hasApiKey}
      hasSupabaseConfig={hasSupabaseConfig}
      userEmail={userEmail}
      onSignOut={handleSignOut}
      onStartSimulation={handleStartSimulation}
      onResumeActiveSession={() => setView("room")}
      onDiscardActiveSession={handleDiscardActiveSession}
      onOpenHistory={() => setView("history")}
      onOpenPastEvaluation={(session) => {
        setReportSession(session);
        setView("report");
      }}
      onCustomCaseCreated={(created) => {
        setCustomCases(saveCustomCase(created));
      }}
      onDeleteCustomCase={(caseId) => {
        setCustomCases(deleteCustomCase(caseId));
      }}
    />
  );
}
