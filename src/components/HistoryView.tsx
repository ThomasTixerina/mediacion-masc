"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowUpRight,
  Award,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Clock,
  Eye,
  FileSignature,
  FileText,
  Filter,
  Flame,
  Lock,
  MessageSquare,
  RotateCcw,
  Trash2,
  TrendingUp,
  X,
  XCircle,
} from "lucide-react";
import { getDamProgressPercent } from "@/components/DamThermometer";
import { normalizeDamChecklist } from "@/lib/damStructure";
import { calculateRubricScore, OFFICIAL_RUBRIC_CRITERIA } from "@/lib/rubric";
import {
  type Materia,
  type MediationSessionRecord,
} from "@/types/mediation";

interface HistoryViewProps {
  sessions: MediationSessionRecord[];
  onBackToLobby: () => void;
  onOpenReport: (session: MediationSessionRecord) => void;
  onRepeatCaseFromScratch: (session: MediationSessionRecord) => void;
  onDeleteSession: (sessionId: string) => void;
  onClearAllHistory: () => void;
}

type ResultFilter = "all" | "approved" | "improve";

export default function HistoryView({
  sessions,
  onBackToLobby,
  onOpenReport,
  onRepeatCaseFromScratch,
  onDeleteSession,
  onClearAllHistory,
}: HistoryViewProps) {
  const [materiaFilter, setMateriaFilter] = useState<Materia | "Todas">("Todas");
  const [resultFilter, setResultFilter] = useState<ResultFilter>("all");
  const [inspectSession, setInspectSession] =
    useState<MediationSessionRecord | null>(null);
  const [inspectTab, setInspectTab] = useState<
    "transcripcion" | "rotafolio" | "convenio"
  >("transcripcion");
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const evaluatedSessions = useMemo(
    () =>
      sessions
        .filter((s) => Boolean(s.evaluation))
        .sort(
          (a, b) =>
            new Date(b.evaluation?.evaluadoEn ?? b.updatedAt).getTime() -
            new Date(a.evaluation?.evaluadoEn ?? a.updatedAt).getTime()
        ),
    [sessions]
  );

  // Enrich each session with rubric calculation + delta vs previous attempt on the same case
  const enrichedSessions = useMemo(() => {
    // Compute chronological order per caseId to calculate exact attempt deltas
    const chronological = [...evaluatedSessions].reverse();
    const lastScoreByCase = new Map<string, number>();
    const attemptCountByCase = new Map<string, number>();
    const metaById = new Map<
      string,
      { delta: number | null; attemptNumber: number }
    >();

    for (const s of chronological) {
      if (!s.evaluation) continue;
      const calc = calculateRubricScore(s.evaluation.criterios);
      const key = s.mediationCase.id || s.mediationCase.titulo;
      const prev = lastScoreByCase.get(key);
      const attemptNumber = (attemptCountByCase.get(key) ?? 0) + 1;
      metaById.set(s.id, {
        delta: prev !== undefined ? Math.round((calc.finalScore - prev) * 100) / 100 : null,
        attemptNumber,
      });
      lastScoreByCase.set(key, calc.finalScore);
      attemptCountByCase.set(key, attemptNumber);
    }

    return evaluatedSessions.map((session) => {
      const calc = calculateRubricScore(session.evaluation!.criterios);
      const meta = metaById.get(session.id) ?? { delta: null, attemptNumber: 1 };
      const dam = getDamProgressPercent(
        normalizeDamChecklist(session.damChecklist)
      );
      return { session, calc, dam, ...meta };
    });
  }, [evaluatedSessions]);

  // Global stats + Top strong/weak criteria across history
  const stats = useMemo(() => {
    if (enrichedSessions.length === 0) {
      return {
        total: 0,
        avg: 0,
        best: 0,
        passRate: 0,
        strongest: [] as Array<{ id: number; nombre: string; avg: number }>,
        weakest: [] as Array<{ id: number; nombre: string; avg: number }>,
      };
    }

    const total = enrichedSessions.length;
    const sum = enrichedSessions.reduce((acc, item) => acc + item.calc.finalScore, 0);
    const avg = Math.round((sum / total) * 10) / 10;
    const best = Math.max(...enrichedSessions.map((i) => i.calc.finalScore));
    const approvedCount = enrichedSessions.filter((i) => i.calc.approved).length;
    const passRate = Math.round((approvedCount / total) * 100);

    // Per-criterion averages (excluding N/A and self-assessed criterion 5)
    const buckets = new Map<number, { sum: number; count: number }>();
    for (const item of enrichedSessions) {
      for (const c of item.session.evaluation?.criterios ?? []) {
        if (c.id === 5 || c.score === "N/A") continue;
        const prev = buckets.get(c.id) ?? { sum: 0, count: 0 };
        buckets.set(c.id, { sum: prev.sum + c.score, count: prev.count + 1 });
      }
    }

    const ranked = OFFICIAL_RUBRIC_CRITERIA.filter(
      (def) => !def.isSelfAssessed && buckets.has(def.id)
    ).map((def) => {
      const b = buckets.get(def.id)!;
      return {
        id: def.id,
        nombre: def.nombre,
        avg: Math.round((b.sum / b.count) * 10) / 10,
      };
    });

    const strongest = [...ranked]
      .sort((a, b) => b.avg - a.avg)
      .slice(0, 3);
    const weakest = [...ranked]
      .sort((a, b) => a.avg - b.avg)
      .slice(0, 3);

    return { total, avg, best, passRate, strongest, weakest };
  }, [enrichedSessions]);

  const availableMaterias = useMemo(() => {
    const set = new Set<Materia>();
    for (const item of enrichedSessions) {
      set.add(item.session.mediationCase.materia);
    }
    return Array.from(set);
  }, [enrichedSessions]);

  const filtered = useMemo(() => {
    return enrichedSessions.filter((item) => {
      if (
        materiaFilter !== "Todas" &&
        item.session.mediationCase.materia !== materiaFilter
      ) {
        return false;
      }
      if (resultFilter === "approved" && !item.calc.approved) return false;
      if (resultFilter === "improve" && item.calc.approved) return false;
      return true;
    });
  }, [enrichedSessions, materiaFilter, resultFilter]);

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      {/* Header */}
      <header className="border-b border-slate-800 bg-[#0F172A] text-white">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onBackToLobby}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700"
              >
                <ArrowLeft className="h-4 w-4" />
                Volver al Lobby
              </button>
              <div>
                <p className="text-[11px] font-semibold tracking-widest text-emerald-400 uppercase">
                  Seguimiento de Entrenamiento · LGMASC
                </p>
                <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">
                  Historial y Avances de Mediaciones
                </h1>
              </div>
            </div>

            {stats.total > 0 && (
              <div>
                {confirmClearAll ? (
                  <div className="flex items-center gap-2 rounded-lg border border-red-400/50 bg-red-950/60 px-3 py-1.5 text-xs">
                    <span className="text-red-200">¿Borrar todo el historial?</span>
                    <button
                      type="button"
                      onClick={() => {
                        onClearAllHistory();
                        setConfirmClearAll(false);
                      }}
                      className="rounded bg-red-600 px-2.5 py-1 font-bold text-white hover:bg-red-700"
                    >
                      Sí, borrar
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearAll(false)}
                      className="rounded bg-slate-700 px-2 py-1 text-slate-200 hover:bg-slate-600"
                    >
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs font-semibold text-slate-300 hover:border-red-500/50 hover:text-red-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Limpiar historial
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {stats.total === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <BarChart3 className="mx-auto h-10 w-10 text-slate-300" />
            <h2 className="mt-3 text-base font-bold text-slate-900">
              Aún no tienes mediaciones archivadas
            </h2>
            <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-500">
              Cada vez que pulses <strong>«Finalizar y Evaluar»</strong> en una
              sala, tu práctica completa (boleta de 20 criterios, transcripción,
              rotafolio y borrador de convenio) se archivará aquí y el caso se
              reiniciará desde cero para tu siguiente intento.
            </p>
            <button
              type="button"
              onClick={onBackToLobby}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-slate-800"
            >
              Ir al Lobby a iniciar una mediación
            </button>
          </div>
        ) : (
          <>
            {/* KPI Summary Cards */}
            <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
                <p className="text-[11px] font-semibold text-slate-500 uppercase">
                  Mediaciones Evaluadas
                </p>
                <p className="mt-1 text-2xl font-extrabold text-slate-900">
                  {stats.total}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Archivadas en este navegador
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
                <p className="text-[11px] font-semibold text-slate-500 uppercase">
                  Promedio General
                </p>
                <p
                  className={`mt-1 text-2xl font-extrabold ${
                    stats.avg >= 80 ? "text-emerald-700" : "text-amber-600"
                  }`}
                >
                  {stats.avg.toFixed(1)}
                  <span className="text-sm font-medium text-slate-400">
                    /100
                  </span>
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Mínimo aprobatorio: 80 pts
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
                <p className="text-[11px] font-semibold text-slate-500 uppercase">
                  Mejor Calificación
                </p>
                <p className="mt-1 text-2xl font-extrabold text-emerald-700">
                  {stats.best.toFixed(1)}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Récord personal alcanzado
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
                <p className="text-[11px] font-semibold text-slate-500 uppercase">
                  Tasa de Aprobación
                </p>
                <p className="mt-1 text-2xl font-extrabold text-slate-900">
                  {stats.passRate}%
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Sesiones con ≥ 80 puntos
                </p>
              </div>
            </section>

            {/* Strengths & Weaknesses Across All Attempts */}
            {stats.strongest.length > 0 && (
              <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-2xl border border-emerald-200/80 bg-white p-4 shadow-2xs">
                  <h2 className="flex items-center gap-2 text-xs font-bold tracking-wide text-emerald-800 uppercase">
                    <Award className="h-4 w-4 text-emerald-600" />
                    Criterios Más Fuertes (Promedio Histórico)
                  </h2>
                  <div className="mt-3 space-y-2">
                    {stats.strongest.map((c) => (
                      <div
                        key={c.id}
                        className="flex items-center justify-between gap-2 rounded-lg bg-emerald-50/60 px-3 py-2 text-xs"
                      >
                        <span className="font-medium text-slate-800">
                          #{c.id}. {c.nombre}
                        </span>
                        <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 font-bold text-emerald-800">
                          {c.avg}/5
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-amber-200/80 bg-white p-4 shadow-2xs">
                  <h2 className="flex items-center gap-2 text-xs font-bold tracking-wide text-amber-800 uppercase">
                    <TrendingUp className="h-4 w-4 text-amber-600" />
                    Criterios Prioritarios a Reforzar
                  </h2>
                  <div className="mt-3 space-y-2">
                    {stats.weakest.map((c) => (
                      <div
                        key={c.id}
                        className="flex items-center justify-between gap-2 rounded-lg bg-amber-50/60 px-3 py-2 text-xs"
                      >
                        <span className="font-medium text-slate-800">
                          #{c.id}. {c.nombre}
                        </span>
                        <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 font-bold text-amber-900">
                          {c.avg}/5
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            )}

            {/* Filters Bar */}
            <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-2xs">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1 font-bold text-slate-600">
                  <Filter className="h-3.5 w-3.5" />
                  Materia:
                </span>
                <button
                  type="button"
                  onClick={() => setMateriaFilter("Todas")}
                  className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                    materiaFilter === "Todas"
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  Todas
                </button>
                {availableMaterias.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMateriaFilter(m)}
                    className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                      materiaFilter === m
                        ? "bg-slate-900 text-white"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5 text-xs">
                {(
                  [
                    { key: "all", label: "Todos" },
                    { key: "approved", label: "Aprobados (≥80)" },
                    { key: "improve", label: "Por mejorar (<80)" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setResultFilter(opt.key)}
                    className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                      resultFilter === opt.key
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </section>

            {/* Archived Sessions List */}
            <section className="space-y-3">
              {filtered.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 bg-white p-8 text-center text-xs text-slate-400">
                  Ninguna mediación coincide con los filtros seleccionados.
                </div>
              ) : (
                filtered.map(({ session, calc, dam, delta, attemptNumber }) => {
                  const mins = Math.floor(session.elapsedSeconds / 60);
                  const secs = session.elapsedSeconds % 60;
                  const dateLabel = new Intl.DateTimeFormat("es-MX", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  }).format(
                    new Date(session.evaluation?.evaluadoEn ?? session.updatedAt)
                  );

                  return (
                    <article
                      key={session.id}
                      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs transition hover:border-slate-300"
                    >
                      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded bg-slate-900 px-2 py-0.5 text-[10px] font-bold text-white uppercase">
                              {session.mediationCase.materia}
                            </span>
                            <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                              Intento #{attemptNumber}
                            </span>
                            <span
                              className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                                session.difficulty === "gauntlet"
                                  ? "bg-amber-100 text-amber-900"
                                  : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {session.difficulty === "gauntlet"
                                ? "Gauntlet"
                                : "Estándar"}
                            </span>
                            <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                              <Clock className="h-3 w-3" />
                              {dateLabel} · {mins}m{" "}
                              {secs.toString().padStart(2, "0")}s
                            </span>
                          </div>

                          <h3 className="text-sm font-bold text-slate-900">
                            {session.mediationCase.titulo}
                          </h3>

                          <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
                            <span>
                              Etapa alcanzada:{" "}
                              <strong>{session.currentStage}/6</strong>
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Flame className="h-3 w-3 text-amber-500" />
                              DAM:{" "}
                              <strong>
                                {dam.completedCount}/{dam.totalCount} ({dam.pct}%)
                              </strong>
                            </span>
                            <span>
                              Fórmula: <strong>{calc.formulaType}</strong> (
                              {calc.totalPuntos}/{calc.maxPuntosPosibles} pts)
                            </span>
                            <span>
                              Intervenciones:{" "}
                              <strong>
                                {
                                  session.messages.filter(
                                    (m) => m.sender === "mediator"
                                  ).length
                                }
                              </strong>
                            </span>
                          </div>
                        </div>

                        {/* Right Score + Actions */}
                        <div className="flex flex-wrap items-center gap-3">
                          <div className="text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <span className="text-xl font-extrabold text-slate-900">
                                {calc.finalScore.toFixed(1)}
                              </span>
                              <span className="text-xs text-slate-400">/100</span>
                              {delta !== null && delta !== 0 && (
                                <span
                                  className={`inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                                    delta > 0
                                      ? "bg-emerald-100 text-emerald-800"
                                      : "bg-red-100 text-red-700"
                                  }`}
                                  title="Variación respecto a tu intento anterior en este caso"
                                >
                                  {delta > 0 ? (
                                    <ArrowUpRight className="h-3 w-3" />
                                  ) : (
                                    <ArrowDownRight className="h-3 w-3" />
                                  )}
                                  {delta > 0 ? `+${delta}` : delta}
                                </span>
                              )}
                            </div>
                            <span
                              className={`mt-0.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                calc.approved
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-red-100 text-red-700"
                              }`}
                            >
                              {calc.approved ? (
                                <>
                                  <CheckCircle2 className="h-3 w-3" />
                                  Aprobado
                                </>
                              ) : (
                                <>
                                  <XCircle className="h-3 w-3" />
                                  Por mejorar
                                </>
                              )}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onOpenReport(session)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-slate-800"
                            >
                              <FileText className="h-3.5 w-3.5" />
                              Boleta
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setInspectSession(session);
                                setInspectTab("transcripcion");
                              }}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Transcripción
                            </button>
                            <button
                              type="button"
                              onClick={() => onRepeatCaseFromScratch(session)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                              title="Iniciar este caso limpio desde cero"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              Repetir
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteSession(session.id)}
                              className="rounded-lg border border-slate-200 p-2 text-slate-400 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                              title="Eliminar esta mediación del historial"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })
              )}
            </section>
          </>
        )}
      </main>

      {/* Read-Only Session Inspector Modal (Transcript + Rotafolio + Convenio) */}
      {inspectSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-[#0F172A] px-5 py-4 text-white">
              <div className="min-w-0">
                <p className="text-[10px] font-bold tracking-widest text-emerald-400 uppercase">
                  Registro Archivado (Solo Lectura)
                </p>
                <h2 className="truncate text-sm font-bold">
                  {inspectSession.mediationCase.titulo}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setInspectSession(null)}
                className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Tabs */}
            <div className="grid grid-cols-3 border-b border-slate-200 bg-slate-50 p-1.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setInspectTab("transcripcion")}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 ${
                  inspectTab === "transcripcion"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-600"
                }`}
              >
                <MessageSquare className="h-3.5 w-3.5" />
                Transcripción ({inspectSession.messages.length})
              </button>
              <button
                type="button"
                onClick={() => setInspectTab("rotafolio")}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 ${
                  inspectTab === "rotafolio"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-600"
                }`}
              >
                <ClipboardList className="h-3.5 w-3.5" />
                Rotafolio ({inspectSession.rotafolio.agendaItems.length})
              </button>
              <button
                type="button"
                onClick={() => setInspectTab("convenio")}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 ${
                  inspectTab === "convenio"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-600"
                }`}
              >
                <FileSignature className="h-3.5 w-3.5" />
                Borrador de Convenio
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-5">
              {inspectTab === "transcripcion" && (
                <div className="space-y-3">
                  {inspectSession.messages.length === 0 ? (
                    <p className="text-center text-xs text-slate-400">
                      Sin mensajes registrados.
                    </p>
                  ) : (
                    inspectSession.messages.map((msg) => {
                      if (msg.sender === "system") {
                        return (
                          <div key={msg.id} className="text-center">
                            <span className="inline-block rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-medium text-indigo-800">
                              {msg.content}
                            </span>
                          </div>
                        );
                      }
                      const isMed = msg.sender === "mediator";
                      const name = isMed
                        ? "Persona Facilitadora"
                        : msg.sender === "avatarA"
                          ? inspectSession.mediationCase.avatarA.nombre
                          : inspectSession.mediationCase.avatarB.nombre;
                      return (
                        <div
                          key={msg.id}
                          className={`rounded-xl border p-3 text-xs ${
                            isMed
                              ? "border-slate-800 bg-slate-900 text-white"
                              : "border-slate-200 bg-slate-50 text-slate-900"
                          }`}
                        >
                          <div className="mb-1 flex items-center justify-between text-[10px] font-bold uppercase opacity-75">
                            <span className="inline-flex items-center gap-1">
                              {msg.isCaucus && <Lock className="h-3 w-3" />}
                              {name} {msg.isCaucus ? "· Caucus" : ""}
                            </span>
                            {msg.detectedTechnique && (
                              <span>Técnica: {msg.detectedTechnique}</span>
                            )}
                          </div>
                          <p className="whitespace-pre-wrap leading-relaxed">
                            {msg.content}
                          </p>
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {inspectTab === "rotafolio" && (
                <div className="space-y-4 text-xs">
                  <div>
                    <h3 className="mb-2 font-bold text-slate-900 uppercase">
                      Agenda de Temas
                    </h3>
                    {inspectSession.rotafolio.agendaItems.length === 0 ? (
                      <p className="text-slate-400">
                        No se registraron temas en la agenda.
                      </p>
                    ) : (
                      <ul className="space-y-1.5">
                        {inspectSession.rotafolio.agendaItems.map((item, i) => (
                          <li
                            key={item.id}
                            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2"
                          >
                            <strong>{i + 1}.</strong> {item.tema}{" "}
                            <span className="ml-1 rounded bg-slate-200 px-1.5 py-0.5 text-[10px] uppercase">
                              {item.complejidad}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <div>
                    <h3 className="mb-2 font-bold text-slate-900 uppercase">
                      Matriz de Opciones
                    </h3>
                    {inspectSession.rotafolio.optionMatrix.length === 0 ? (
                      <p className="text-slate-400">
                        No se registraron opciones en la matriz.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {inspectSession.rotafolio.optionMatrix.map((row) => (
                          <div
                            key={row.id}
                            className="rounded-lg border border-slate-200 p-3"
                          >
                            <p className="font-bold text-slate-900">
                              [{row.tema}] {row.opcion}
                            </p>
                            <p className="mt-1 text-slate-600">
                              Parte A: {row.posturaA || "—"} | Parte B:{" "}
                              {row.posturaB || "—"}
                            </p>
                            <p className="mt-0.5 text-slate-500">
                              Viabilidad: {row.viabilidad || "—"}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {inspectTab === "convenio" && (
                <div className="space-y-4 text-xs">
                  <div>
                    <h3 className="font-bold text-slate-900">Declaraciones</h3>
                    <p className="mt-1 whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-3 text-slate-700">
                      {inspectSession.convenio.declaraciones ||
                        "(Sin declaraciones redactadas)"}
                    </p>
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900">Cláusulas</h3>
                    <div className="mt-1 space-y-2">
                      {inspectSession.convenio.clausulas.map((c, idx) => (
                        <div
                          key={c.id}
                          className="rounded-lg border border-slate-200 bg-slate-50 p-3"
                        >
                          <p className="font-bold text-slate-800">
                            Cláusula {idx + 1}
                          </p>
                          <p>
                            <strong>Qué:</strong> {c.que || "—"} ·{" "}
                            <strong>Quién:</strong> {c.quien || "—"}
                          </p>
                          <p>
                            <strong>Cómo:</strong> {c.como || "—"} ·{" "}
                            <strong>Cuándo:</strong> {c.cuando || "—"} ·{" "}
                            <strong>Dónde:</strong> {c.donde || "—"}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900">
                      Plan B / Contingencia
                    </h3>
                    <p className="mt-1 rounded-lg border border-slate-200 bg-slate-50 p-3 text-slate-700">
                      {inspectSession.convenio.planContingencia || "—"}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-3 text-[11px]">
                    <span className="rounded bg-slate-100 px-2.5 py-1 font-semibold">
                      Cosa juzgada (Art. 98):{" "}
                      {inspectSession.convenio.avisoCosaJuzgadaConfirmado
                        ? "Confirmado ✓"
                        : "No marcado"}
                    </span>
                    {inspectSession.mediationCase.involucraNNA && (
                      <span className="rounded bg-amber-100 px-2.5 py-1 font-semibold text-amber-900">
                        Validación NNA (30 días hábiles):{" "}
                        {inspectSession.convenio.alertaValidacionNNAConfirmada
                          ? "Confirmado ✓"
                          : "No marcado"}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
              <button
                type="button"
                onClick={() => {
                  const target = inspectSession;
                  setInspectSession(null);
                  onOpenReport(target);
                }}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
              >
                Abrir Boleta de 20 Criterios
              </button>
              <button
                type="button"
                onClick={() => setInspectSession(null)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
