"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Flame,
  ListChecks,
  Sparkles,
} from "lucide-react";
import {
  getDamProgress,
  normalizeDamChecklist,
} from "@/lib/damStructure";
import type { DamChecklist, NarrationChecklist } from "@/types/mediation";

interface DamThermometerProps {
  checklist: DamChecklist;
  narrationChecklist: NarrationChecklist;
  currentStage: number;
}

export const NARRATION_MILESTONES: Array<{
  key: keyof NarrationChecklist;
  label: string;
}> = [
  { key: "turnoInicioAcordado", label: "Paso 0 · Acuerdo de turno" },
  { key: "narracionParteA", label: "Paso 1 · Narración 1ª parte" },
  { key: "preguntasParteA", label: "Paso 2 · Preguntas 1ª parte" },
  { key: "parafraseoYValidacionA", label: "Paso 3 · Parafraseo y validación 1ª" },
  { key: "transicionYNarracionB", label: "Paso 4 · Transición neutra y 2ª parte" },
  { key: "preguntasParafraseoB", label: "Paso 5 · Preguntas y parafraseo 2ª" },
  { key: "resumenIntegrador", label: "Paso 6 · Resumen integrador" },
];

export function getDamProgressPercent(checklist: DamChecklist): {
  completedCount: number;
  totalCount: number;
  completedSubitems: number;
  totalSubitems: number;
  pct: number;
  isComplete: boolean;
} {
  const progress = getDamProgress(normalizeDamChecklist(checklist));
  return {
    completedCount: progress.completedSections,
    totalCount: progress.totalSections,
    completedSubitems: progress.completedSubitems,
    totalSubitems: progress.totalSubitems,
    pct: progress.pct,
    isComplete: progress.isComplete,
  };
}

export function getNarrationProgressPercent(checklist: NarrationChecklist): {
  completedCount: number;
  totalCount: number;
  pct: number;
  isComplete: boolean;
} {
  const completedCount = NARRATION_MILESTONES.filter((m) =>
    Boolean(checklist[m.key])
  ).length;
  const totalCount = NARRATION_MILESTONES.length;
  const pct = Math.round((completedCount / totalCount) * 100);
  const isComplete =
    pct === 100 ||
    (Boolean(checklist.resumenIntegrador) && completedCount >= 6);
  return { completedCount, totalCount, pct, isComplete };
}

export default function DamThermometer({
  checklist,
  narrationChecklist,
  currentStage,
}: DamThermometerProps) {
  const [showMilestones, setShowMilestones] = useState(true);
  const [showAllDam, setShowAllDam] = useState(false);
  const [manualSectionCode, setManualSectionCode] = useState<string | null>(
    null
  );
  const [activeTrack, setActiveTrack] = useState<"dam" | "narration">(
    currentStage >= 2 ? "narration" : "dam"
  );

  // Auto-switch thermometer view when stage transitions between Stage 1 (DAM) and Stage 2+ (Narración)
  useEffect(() => {
    setActiveTrack(currentStage >= 2 ? "narration" : "dam");
  }, [currentStage]);

  const damDetails = getDamProgress(normalizeDamChecklist(checklist));
  const damProgress = getDamProgressPercent(checklist);
  const narrationProgress = getNarrationProgressPercent(narrationChecklist);

  const isNarrationView = activeTrack === "narration";
  const pct = isNarrationView ? narrationProgress.pct : damProgress.pct;
  const isComplete = isNarrationView
    ? narrationProgress.isComplete
    : damProgress.isComplete;

  // Auto-select first incomplete section unless user manually selected a section
  const firstIncompleteCode =
    damDetails.sections.find((s) => !s.isComplete)?.code ??
    damDetails.sections[0]?.code ??
    "1.1";
  const selectedSectionCode = manualSectionCode ?? firstIncompleteCode;
  const activeDamSection =
    damDetails.sections.find((s) => s.code === selectedSectionCode) ??
    damDetails.sections[0];

  // Overall 6-stage thermometer progress:
  const overallPct =
    currentStage <= 1
      ? Math.round((damProgress.pct / 100) * (100 / 6))
      : currentStage === 2
        ? Math.round(100 / 6 + (narrationProgress.pct / 100) * (100 / 6))
        : Math.min(
            100,
            Math.round(
              ((currentStage - 1) / 6) * 100 + (currentStage === 6 ? 17 : 8)
            )
          );

  const barGradient = isComplete
    ? "bg-emerald-500"
    : pct >= 45
      ? "bg-amber-400"
      : "bg-emerald-400/80";

  return (
    <div className="mt-2 rounded-lg border border-slate-700/80 bg-slate-900/70 px-3 py-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowMilestones((s) => !s)}
            className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-slate-200 uppercase hover:text-white"
          >
            <Flame
              className={`h-3.5 w-3.5 ${
                isComplete ? "text-emerald-400" : "text-amber-400"
              }`}
            />
            <span>
              {isNarrationView
                ? "Termómetro de Avance · Narración:"
                : "Termómetro de Avance · DAM:"}
            </span>
            <span
              className={`rounded-full px-2 py-0.2 text-[10px] font-extrabold ${
                isComplete
                  ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40"
                  : "bg-slate-800 text-slate-200"
              }`}
            >
              {isNarrationView
                ? `${narrationProgress.completedCount}/${narrationProgress.totalCount} (${pct}%)`
                : `${damDetails.completedSections}/7 bloques · ${damDetails.completedSubitems}/${damDetails.totalSubitems} (${pct}%)`}
            </span>
            {showMilestones ? (
              <ChevronUp className="h-3.5 w-3.5 text-slate-400" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
            )}
          </button>

          {/* Compact Inline Thermometer Bar */}
          <div className="flex items-center gap-2">
            <div
              className="h-2 w-28 overflow-hidden rounded-full bg-slate-800 sm:w-40"
              title={`Avance ${isNarrationView ? "Etapa 2 (Narración)" : "Etapa 1 (DAM)"}: ${pct}% | Avance Global: ${overallPct}%`}
            >
              <div
                className={`h-full rounded-full transition-all duration-500 ${barGradient}`}
                style={{ width: `${Math.max(4, pct)}%` }}
              />
            </div>
          </div>

          {/* Quick Track Toggle between DAM & Narración */}
          <div className="inline-flex rounded-md border border-slate-700 bg-slate-950/60 p-0.5 text-[10px] font-semibold">
            <button
              type="button"
              onClick={() => setActiveTrack("dam")}
              className={`rounded px-1.5 py-0.5 transition ${
                !isNarrationView
                  ? "bg-slate-700 text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              DAM {damProgress.pct}%
            </button>
            <button
              type="button"
              onClick={() => setActiveTrack("narration")}
              className={`rounded px-1.5 py-0.5 transition ${
                isNarrationView
                  ? "bg-emerald-600/80 text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Narración {narrationProgress.pct}%
            </button>
          </div>

          {!isNarrationView && showMilestones && (
            <button
              type="button"
              onClick={() => setShowAllDam((v) => !v)}
              className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800/80 px-2 py-0.5 text-[10px] font-semibold text-slate-200 hover:bg-slate-700"
            >
              <ListChecks className="h-3 w-3 text-emerald-400" />
              {showAllDam ? "Vista compacta" : `Ver todos (${damDetails.totalSubitems})`}
            </button>
          )}
        </div>

        {isComplete ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300 ring-1 ring-emerald-400/40">
            <Sparkles className="h-3 w-3" />
            {isNarrationView
              ? currentStage >= 3
                ? "Narración completada ✓ — Avanzaste a Etapa 3: Clarificación y Agenda"
                : "Narración completa ✓ — Listo para Etapa 3: Clarificación y Agenda"
              : currentStage >= 2
                ? "DAM 1.1–1.7 completado ✓ — Avanzaste a Etapa 2: Narración"
                : "DAM 1.1–1.7 completo ✓ — Listo para acordar turno y narrar"}
          </span>
        ) : (
          <span className="text-[10px] text-slate-400">
            Detección automática al hablar · Etapa actual: {currentStage}/6
          </span>
        )}
      </div>

      {/* Collapsible Milestone Chips */}
      {showMilestones && (
        <div className="mt-2">
          {isNarrationView ? (
            <div className="flex flex-wrap gap-1.5">
              {NARRATION_MILESTONES.map((m) => {
                const done = narrationChecklist[m.key];
                return (
                  <span
                    key={m.key}
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-semibold transition-all ${
                      done
                        ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-200"
                        : "border-slate-700 bg-slate-800/70 text-slate-400"
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                    ) : (
                      <Circle className="h-3 w-3 text-slate-600" />
                    )}
                    {m.label}
                  </span>
                );
              })}
            </div>
          ) : (
            <div className="space-y-2">
              {/* 7 Main Blocks: 1.1 to 1.7 */}
              <div className="flex flex-wrap gap-1.5">
                {damDetails.sections.map((sec) => {
                  const isSelected =
                    !showAllDam && activeDamSection?.code === sec.code;
                  const stateClasses = sec.isComplete
                    ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-200"
                    : sec.doneCount > 0
                      ? "border-amber-400/50 bg-amber-500/15 text-amber-200"
                      : "border-slate-700 bg-slate-800/70 text-slate-300";

                  return (
                    <button
                      key={sec.code}
                      type="button"
                      onClick={() => {
                        setShowAllDam(false);
                        setManualSectionCode(sec.code);
                      }}
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-semibold transition-all hover:brightness-110 ${stateClasses} ${
                        isSelected
                          ? "ring-2 ring-emerald-400/80 ring-offset-1 ring-offset-slate-900"
                          : ""
                      }`}
                      title={`${sec.code} ${sec.title} (${sec.doneCount}/${sec.totalCount})`}
                    >
                      {sec.isComplete ? (
                        <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                      ) : (
                        <Circle
                          className={`h-3 w-3 ${
                            sec.doneCount > 0
                              ? "text-amber-400"
                              : "text-slate-500"
                          }`}
                        />
                      )}
                      <span>
                        {sec.code} {sec.shortTitle} · {sec.doneCount}/
                        {sec.totalCount}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Subitems Detail View */}
              {showAllDam ? (
                <div className="grid max-h-56 grid-cols-1 gap-2 overflow-y-auto rounded-md border border-slate-800 bg-slate-950/60 p-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {damDetails.sections.map((sec) => (
                    <div
                      key={sec.code}
                      className="rounded-md border border-slate-800/90 bg-slate-900/80 p-2"
                    >
                      <div className="mb-1 flex items-center justify-between text-[10px] font-bold text-slate-200">
                        <span>
                          {sec.code} {sec.title}
                        </span>
                        <span
                          className={
                            sec.isComplete
                              ? "text-emerald-400"
                              : sec.doneCount > 0
                                ? "text-amber-300"
                                : "text-slate-400"
                          }
                        >
                          {sec.doneCount}/{sec.totalCount}
                        </span>
                      </div>
                      <ul className="space-y-1">
                        {sec.items.map((item) => (
                          <li
                            key={item.key}
                            title={`Ejemplo modelo: "${item.example}"`}
                            className={`flex items-start gap-1.5 text-[10px] leading-snug ${
                              item.done ? "text-emerald-200" : "text-slate-400"
                            }`}
                          >
                            {item.done ? (
                              <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-emerald-400" />
                            ) : (
                              <Circle className="mt-0.5 h-3 w-3 shrink-0 text-slate-600" />
                            )}
                            <span>
                              <strong>{item.code}</strong> {item.label}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              ) : (
                activeDamSection && (
                  <div className="rounded-md border border-slate-800 bg-slate-950/60 px-2.5 py-2">
                    <div className="mb-1.5 flex items-center justify-between text-[10px] font-bold text-slate-200">
                      <span>
                        {activeDamSection.code} {activeDamSection.title}
                      </span>
                      <span className="text-slate-400">
                        {activeDamSection.doneCount}/
                        {activeDamSection.totalCount} subtemas cubiertos
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {activeDamSection.items.map((item) => (
                        <span
                          key={item.key}
                          title={`Ejemplo modelo: "${item.example}"`}
                          className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] ${
                            item.done
                              ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-200"
                              : "border-slate-700/80 bg-slate-900 text-slate-300"
                          }`}
                        >
                          {item.done ? (
                            <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-400" />
                          ) : (
                            <Circle className="h-3 w-3 shrink-0 text-slate-500" />
                          )}
                          <span>
                            <strong>{item.code}</strong> {item.label}
                          </span>
                        </span>
                      ))}
                    </div>
                  </div>
                )
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
