"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Flame,
  Sparkles,
} from "lucide-react";
import type { DamChecklist } from "@/types/mediation";

interface DamThermometerProps {
  checklist: DamChecklist;
  currentStage: number;
}

export const DAM_MILESTONES: Array<{ key: keyof DamChecklist; label: string }> = [
  { key: "saludoYPresentacion", label: "Bienvenida y nombres" },
  { key: "voluntariedad", label: "Voluntariedad" },
  { key: "confidencialidad", label: "Confidencialidad" },
  { key: "rolYExperiencia", label: "Rol imparcial" },
  { key: "procesoYCosaJuzgada", label: "Proceso y Cosa Juzgada" },
  { key: "caucus", label: "Caucus equitativo" },
  { key: "reglasYCierreDam", label: "Reglas de convivencia" },
  { key: "solicitudYTurnoInicio", label: "Solicitud de mediación" },
];

export function getDamProgressPercent(checklist: DamChecklist): {
  completedCount: number;
  totalCount: number;
  pct: number;
  isComplete: boolean;
} {
  const completedCount = DAM_MILESTONES.filter((m) =>
    Boolean(checklist[m.key])
  ).length;
  const totalCount = DAM_MILESTONES.length;
  const pct = Math.round((completedCount / totalCount) * 100);
  const isComplete =
    pct === 100 ||
    (Boolean(checklist.solicitudYTurnoInicio) && completedCount >= 7);
  return { completedCount, totalCount, pct, isComplete };
}

export default function DamThermometer({
  checklist,
  currentStage,
}: DamThermometerProps) {
  const [showMilestones, setShowMilestones] = useState(true);
  const { completedCount, totalCount, pct, isComplete } =
    getDamProgressPercent(checklist);

  // Overall 6-stage thermometer progress:
  // Stage 1 fills 0%..16.7% based on DAM checklist; Stages 2..6 fill the rest cleanly
  const overallPct =
    currentStage <= 1
      ? Math.round((pct / 100) * (100 / 6))
      : Math.min(100, Math.round(((currentStage - 1) / 6) * 100 + (currentStage === 6 ? 17 : 8)));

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
            <span>Termómetro de Avance · DAM:</span>
            <span
              className={`rounded-full px-2 py-0.2 text-[10px] font-extrabold ${
                isComplete
                  ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40"
                  : "bg-slate-800 text-slate-200"
              }`}
            >
              {completedCount}/{totalCount} ({pct}%)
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
              className="h-2 w-32 overflow-hidden rounded-full bg-slate-800 sm:w-48"
              title={`Avance Etapa 1 (DAM): ${pct}% | Avance Global: ${overallPct}%`}
            >
              <div
                className={`h-full rounded-full transition-all duration-500 ${barGradient}`}
                style={{ width: `${Math.max(4, pct)}%` }}
              />
            </div>
          </div>
        </div>

        {isComplete ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300 ring-1 ring-emerald-400/40">
            <Sparkles className="h-3 w-3" />
            {currentStage >= 2
              ? "DAM completado ✓ — Avanzaste a Etapa 2: Narración"
              : "DAM completo ✓ — Listo para Etapa 2: Narración"}
          </span>
        ) : (
          <span className="text-[10px] text-slate-400">
            Detección automática al hablar · Etapa actual: {currentStage}/6
          </span>
        )}
      </div>

      {/* Collapsible DAM Milestone Chips */}
      {showMilestones && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {DAM_MILESTONES.map((m) => {
            const done = checklist[m.key];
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
      )}
    </div>
  );
}
