"use client";

import React, { useCallback, useEffect, useState } from "react";
import EvaluationReport from "@/components/EvaluationReport";
import Lobby from "@/components/Lobby";
import MediationRoom from "@/components/MediationRoom";
import { PRELOADED_CASES } from "@/lib/cases";
import {
  createEmptyConvenio,
  createEmptyRotafolio,
  deleteCustomCase,
  loadActiveSession,
  loadCustomCases,
  loadSessions,
  saveActiveSession,
  saveCustomCase,
  saveSessionRecord,
} from "@/lib/storage";
import type {
  AvatarState,
  CaucusTarget,
  ChatMessage,
  ConvenioState,
  Difficulty,
  EvaluationReportData,
  MediationCase,
  MediationSessionRecord,
  RotafolioState,
  RubricNumericScore,
} from "@/types/mediation";

type AppView = "lobby" | "room" | "report";

export default function HomePage() {
  const [view, setView] = useState<AppView>("lobby");
  const [hasApiKey, setHasApiKey] = useState<boolean | null>(null);

  const [customCases, setCustomCases] = useState<MediationCase[]>([]);
  const [pastSessions, setPastSessions] = useState<MediationSessionRecord[]>([]);
  const [currentSession, setCurrentSession] =
    useState<MediationSessionRecord | null>(null);

  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evalError, setEvalError] = useState<string | null>(null);

  // Hydrate localStorage & check server API key availability
  useEffect(() => {
    setCustomCases(loadCustomCases());
    setPastSessions(loadSessions());
    const savedActive = loadActiveSession();
    if (savedActive) {
      setCurrentSession(savedActive);
    }

    fetch("/api/health")
      .then((r) => r.json())
      .then((data) => setHasApiKey(Boolean(data?.hasApiKey)))
      .catch(() => setHasApiKey(null));
  }, []);

  // Persist active session whenever it changes
  const persistSession = useCallback(
    (
      updater: (
        prev: MediationSessionRecord
      ) => MediationSessionRecord,
      alsoSaveToHistory = false
    ) => {
      setCurrentSession((prev) => {
        if (!prev) return prev;
        const next: MediationSessionRecord = {
          ...updater(prev),
          updatedAt: new Date().toISOString(),
        };
        saveActiveSession(next);
        if (alsoSaveToHistory) {
          setPastSessions(saveSessionRecord(next));
        }
        return next;
      });
    },
    []
  );

  const handleStartSimulation = (params: {
    mediationCase: MediationCase;
    difficulty: Difficulty;
    durationMinutes: 20 | 40 | 60;
    tutorMode: boolean;
  }) => {
    const now = new Date().toISOString();
    const newSession: MediationSessionRecord = {
      id: `session-${Date.now()}`,
      createdAt: now,
      updatedAt: now,
      mediationCase: params.mediationCase,
      difficulty: params.difficulty,
      durationMinutes: params.durationMinutes,
      elapsedSeconds: 0,
      currentStage: 1,
      tutorMode: params.tutorMode,
      avatarAState: {
        emocion: params.mediationCase.avatarA.emocionInicial,
        estres: params.mediationCase.avatarA.estresInicial,
      },
      avatarBState: {
        emocion: params.mediationCase.avatarB.emocionInicial,
        estres: params.mediationCase.avatarB.estresInicial,
      },
      messages: [],
      rotafolio: createEmptyRotafolio(),
      convenio: createEmptyConvenio(),
      evaluation: null,
    };

    setCurrentSession(newSession);
    saveActiveSession(newSession);
    setEvalError(null);
    setView("room");
  };

  const handleTickSecond = useCallback(() => {
    persistSession((prev) => ({
      ...prev,
      elapsedSeconds: prev.elapsedSeconds + 1,
    }));
  }, [persistSession]);

  const handleStageChange = useCallback(
    (stage: number) => {
      persistSession((prev) => ({ ...prev, currentStage: stage }));
    },
    [persistSession]
  );

  const handleToggleTutorMode = useCallback(() => {
    persistSession((prev) => ({ ...prev, tutorMode: !prev.tutorMode }));
  }, [persistSession]);

  const handleNewTurn = useCallback(
    (params: {
      mediatorMessage: ChatMessage;
      avatarMessage: ChatMessage;
      avatarAState: AvatarState;
      avatarBState: AvatarState;
      suggestedStage: number;
    }) => {
      persistSession((prev) => ({
        ...prev,
        messages: [...prev.messages, params.mediatorMessage, params.avatarMessage],
        avatarAState: params.avatarAState,
        avatarBState: params.avatarBState,
        currentStage: Math.max(prev.currentStage, params.suggestedStage),
      }));
    },
    [persistSession]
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
      persistSession((prev) => ({
        ...prev,
        messages: [...prev.messages, sysMsg],
      }));
    },
    [persistSession]
  );

  const handleUpdateRotafolio = useCallback(
    (rotafolio: RotafolioState) => {
      persistSession((prev) => ({ ...prev, rotafolio }));
    },
    [persistSession]
  );

  const handleUpdateConvenio = useCallback(
    (convenio: ConvenioState) => {
      persistSession((prev) => ({ ...prev, convenio }));
    },
    [persistSession]
  );

  const handleFinishAndEvaluate = async () => {
    if (!currentSession || isEvaluating) return;
    setIsEvaluating(true);
    setEvalError(null);

    try {
      const res = await fetch("/api/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mediationCase: {
            titulo: currentSession.mediationCase.titulo,
            materia: currentSession.mediationCase.materia,
            involucraNNA: currentSession.mediationCase.involucraNNA,
            resumenPublico: currentSession.mediationCase.resumenPublico,
            avatarA: currentSession.mediationCase.avatarA,
            avatarB: currentSession.mediationCase.avatarB,
          },
          messages: currentSession.messages,
          rotafolio: currentSession.rotafolio,
          convenio: currentSession.convenio,
          difficulty: currentSession.difficulty,
          durationMinutes: currentSession.durationMinutes,
          elapsedSeconds: currentSession.elapsedSeconds,
          currentStage: currentSession.currentStage,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setEvalError(
          data.error || "No fue posible completar la evaluación de los 20 criterios."
        );
        return;
      }

      const evaluation = data.evaluation as EvaluationReportData;
      persistSession((prev) => ({ ...prev, evaluation }), true);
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
      persistSession(
        (prev) => {
          if (!prev.evaluation) return prev;
          return {
            ...prev,
            evaluation: {
              ...prev.evaluation,
              criterios: prev.evaluation.criterios.map((c) =>
                c.id === 5 ? { ...c, score: newScore } : c
              ),
            },
          };
        },
        true
      );
    },
    [persistSession]
  );

  if (view === "report" && currentSession?.evaluation) {
    return (
      <EvaluationReport
        mediationCase={currentSession.mediationCase}
        difficulty={currentSession.difficulty}
        elapsedSeconds={currentSession.elapsedSeconds}
        evaluation={currentSession.evaluation}
        onUpdateSelfAssessment={handleUpdateSelfAssessment}
        onReturnToRoom={() => setView("room")}
        onNewSimulation={() => setView("lobby")}
      />
    );
  }

  if (view === "room" && currentSession) {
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
          mediationCase={currentSession.mediationCase}
          difficulty={currentSession.difficulty}
          durationMinutes={currentSession.durationMinutes}
          elapsedSeconds={currentSession.elapsedSeconds}
          currentStage={currentSession.currentStage}
          tutorMode={currentSession.tutorMode}
          avatarAState={currentSession.avatarAState}
          avatarBState={currentSession.avatarBState}
          messages={currentSession.messages}
          rotafolio={currentSession.rotafolio}
          convenio={currentSession.convenio}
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
      activeSession={currentSession}
      hasApiKey={hasApiKey}
      onStartSimulation={handleStartSimulation}
      onResumeActiveSession={() => setView("room")}
      onOpenPastEvaluation={(session) => {
        setCurrentSession(session);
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
