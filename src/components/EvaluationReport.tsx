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
  CRITERION_5_SUBITEMS,
  OFFICIAL_RUBRIC_CRITERIA,
  SCORE_LABELS,
} from "@/lib/rubric";
import type {
  ChatMessage,
  ConvenioState,
  Difficulty,
  EvaluationReportData,
  InitialStage,
  InstitutionMode,
  MediationCase,
  RotafolioState,
  RubricNumericScore,
} from "@/types/mediation";

type RagLearningKind =
  | "rubric_note"
  | "evaluator_rule"
  | "avatar_correction"
  | "style_preference";

interface EvaluationReportProps {
  mediationCase: MediationCase;
  difficulty: Difficulty;
  elapsedSeconds: number;
  evaluation: EvaluationReportData;
  institutionMode?: InstitutionMode;
  initialStage?: InitialStage;
  noAgreementScenario?: boolean;
  messages?: ChatMessage[];
  rotafolio?: RotafolioState;
  convenio?: ConvenioState;
  onUpdateSelfAssessment: (newScore: RubricNumericScore) => void;
  onOpenHistory: () => void;
  onRepeatCaseFromScratch: () => void;
  onNewSimulation: () => void;
}

function getScoreBadgeClasses(score: number | "N/A"): string {
  if (score === "N/A") return "bg-[#F5F3F0] text-[#55423D] border-[#DFD9D4]";
  if (score === 5) return "bg-[#D8F3EF] text-[#004D47] border-[#006A63]/30";
  if (score === 4) return "bg-teal-50 text-teal-800 border-teal-200";
  if (score === 1) return "bg-[#FEF3C7] text-[#78350F] border-amber-300";
  return "bg-red-100 text-red-800 border-red-300";
}

export default function EvaluationReport({
  mediationCase,
  difficulty,
  elapsedSeconds,
  evaluation,
  institutionMode,
  initialStage = 1,
  noAgreementScenario = false,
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
  const [ragKind, setRagKind] = useState<RagLearningKind>("rubric_note");

  const handleSaveItemToRag = async (
    key: string,
    kind: RagLearningKind,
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
    <div className="min-h-screen bg-[#FBF9F6] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-6">
        {/* Top Action Bar (Hidden on Print) */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenHistory}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DFD9D4] bg-white px-3.5 py-2 text-xs font-semibold text-[#1B1C1A] hover:bg-[#F5F3F0]"
            >
              <BarChart3 className="h-4 w-4 text-[#006A63]" />
              Historial y Avances
            </button>
            <button
              type="button"
              onClick={onRepeatCaseFromScratch}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#006A63]/25 bg-[#D8F3EF] px-3.5 py-2 text-xs font-semibold text-[#004D47] hover:bg-[#BCEBE4]"
            >
              <RotateCcw className="h-4 w-4" />
              Practicar desde cero
            </button>
            <button
              type="button"
              onClick={onNewSimulation}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DFD9D4] bg-white px-3.5 py-2 text-xs font-semibold text-[#1B1C1A] hover:bg-[#F5F3F0]"
            >
              <Home className="h-4 w-4 text-[#55423D]" />
              Lobby
            </button>
          </div>

          <div className="flex items-center gap-2">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => setShowArchive((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#DFD9D4] bg-white px-3.5 py-2 text-xs font-semibold text-[#1B1C1A] hover:bg-[#F5F3F0]"
              >
                {showArchive ? (
                  <>
                    <EyeOff className="h-4 w-4 text-[#55423D]" />
                    Ocultar transcripción
                  </>
                ) : (
                  <>
                    <Eye className="h-4 w-4 text-[#55423D]" />
                    Ver transcripción
                  </>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-lg bg-[#5E1700] px-4 py-2 text-xs font-semibold text-white hover:bg-[#7C2D12]"
            >
              <Printer className="h-4 w-4" />
              Exportar / Imprimir PDF
            </button>
          </div>
        </div>

        {/* Archived Notice Banner */}
        <div className="no-print flex items-center justify-between gap-3 rounded-xl border border-[#DFD9D4] bg-white px-4 py-2.5 text-xs text-[#55423D]">
          <span>
            <strong className="text-[#1B1C1A]">Sesión archivada en tu Historial.</strong>{" "}
            La sala fue reiniciada automáticamente para que puedas volver a practicar este caso desde cero cuando quieras.
          </span>
        </div>

        {/* Optional Read-Only Archived Transcript & Docs Panel */}
        {showArchive && (
          <div className="no-print space-y-4 rounded-2xl border border-[#DFD9D4] bg-white p-5 shadow-2xs">
            <h2 className="text-sm font-bold text-[#1B1C1A]">
              Evidencia Archivada de la Sesión ({messages.length} registros)
            </h2>
            <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
              {messages.map((msg) => {
                if (msg.sender === "system") {
                  return (
                    <div key={msg.id} className="text-center">
                      <span className="inline-block rounded-full bg-[#E0EFF8] px-3 py-0.5 text-[11px] text-[#00334F]">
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
                        ? "border-[#5E1700] bg-[#5E1700] text-white"
                        : "border-[#DFD9D4] bg-[#FBF9F6] text-[#1B1C1A]"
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
                <div className="border-t border-[#DFD9D4] pt-3 text-xs">
                  <p className="font-bold text-[#1B1C1A]">
                    Rotafolio guardado:
                  </p>
                  <p className="mt-1 text-[#55423D]">
                    Temas ({rotafolio.agendaItems.length}):{" "}
                    {rotafolio.agendaItems.map((t) => t.tema).join(" · ") ||
                      "Ninguno"}
                  </p>
                </div>
              )}

            {convenio && convenio.declaraciones.trim() && (
              <div className="border-t border-[#DFD9D4] pt-3 text-xs">
                <p className="font-bold text-[#1B1C1A]">
                  Borrador de Convenio guardado:
                </p>
                <p className="mt-1 text-[#55423D]">
                  {convenio.declaraciones}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Official Report Header Card */}
        <div className="print-shadow-none overflow-hidden rounded-2xl border border-[#DFD9D4] bg-white">
          <div className="h-1.5 bg-[#5E1700]" />
          <div className="border-b border-[#DFD9D4] bg-white px-6 py-5">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-[11px] font-semibold tracking-wider text-[#006A63] uppercase">
                  MASC México · LGMASC · Rúbrica Oficial de 20 Criterios
                </p>
                <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight text-[#1B1C1A] sm:text-3xl">
                  Boleta de Evaluación Práctica en Mediación
                </h1>
                <p className="mt-1 text-xs text-[#55423D]">
                  Caso: {mediationCase.titulo} ({mediationCase.materia})
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  {institutionMode && (
                    <span className="inline-flex items-center rounded-full bg-[#F5F3F0] px-2.5 py-0.5 text-[10px] font-semibold text-[#1B1C1A] ring-1 ring-[#DFD9D4]">
                      {institutionMode === "privado"
                        ? "Centro Privado"
                        : "Centro Público PJNL"}
                    </span>
                  )}
                  {initialStage > 1 && (
                    <span className="inline-flex items-center rounded-full bg-[#E0EFF8] px-2.5 py-0.5 text-[10px] font-semibold text-[#00334F]">
                      Práctica enfocada desde Etapa {initialStage} (etapas previas: 4 automático)
                    </span>
                  )}
                  {noAgreementScenario && (
                    <span className="inline-flex items-center rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-[10px] font-semibold text-[#78350F]">
                      Escenario sin acuerdo
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="rounded-xl border border-[#DFD9D4] bg-[#FBF9F6] px-5 py-3 text-right">
                  <div className="font-mono text-3xl font-semibold tracking-tight text-[#1B1C1A] tabular-nums">
                    {calculation.finalScore.toFixed(2)}
                    <span className="text-base font-normal text-[#7A655F]">
                      /100
                    </span>
                  </div>
                  <div className="mt-1">
                    {calculation.approved ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-3 py-0.5 text-xs font-semibold text-[#14532D]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        APROBADO (≥ 80)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#FFDAD6] px-3 py-0.5 text-xs font-semibold text-[#93000A]">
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
          <div className="grid grid-cols-2 gap-4 border-b border-[#DFD9D4] bg-[#F5F3F0] px-6 py-3.5 text-xs sm:grid-cols-4">
            <div>
              <span className="block text-[10px] font-semibold text-[#7A655F] uppercase">
                Fórmula Aplicada
              </span>
              <span className="font-mono font-semibold text-[#1B1C1A] tabular-nums">
                {calculation.formulaType} ({calculation.totalPuntos}/
                {calculation.maxPuntosPosibles} pts)
              </span>
            </div>
            <div>
              <span className="block text-[10px] font-semibold text-[#7A655F] uppercase">
                Modalidad
              </span>
              <span className="font-semibold text-[#1B1C1A]">
                {difficulty === "gauntlet"
                  ? "Gauntlet (Alta Exigencia)"
                  : "Estándar"}
              </span>
            </div>
            <div>
              <span className="block text-[10px] font-semibold text-[#7A655F] uppercase">
                Duración Efectiva
              </span>
              <span className="font-mono font-semibold text-[#1B1C1A] tabular-nums">
                {mins}m {secs.toString().padStart(2, "0")}s
              </span>
            </div>
            <div>
              <span className="block text-[10px] font-semibold text-[#7A655F] uppercase">
                Fecha de Evaluación
              </span>
              <span className="font-semibold text-[#1B1C1A]">{formattedDate}</span>
            </div>
          </div>

          {/* Formula Explanation */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-white px-6 py-3 text-xs text-[#55423D]">
            <span>
              <strong className="text-[#1B1C1A]">Regla matemática:</strong>{" "}
              {calculation.formulaDescription}
            </span>
            <span>
              Criterios evaluados:{" "}
              <strong className="font-mono text-[#1B1C1A] tabular-nums">
                {calculation.evaluatedCount}/20
              </strong>{" "}
              {calculation.naCount > 0 && `(${calculation.naCount} en N/A)`}
            </span>
          </div>
        </div>

        {/* Interactive Self-Assessment Widget for Criterion 5 */}
        <div className="no-print rounded-xl border border-[#006A63]/20 bg-[#D8F3EF]/65 p-4 shadow-2xs">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-start gap-2.5">
              <SlidersHorizontal className="mt-0.5 h-5 w-5 shrink-0 text-[#006A63]" />
              <div>
                <h2 className="text-sm font-bold text-[#004D47]">
                  Autoevaluación Editable — Criterio 5: Lenguaje corporal / no verbal
                </h2>
                <p className="mt-0.5 text-xs text-[#004D47]/80">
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
                      ? "bg-[#006A63] text-white shadow-xs"
                      : "border border-[#006A63]/30 bg-white text-[#004D47] hover:bg-[#D8F3EF]"
                  }`}
                >
                  {val} pts
                </button>
              ))}
            </div>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-1.5 border-t border-[#006A63]/20 pt-3 sm:grid-cols-2 lg:grid-cols-3">
            {CRITERION_5_SUBITEMS.map((sub) => (
              <div
                key={sub.code}
                className="flex items-start gap-2 rounded-lg border border-[#006A63]/20 bg-white/80 px-2.5 py-1.5 text-[11px] text-[#004D47]"
              >
                <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#D8F3EF] text-[10px] font-bold text-[#004D47]">
                  {sub.code}
                </span>
                <div>
                  <span className="font-semibold">{sub.label}</span>
                  <p className="text-[10px] leading-snug text-[#004D47]/75">
                    {sub.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* General Summary + Strengths & Areas of Improvement */}
        <div className="print:hidden flex flex-wrap items-center justify-end gap-2 text-[11px] text-[#55423D]">
          <label htmlFor="rag-kind-select" className="font-semibold">
            Categoría al guardar en RAG:
          </label>
          <select
            id="rag-kind-select"
            value={ragKind}
            onChange={(e) => setRagKind(e.target.value as RagLearningKind)}
            className="rounded-md border border-[#DFD9D4] bg-white px-2 py-1 text-[11px] font-medium text-[#1B1C1A]"
          >
            <option value="rubric_note">Nota de rúbrica (recomendado)</option>
            <option value="evaluator_rule">Regla global del evaluador</option>
            <option value="avatar_correction">Corrección de avatar</option>
            <option value="style_preference">Preferencia de estilo</option>
          </select>
        </div>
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
          <div className="print-break-avoid rounded-xl border border-[#DFD9D4] bg-white p-5 shadow-2xs">
            <div className="mb-2.5 flex items-center gap-2 text-sm font-bold text-[#004D47]">
              <Award className="h-4 w-4 text-[#006A63]" />
              Fortalezas Destacadas
            </div>
            <ul className="space-y-2.5 text-xs leading-relaxed text-[#1B1C1A]">
              {evaluation.fortalezas.map((item, idx) => {
                const ragKey = `fortaleza-${idx}`;
                const isSaving = savingRagKey === ragKey;
                const isSaved = Boolean(savedRagKeys[ragKey]);
                return (
                  <li key={idx} className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#006A63]" />
                      <span>{item}</span>
                    </div>
                    <button
                      type="button"
                      disabled={isSaving || isSaved}
                      onClick={() =>
                        handleSaveItemToRag(
                          ragKey,
                          ragKind,
                          `Fortaleza validada (${mediationCase.materia})`,
                          item
                        )
                      }
                      className={`print:hidden inline-flex shrink-0 items-center gap-1 self-start rounded-md border px-2 py-1 text-[10px] font-semibold transition sm:py-0.5 ${
                        isSaved
                          ? "border-[#006A63]/20 bg-[#D8F3EF] text-[#006A63]"
                          : "border-[#DFD9D4] bg-[#FBF9F6] text-[#55423D] hover:border-indigo-300 hover:bg-[#E0EFF8] hover:text-[#00334F]"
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

          <div className="print-break-avoid rounded-xl border border-[#DFD9D4] bg-white p-5 shadow-2xs">
            <div className="mb-2.5 flex items-center gap-2 text-sm font-bold text-[#78350F]">
              <TrendingUp className="h-4 w-4 text-amber-600" />
              Áreas de Oportunidad y Mejora
            </div>
            <ul className="space-y-2.5 text-xs leading-relaxed text-[#1B1C1A]">
              {evaluation.areasMejora.map((item, idx) => {
                const ragKey = `mejora-${idx}`;
                const isSaving = savingRagKey === ragKey;
                const isSaved = Boolean(savedRagKeys[ragKey]);
                return (
                  <li key={idx} className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#B45309]" />
                      <span>{item}</span>
                    </div>
                    <button
                      type="button"
                      disabled={isSaving || isSaved}
                      onClick={() =>
                        handleSaveItemToRag(
                          ragKey,
                          ragKind,
                          `Área de mejora (${mediationCase.materia})`,
                          item
                        )
                      }
                      className={`print:hidden inline-flex shrink-0 items-center gap-1 self-start rounded-md border px-2 py-1 text-[10px] font-semibold transition sm:py-0.5 ${
                        isSaved
                          ? "border-[#006A63]/20 bg-[#D8F3EF] text-[#006A63]"
                          : "border-[#DFD9D4] bg-[#FBF9F6] text-[#55423D] hover:border-indigo-300 hover:bg-[#E0EFF8] hover:text-[#00334F]"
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
        <div className="print-break-avoid rounded-xl border border-[#DFD9D4] bg-white p-5 shadow-2xs">
          <div className="mb-1.5 flex items-center gap-2 text-sm font-bold text-[#1B1C1A]">
            <FileText className="h-4 w-4 text-[#1B1C1A]" />
            Dictamen Cualitativo del Evaluador
          </div>
          <p className="text-xs leading-relaxed text-[#1B1C1A]">
            {evaluation.comentarioGeneral}
          </p>
        </div>

        {/* 20 Criteria Detailed Table */}
        <div className="overflow-hidden rounded-xl border border-[#DFD9D4] bg-white shadow-2xs">
          <div className="border-b border-[#DFD9D4] bg-[#FBF9F6] px-5 py-3.5">
            <h2 className="text-sm font-bold text-[#1B1C1A]">
              Desglose Oficial de los 20 Criterios de Evaluación
            </h2>
          </div>

          {/* Mobile stacked cards */}
          <div className="space-y-2.5 p-3 md:hidden print:hidden">
            {OFFICIAL_RUBRIC_CRITERIA.map((def) => {
              const res = evaluation.criterios.find((c) => c.id === def.id);
              const score = res?.score ?? (def.isSelfAssessed ? 4 : 0);
              return (
                <div
                  key={def.id}
                  className="rounded-lg border border-[#DFD9D4] bg-[#FBF9F6] p-3 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#1B1C1A]">
                        <span className="mr-1 font-mono text-[#55423D]">
                          {def.id}.
                        </span>
                        {def.nombre}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#55423D]">
                        {def.categoria}
                        {def.isSelfAssessed && " · Autoevaluación"}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${getScoreBadgeClasses(score)}`}
                    >
                      {SCORE_LABELS[String(score)] ?? String(score)}
                    </span>
                  </div>
                  <p className="mt-2 leading-relaxed text-[#1B1C1A]">
                    {res?.observacion ?? "Sin observación."}
                  </p>
                  {res?.evidencia && (
                    <p className="mt-1 text-[11px] italic text-[#55423D]">
                      Evidencia: {res.evidencia}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          <div className="hidden overflow-x-auto md:block print:block">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#DFD9D4] bg-[#FBF9F6] text-[11px] font-bold text-[#55423D] uppercase">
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
                      className="print-break-avoid hover:bg-[#FBF9F6]"
                    >
                      <td className="px-4 py-3 text-center font-bold text-[#55423D]">
                        {def.id}
                      </td>
                      <td className="px-4 py-3 align-top">
                        <div className="font-semibold text-[#1B1C1A]">
                          {def.nombre}
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#55423D]">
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
                      <td className="px-4 py-3 align-top text-[#1B1C1A]">
                        {(() => {
                          const obs = res?.observacion ?? "Sin observación.";
                          const obsLower = obs.toLowerCase();
                          const isAutoSkipped =
                            obsLower.includes("automática") ||
                            obsLower.includes("práctica enfocada");
                          return (
                            <>
                              {isAutoSkipped && (
                                <span className="mb-1 inline-flex items-center rounded-full border border-[#00334F]/20 bg-[#E0EFF8] px-2 py-0.5 text-[10px] font-bold text-[#00334F]">
                                  4 automático (práctica enfocada)
                                </span>
                              )}
                              <p className="leading-relaxed">{obs}</p>
                            </>
                          );
                        })()}
                        {res?.evidencia && (
                          <p className="mt-1 text-[11px] italic text-[#55423D]">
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
