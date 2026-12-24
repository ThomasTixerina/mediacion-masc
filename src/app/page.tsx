"use client";

import React, { useCallback, useEffect, useState } from "react";
import EvaluationReport from "@/components/EvaluationReport";
import HistoryView from "@/components/HistoryView";
import Lobby from "@/components/Lobby";
import MediationRoom from "@/components/MediationRoom";
import { PRELOADED_CASES, buildSyntheticPrefillForStage } from "@/lib/cases";
import {
  createCompletedChecklistsBeforeStage,
  normalizeStageChecklists,
  syncLegacyNarrationChecklist,
} from "@/lib/stageStructure";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  clearAllSessionRecords,
  deleteCustomCase,
  deleteSessionRecord,
  loadActiveSession,
  loadCustomCases,
  loadSessions,
  normalizeSessionRecord,
  saveActiveSession,
  saveCustomCase,
  saveSessionRecord,
} from "@/lib/storage";
import {
  DEFAULT_CAUCUS_MEMORY,
  DEFAULT_STAGE_ALERTS,
  type CaucusMemory,
  type CaucusTarget,
  type ChatMessage,
  type ConvenioState,
  type EvaluationReportData,
  type InitialStage,
  type InstitutionMode,
  type MediationCase,
  type MediationSessionRecord,
  type NewTurnPayload,
  type RotafolioState,
  type RubricNumericScore,
  type StartSimulationParams,
} from "@/types/mediation";

type AppView = "lobby" | "room" | "report" | "history";

function createEmptyCaucusMemory(): CaucusMemory {
  return {
    avatarA: {
      ...DEFAULT_CAUCUS_MEMORY.avatarA,
      resumenPrivado: [],
      autorizadoCompartir: [],
    },
    avatarB: {
      ...DEFAULT_CAUCUS_MEMORY.avatarB,
      resumenPrivado: [],
      autorizadoCompartir: [],
    },
  };
}

function buildFreshSession(params: StartSimulationParams): MediationSessionRecord {
  const now = new Date().toISOString();
  const startStage: InitialStage = params.initialStage ?? 1;
  const institutionMode: InstitutionMode = params.institutionMode ?? "publico";
  const noAgreementScenario = Boolean(params.noAgreementScenario);
  const stageChecklists = createCompletedChecklistsBeforeStage(startStage);
  const solicitante: "avatarA" | "avatarB" =
    Math.random() < 0.5 ? "avatarA" : "avatarB";
  const prefill = buildSyntheticPrefillForStage(
    params.mediationCase,
    startStage
  );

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
    solicitante,
    institutionMode,
    noAgreementScenario,
    initialStage: startStage,
    firstSpeaker: startStage >= 2 ? solicitante : null,
    stageChecklists,
    damChecklist: stageChecklists.stage1,
    narrationChecklist: syncLegacyNarrationChecklist(stageChecklists.stage2),
    stageAlerts: { ...DEFAULT_STAGE_ALERTS },
    caucusMemory: createEmptyCaucusMemory(),
    sessionRollingSummary: null,
    stageTimestamps: { [String(startStage)]: now },
    triggeredGauntletIds: [],
    avatarAState: {
      emocion: params.mediationCase.avatarA.emocionInicial,
      estres: params.mediationCase.avatarA.estresInicial,
    },
    avatarBState: {
      emocion: params.mediationCase.avatarB.emocionInicial,
      estres: params.mediationCase.avatarB.estresInicial,
    },
    messages: prefill.messages,
    rotafolio: prefill.rotafolio,
    convenio: prefill.convenio,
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
    setPastSessions(loadSessions().map((s) => normalizeSessionRecord(s)));
    const savedActive = loadActiveSession();
    // Only restore unfinished sessions as active; evaluated sessions live exclusively in History
    if (savedActive && !savedActive.evaluation) {
      setActiveSession(normalizeSessionRecord(savedActive));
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

  const broadcastSessionSync = useCallback(
    (session: MediationSessionRecord | null) => {
      try {
        if (typeof BroadcastChannel !== "undefined") {
          const channel = new BroadcastChannel("lgmasc_sim_sync");
          channel.postMessage({ type: "SESSION_UPDATE", session });
          channel.close();
        }
      } catch {
        // Ignore browsers without BroadcastChannel support
      }
    },
    []
  );

  const persistActiveSession = useCallback(
    (updater: (prev: MediationSessionRecord) => MediationSessionRecord) => {
      setActiveSession((prev) => {
        if (!prev) return prev;
        const next: MediationSessionRecord = {
          ...updater(prev),
          updatedAt: new Date().toISOString(),
        };
        saveActiveSession(next);
        broadcastSessionSync(next);
        return next;
      });
    },
    [broadcastSessionSync]
  );

  const handleStartSimulation = useCallback(
    (params: StartSimulationParams) => {
      const fresh = buildFreshSession(params);
      setActiveSession(fresh);
      saveActiveSession(fresh);
      broadcastSessionSync(fresh);
      setEvalError(null);
      setView("room");
    },
    [broadcastSessionSync]
  );

  const handleResetCurrentSession = useCallback(() => {
    if (!activeSession) return;
    handleStartSimulation({
      mediationCase: activeSession.mediationCase,
      difficulty: activeSession.difficulty,
      durationMinutes: activeSession.durationMinutes,
      tutorMode: activeSession.tutorMode,
      initialStage: activeSession.initialStage,
      institutionMode: activeSession.institutionMode,
      noAgreementScenario: activeSession.noAgreementScenario,
    });
  }, [activeSession, handleStartSimulation]);

  const handleDiscardActiveSession = useCallback(() => {
    setActiveSession(null);
    saveActiveSession(null);
    broadcastSessionSync(null);
  }, [broadcastSessionSync]);

  const handleTickSecond = useCallback(() => {
    persistActiveSession((prev) => ({
      ...prev,
      elapsedSeconds: prev.elapsedSeconds + 1,
    }));
  }, [persistActiveSession]);

  const handleStageChange = useCallback(
    (stage: number) => {
      persistActiveSession((prev) => ({
        ...prev,
        currentStage: stage,
        stageTimestamps: {
          ...(prev.stageTimestamps ?? {}),
          [String(stage)]:
            prev.stageTimestamps?.[String(stage)] ?? new Date().toISOString(),
        },
      }));
    },
    [persistActiveSession]
  );

  const handleToggleTutorMode = useCallback(() => {
    persistActiveSession((prev) => ({ ...prev, tutorMode: !prev.tutorMode }));
  }, [persistActiveSession]);

  const handleNewTurn = useCallback(
    (params: NewTurnPayload) => {
      persistActiveSession((prev) => {
        const nextStageChecklists = params.stageChecklists
          ? normalizeStageChecklists(params.stageChecklists)
          : normalizeStageChecklists(
              prev.stageChecklists,
              params.damChecklist ?? prev.damChecklist,
              params.narrationChecklist ?? prev.narrationChecklist
            );
        const nextDamChecklist = params.stageChecklists
          ? nextStageChecklists.stage1
          : (params.damChecklist ?? nextStageChecklists.stage1);
        const nextNarrationChecklist = params.stageChecklists
          ? syncLegacyNarrationChecklist(nextStageChecklists.stage2)
          : (params.narrationChecklist ??
            syncLegacyNarrationChecklist(nextStageChecklists.stage2));

        const nextStage =
          params.suggestedStage > prev.currentStage
            ? params.suggestedStage
            : prev.currentStage;
        const nextStageTimestamps =
          nextStage !== prev.currentStage
            ? {
                ...(prev.stageTimestamps ?? {}),
                [String(nextStage)]:
                  prev.stageTimestamps?.[String(nextStage)] ??
                  new Date().toISOString(),
              }
            : prev.stageTimestamps;

        return {
          ...prev,
          messages: [
            ...prev.messages,
            params.mediatorMessage,
            ...params.avatarMessages,
          ],
          avatarAState: params.avatarAState,
          avatarBState: params.avatarBState,
          stageChecklists: nextStageChecklists,
          damChecklist: nextDamChecklist,
          narrationChecklist: nextNarrationChecklist,
          stageAlerts: params.stageAlerts ??
            prev.stageAlerts ?? { ...DEFAULT_STAGE_ALERTS },
          caucusMemory:
            params.caucusMemory ??
            prev.caucusMemory ??
            createEmptyCaucusMemory(),
          firstSpeaker:
            params.firstSpeaker !== undefined
              ? params.firstSpeaker
              : (prev.firstSpeaker ?? null),
          sessionRollingSummary:
            params.sessionRollingSummary !== undefined
              ? params.sessionRollingSummary
              : (prev.sessionRollingSummary ?? null),
          triggeredGauntletIds:
            params.triggeredGauntletIds ?? prev.triggeredGauntletIds ?? [],
          currentStage: nextStage,
          stageTimestamps: nextStageTimestamps,
        };
      });
    },
    [persistActiveSession]
  );

  const handleAppendSystemMessage = useCallback(
    (content: string, caucusTarget: CaucusTarget) => {
      const sysMsg: ChatMessage = {
        id: `msg-sys-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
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
          solicitante: activeSession.solicitante,
          firstSpeaker: activeSession.firstSpeaker ?? null,
          initialStage: activeSession.initialStage ?? 1,
          institutionMode: activeSession.institutionMode ?? "publico",
          noAgreementScenario: Boolean(activeSession.noAgreementScenario),
          tutorMode: activeSession.tutorMode,
          stageChecklists: activeSession.stageChecklists,
          stageAlerts: activeSession.stageAlerts,
          caucusMemory: activeSession.caucusMemory,
          stageTimestamps: activeSession.stageTimestamps,
          avatarAState: activeSession.avatarAState,
          avatarBState: activeSession.avatarBState,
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
      broadcastSessionSync(null);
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
            initialStage: session.initialStage,
            institutionMode: session.institutionMode,
            noAgreementScenario: session.noAgreementScenario,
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
        institutionMode={reportSession.institutionMode}
        initialStage={reportSession.initialStage}
        noAgreementScenario={reportSession.noAgreementScenario}
        onUpdateSelfAssessment={handleUpdateSelfAssessment}
        onOpenHistory={() => setView("history")}
        onRepeatCaseFromScratch={() => {
          handleStartSimulation({
            mediationCase: reportSession.mediationCase,
            difficulty: reportSession.difficulty,
            durationMinutes: reportSession.durationMinutes,
            tutorMode: reportSession.tutorMode,
            initialStage: reportSession.initialStage,
            institutionMode: reportSession.institutionMode,
            noAgreementScenario: reportSession.noAgreementScenario,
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
          key={activeSession.id}
          sessionId={activeSession.id}
          mediationCase={activeSession.mediationCase}
          difficulty={activeSession.difficulty}
          durationMinutes={activeSession.durationMinutes}
          elapsedSeconds={activeSession.elapsedSeconds}
          currentStage={activeSession.currentStage}
          tutorMode={activeSession.tutorMode}
          solicitante={activeSession.solicitante}
          initialStage={activeSession.initialStage}
          institutionMode={activeSession.institutionMode}
          noAgreementScenario={activeSession.noAgreementScenario}
          firstSpeaker={activeSession.firstSpeaker}
          stageChecklists={activeSession.stageChecklists}
          stageAlerts={activeSession.stageAlerts}
          caucusMemory={activeSession.caucusMemory}
          sessionRollingSummary={activeSession.sessionRollingSummary}
          triggeredGauntletIds={activeSession.triggeredGauntletIds}
          damChecklist={
            activeSession.stageChecklists?.stage1 ??
            normalizeStageChecklists(
              undefined,
              activeSession.damChecklist,
              activeSession.narrationChecklist
            ).stage1
          }
          narrationChecklist={
            activeSession.stageChecklists
              ? syncLegacyNarrationChecklist(activeSession.stageChecklists.stage2)
              : syncLegacyNarrationChecklist(
                  normalizeStageChecklists(
                    undefined,
                    activeSession.damChecklist,
                    activeSession.narrationChecklist
                  ).stage2
                )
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
