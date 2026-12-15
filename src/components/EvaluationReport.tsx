"use client";

import React, { useMemo, useState } from "react";
import {
  Award,
  BarChart3,
  Brain,
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  Home,
  Loader2,
  Lock,
  Printer,
  RotateCcw,
  SlidersHorizontal,
  TrendingUp,
  XCircle,
} from "lucide-react";
import {
  ALLOWED_NUMERIC_SCORES,
  calculateRubricScore,
  OFFICIAL_RUBRIC_CRITERIA,
  SCORE_LABELS,
} from "@/lib/rubric";
import type {
  ChatMessage,
  ConvenioState,
  Difficulty,
  EvaluationReportData,
  MediationCase,
  RotafolioState,
  RubricNumericScore,
} from "@/types/mediation";

interface EvaluationReportProps {
  mediationCase: MediationCase;
  difficulty: Difficulty;
  elapsedSeconds: number;
  evaluation: EvaluationReportData;
  messages?: ChatMessage[];
  rotafolio?: RotafolioState;
  convenio?: ConvenioState;
  onUpdateSelfAssessment: (newScore: RubricNumericScore) => void;
  onOpenHistory: () => void;
  onRepeatCaseFromScratch: () => void;
  onNewSimulation: () => void;
}

function getScoreBadgeClasses(score: number | "N/A"): string {
  if (score === "N/A") return "bg-slate-100 text-slate-600 border-slate-200";
  if (score === 5) return "bg-emerald-100 text-emerald-800 border-emerald-300";
  if (score === 4) return "bg-teal-50 text-teal-800 border-teal-200";
  if (score === 1) return "bg-amber-100 text-amber-800 border-amber-300";
  return "bg-red-100 text-red-800 border-red-300";
}

export default function EvaluationReport({
  mediationCase,
  difficulty,
  elapsedSeconds,
  evaluation,
  messages = [],
  rotafolio,
  convenio,
  onUpdateSelfAssessment,
  onOpenHistory,
  onRepeatCaseFromScratch,
  onNewSimulation,
}: EvaluationReportProps) {
  const [showArchive, setShowArchive] = useState(false);
  const [savingRagKey, setSavingRagKey] = useState<string | null>(null);
  const [savedRagKeys, setSavedRagKeys] = useState<Record<string, boolean>>({});
  const [ragError, setRagError] = useState<string | null>(null);

  const handleSaveItemToRag = async (
    key: string,
    kind: "evaluator_rule" | "avatar_correction",
    title: string,
    lesson: string
  ) => {
    if (savingRagKey || savedRagKeys[key]) return;
    setSavingRagKey(key);
    setRagError(null);
    try {
      const res = await fetch("/api/rag/learnings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stage: 0,
          kind,
          title: title.slice(0, 140),
          lesson,
          sourceTurnExcerpt: `Caso: ${mediationCase.titulo} (${mediationCase.materia})`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setRagError(data.error || "No se pudo guardar el aprendizaje en RAG.");
        return;
      }
      setSavedRagKeys((prev) => ({ ...prev, [key]: true }));
    } catch {
      setRagError("Error de red al guardar en RAG.");
    } finally {
      setSavingRagKey(null);
    }
  };

  const calculation = useMemo(
    () => calculateRubricScore(evaluation.criterios),
    [evaluation.criterios]
  );

  const criterion5 = evaluation.criterios.find((c) => c.id === 5);
  const currentSelfScore: RubricNumericScore =
    criterion5 &&
    (criterion5.score === 0 ||
      criterion5.score === 1 ||
      criterion5.score === 4 ||
      criterion5.score === 5)
      ? criterion5.score
      : 4;

  const formattedDate = useMemo(() => {
    try {
      return new Intl.DateTimeFormat("es-MX", {
        dateStyle: "long",
        timeStyle: "short",
      }).format(new Date(evaluation.evaluadoEn));
    } catch {
      return evaluation.evaluadoEn;
    }
  }, [evaluation.evaluadoEn]);

  const mins = Math.floor(elapsedSeconds / 60);
  const secs = elapsedSeconds % 60;

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-6 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-6">
        {/* Top Action Bar (Hidden on Print) */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenHistory}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50"
            >
              <BarChart3 className="h-4 w-4 text-emerald-700" />
              Historial y Avances
            </button>
            <button
              type="button"
              onClick={onRepeatCaseFromScratch}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 shadow-2xs hover:bg-emerald-100"
            >
              <RotateCcw className="h-4 w-4" />
              Practicar este caso desde cero
            </button>
            <button
              type="button"
              onClick={onNewSimulation}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50"
            >
              <Home className="h-4 w-4" />
              Ir al Lobby
            </button>
          </div>

          <div className="flex items-center gap-2">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => setShowArchive((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50"
              >
                {showArchive ? (
                  <>
                    <EyeOff className="h-4 w-4" />
                    Ocultar transcripción
                  </>
                ) : (
                  <>
                    <Eye className="h-4 w-4" />
                    Ver transcripción guardada
                  </>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-slate-800"
            >
              <Printer className="h-4 w-4" />
              Exportar / Imprimir PDF
            </button>
          </div>
        </div>

        {/* Archived Notice Banner */}
        <div className="no-print flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-600 shadow-2xs">
          <span>
            <strong className="text-slate-900">Sesión archivada en tu Historial.</strong>{" "}
            La sala fue reiniciada automáticamente para que puedas volver a practicar este caso desde cero cuando quieras.
          </span>
        </div>

        {/* Optional Read-Only Archived Transcript & Docs Panel */}
        {showArchive && (
          <div className="no-print space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <h2 className="text-sm font-bold text-slate-900">
              Evidencia Archivada de la Sesión ({messages.length} registros)
            </h2>
            <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
              {messages.map((msg) => {
                if (msg.sender === "system") {
                  return (
                    <div key={msg.id} className="text-center">
                      <span className="inline-block rounded-full bg-indigo-50 px-3 py-0.5 text-[11px] text-indigo-800">
                        {msg.content}
                      </span>
                    </div>
                  );
                }
                const isMed = msg.sender === "mediator";
                const sender = isMed
                  ? "Persona Facilitadora"
                  : msg.sender === "avatarA"
                    ? mediationCase.avatarA.nombre
                    : mediationCase.avatarB.nombre;
                return (
                  <div
                    key={msg.id}
                    className={`rounded-lg border p-2.5 text-xs ${
                      isMed
                        ? "border-slate-800 bg-slate-900 text-white"
                        : "border-slate-200 bg-slate-50 text-slate-900"
                    }`}
                  >
                    <div className="mb-0.5 flex items-center justify-between text-[10px] font-bold uppercase opacity-75">
                      <span className="inline-flex items-center gap-1">
                        {msg.isCaucus && <Lock className="h-3 w-3" />}
                        {sender} {msg.isCaucus ? "· Caucus" : ""}
                      </span>
                      {msg.detectedTechnique && (
                        <span>{msg.detectedTechnique}</span>
                      )}
                    </div>
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  </div>
                );
              })}
            </div>

            {rotafolio &&
              (rotafolio.agendaItems.length > 0 ||
                rotafolio.optionMatrix.length > 0) && (
                <div className="border-t border-slate-200 pt-3 text-xs">
                  <p className="font-bold text-slate-900">
                    Rotafolio guardado:
                  </p>
                  <p className="mt-1 text-slate-600">
                    Temas ({rotafolio.agendaItems.length}):{" "}
                    {rotafolio.agendaItems.map((t) => t.tema).join(" · ") ||
                      "Ninguno"}
                  </p>
                </div>
              )}

            {convenio && convenio.declaraciones.trim() && (
              <div className="border-t border-slate-200 pt-3 text-xs">
                <p className="font-bold text-slate-900">
                  Borrador de Convenio guardado:
                </p>
                <p className="mt-1 text-slate-600">
                  {convenio.declaraciones}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Official Report Header Card */}
        <div className="print-shadow-none overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="bg-[#0F172A] px-6 py-5 text-white">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-[11px] font-semibold tracking-widest text-emerald-400 uppercase">
                  MASC México · LGMASC · Rúbrica Oficial de 20 Criterios
                </p>
                <h1 className="mt-1 text-xl font-bold tracking-tight sm:text-2xl">
                  Boleta de Evaluación Práctica en Mediación
                </h1>
                <p className="mt-1 text-xs text-slate-300">
                  Caso: {mediationCase.titulo} ({mediationCase.materia})
                </p>
              </div>

              <div className="flex items-center gap-4">
                <div className="text-right">
                  <div className="text-3xl font-extrabold tracking-tight">
                    {calculation.finalScore.toFixed(2)}
                    <span className="text-base font-medium text-slate-400">
                      /100
                    </span>
                  </div>
                  <div className="mt-1">
                    {calculation.approved ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-300 ring-1 ring-emerald-400/50">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        APROBADO (≥ 80)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-red-500/20 px-3 py-1 text-xs font-bold text-red-200 ring-1 ring-red-400/50">
                        <XCircle className="h-3.5 w-3.5" />
                        NO APROBADO (&lt; 80)
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Metadata Strip */}
          <div className="grid grid-cols-2 gap-4 border-b border-slate-200 bg-slate-50 px-6 py-3.5 text-xs sm:grid-cols-4">
            <div>
              <span className="block text-[10px] font-semibold text-slate-500 uppercase">
                Fórmula Aplicada
              </span>
              <span className="font-bold text-slate-900">
                {calculation.formulaType} ({calculation.totalPuntos}/
                {calculation.maxPuntosPosibles} pts)
              </span>
            </div>
            <div>
              <span className="block text-[10px] font-semibold text-slate-500 uppercase">
                Modalidad
              </span>
              <span className="font-bold text-slate-900">
                {difficulty === "gauntlet"
                  ? "Gauntlet (Alta Exigencia)"
                  : "Estándar"}
              </span>
            </div>
            <div>
              <span className="block text-[10px] font-semibold text-slate-500 uppercase">
                Duración Efectiva
              </span>
              <span className="font-bold text-slate-900">
                {mins}m {secs.toString().padStart(2, "0")}s
              </span>
            </div>
            <div>
              <span className="block text-[10px] font-semibold text-slate-500 uppercase">
                Fecha de Evaluación
              </span>
              <span className="font-bold text-slate-900">{formattedDate}</span>
            </div>
          </div>

          {/* Formula Explanation */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-white px-6 py-3 text-xs text-slate-600">
            <span>
              <strong>Regla matemática:</strong> {calculation.formulaDescription}
            </span>
            <span>
              Criterios evaluados: <strong>{calculation.evaluatedCount}/20</strong>{" "}
              {calculation.naCount > 0 && `(${calculation.naCount} en N/A)`}
            </span>
          </div>
        </div>

        {/* Interactive Self-Assessment Widget for Criterion 5 */}
        <div className="no-print rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 shadow-2xs">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-start gap-2.5">
              <SlidersHorizontal className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
              <div>
                <h2 className="text-sm font-bold text-emerald-950">
                  Autoevaluación Editable — Criterio 5: Lenguaje corporal / no verbal
                </h2>
                <p className="mt-0.5 text-xs text-emerald-900/80">
                  Ajusta tu autoevaluación de postura, contacto visual y gestualidad. La calificación final y tu historial se recalculan al instante.
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              {ALLOWED_NUMERIC_SCORES.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => onUpdateSelfAssessment(val)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    currentSelfScore === val
                      ? "bg-emerald-700 text-white shadow-xs"
                      : "border border-emerald-300 bg-white text-emerald-900 hover:bg-emerald-100"
                  }`}
                >
                  {val} pts
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* General Summary + Strengths & Areas of Improvement */}
        {ragError && (
          <div className="print:hidden flex items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-800">
            <span>{ragError}</span>
            <button
              type="button"
              onClick={() => setRagError(null)}
              className="font-bold underline hover:text-red-950"
            >
              Cerrar
            </button>
          </div>
        )}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="print-break-avoid rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div className="mb-2.5 flex items-center gap-2 text-sm font-bold text-emerald-800">
              <Award className="h-4 w-4 text-emerald-600" />
              Fortalezas Destacadas
            </div>
            <ul className="space-y-2.5 text-xs leading-relaxed text-slate-700">
              {evaluation.fortalezas.map((item, idx) => {
                const ragKey = `fortaleza-${idx}`;
                const isSaving = savingRagKey === ragKey;
                const isSaved = Boolean(savedRagKeys[ragKey]);
                return (
                  <li key={idx} className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <span>{item}</span>
                    </div>
                    <button
                      type="button"
                      disabled={isSaving || isSaved}
                      onClick={() =>
                        handleSaveItemToRag(
                          ragKey,
                          "evaluator_rule",
                          `Fortaleza validada (${mediationCase.materia})`,
                          item
                        )
                      }
                      className={`print:hidden inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-semibold transition ${
                        isSaved
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : "border-slate-200 bg-slate-50 text-slate-600 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                      }`}
                    >
                      {isSaving ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : isSaved ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <Brain className="h-3 w-3" />
                      )}
                      {isSaved ? "Guardado en RAG" : "Guardar en RAG"}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="print-break-avoid rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div className="mb-2.5 flex items-center gap-2 text-sm font-bold text-amber-800">
              <TrendingUp className="h-4 w-4 text-amber-600" />
              Áreas de Oportunidad y Mejora
            </div>
            <ul className="space-y-2.5 text-xs leading-relaxed text-slate-700">
              {evaluation.areasMejora.map((item, idx) => {
                const ragKey = `mejora-${idx}`;
                const isSaving = savingRagKey === ragKey;
                const isSaved = Boolean(savedRagKeys[ragKey]);
                return (
                  <li key={idx} className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                      <span>{item}</span>
                    </div>
                    <button
                      type="button"
                      disabled={isSaving || isSaved}
                      onClick={() =>
                        handleSaveItemToRag(
                          ragKey,
                          "evaluator_rule",
                          `Área de mejora (${mediationCase.materia})`,
                          item
                        )
                      }
                      className={`print:hidden inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-semibold transition ${
                        isSaved
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : "border-slate-200 bg-slate-50 text-slate-600 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                      }`}
                    >
                      {isSaving ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : isSaved ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <Brain className="h-3 w-3" />
                      )}
                      {isSaved ? "Guardado en RAG" : "Guardar en RAG"}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        {/* Executive Feedback */}
        <div className="print-break-avoid rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="mb-1.5 flex items-center gap-2 text-sm font-bold text-slate-900">
            <FileText className="h-4 w-4 text-slate-700" />
            Dictamen Cualitativo del Evaluador
          </div>
          <p className="text-xs leading-relaxed text-slate-700">
            {evaluation.comentarioGeneral}
          </p>
        </div>

        {/* 20 Criteria Detailed Table */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
          <div className="border-b border-slate-200 bg-slate-50 px-5 py-3.5">
            <h2 className="text-sm font-bold text-slate-900">
              Desglose Oficial de los 20 Criterios de Evaluación
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/60 text-[11px] font-bold text-slate-600 uppercase">
                  <th className="w-10 px-4 py-2.5 text-center">#</th>
                  <th className="w-64 px-4 py-2.5">Criterio y Categoría</th>
                  <th className="w-36 px-4 py-2.5 text-center">Calificación</th>
                  <th className="px-4 py-2.5">Observación y Evidencia</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {OFFICIAL_RUBRIC_CRITERIA.map((def) => {
                  const res = evaluation.criterios.find((c) => c.id === def.id);
                  const score = res?.score ?? (def.isSelfAssessed ? 4 : 0);
                  return (
                    <tr
                      key={def.id}
                      className="print-break-avoid hover:bg-slate-50/70"
                    >
                      <td className="px-4 py-3 text-center font-bold text-slate-500">
                        {def.id}
                      </td>
                      <td className="px-4 py-3 align-top">
                        <div className="font-semibold text-slate-900">
                          {def.nombre}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-500">
                          {def.categoria}
                          {def.isSelfAssessed && " · Autoevaluación"}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center align-top">
                        <span
                          className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${getScoreBadgeClasses(score)}`}
                        >
                          {SCORE_LABELS[String(score)] ?? String(score)}
                        </span>
                      </td>
                      <td className="px-4 py-3 align-top text-slate-700">
                        <p className="leading-relaxed">
                          {res?.observacion ?? "Sin observación."}
                        </p>
                        {res?.evidencia && (
                          <p className="mt-1 text-[11px] italic text-slate-500">
                            Evidencia: {res.evidencia}
                          </p>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
