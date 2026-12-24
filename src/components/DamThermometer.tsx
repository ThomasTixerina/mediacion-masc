"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  BookMarked,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Flame,
  HelpCircle,
  ListChecks,
  Lock,
  MessageSquareQuote,
  Sparkles,
} from "lucide-react";
import { getDamProgress, normalizeDamChecklist } from "@/lib/damStructure";
import {
  CAUCUS_GUIDE,
  MAGIC_QUESTIONS_BANK,
  STAGE_DEFINITIONS,
  getStageProgress,
  normalizeStageChecklists,
  type StageNumber,
} from "@/lib/stageStructure";
import type {
  CaucusMemory,
  DamChecklist,
  InstitutionMode,
  NarrationChecklist,
  StageChecklists,
} from "@/types/mediation";

interface DamThermometerProps {
  checklist: DamChecklist;
  narrationChecklist: NarrationChecklist;
  currentStage: number;
  stageChecklists?: StageChecklists;
  onSelectStage?: (stage: number) => void;
  institutionMode?: InstitutionMode;
  caucusMemory?: CaucusMemory;
  tutorMode?: boolean;
  defaultExpanded?: boolean;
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

type ActiveTab = StageNumber | "caucus";

function toStageNumber(value: number): StageNumber {
  if (value <= 1) return 1;
  if (value >= 6) return 6;
  return value as StageNumber;
}

export default function DamThermometer({
  checklist,
  narrationChecklist,
  currentStage,
  stageChecklists,
  onSelectStage,
  institutionMode,
  caucusMemory,
  tutorMode = true,
  defaultExpanded = true,
}: DamThermometerProps) {
  const [showMilestones, setShowMilestones] = useState(defaultExpanded);
  const [showAllDam, setShowAllDam] = useState(false);
  const [manualSectionCode, setManualSectionCode] = useState<string | null>(
    null
  );
  const [expandedItemKey, setExpandedItemKey] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>(
    toStageNumber(currentStage)
  );
  const [caucusSubTab, setCaucusSubTab] = useState<"guia" | "preguntas">(
    "guia"
  );

  // Auto-follow live room stage when it changes
  useEffect(() => {
    setActiveTab(toStageNumber(currentStage));
    setExpandedItemKey(null);
  }, [currentStage]);

  const normalizedChecklists = useMemo(
    () => normalizeStageChecklists(stageChecklists, checklist, narrationChecklist),
    [stageChecklists, checklist, narrationChecklist]
  );

  const stageProgressMap = useMemo(() => {
    const map = {} as Record<StageNumber, ReturnType<typeof getStageProgress>>;
    for (const def of STAGE_DEFINITIONS) {
      map[def.stage] = getStageProgress(def.stage, normalizedChecklists);
    }
    return map;
  }, [normalizedChecklists]);

  const overallTotals = useMemo(() => {
    let done = 0;
    let total = 0;
    for (const def of STAGE_DEFINITIONS) {
      done += stageProgressMap[def.stage].doneCount;
      total += stageProgressMap[def.stage].totalCount;
    }
    return {
      done,
      total,
      pct: total > 0 ? Math.round((done / total) * 100) : 0,
    };
  }, [stageProgressMap]);

  const damDetails = useMemo(
    () => getDamProgress(normalizedChecklists.stage1),
    [normalizedChecklists.stage1]
  );

  const isCaucusView = activeTab === "caucus";
  const viewedStage: StageNumber = isCaucusView
    ? toStageNumber(currentStage)
    : activeTab;
  const viewedStageDef =
    STAGE_DEFINITIONS.find((d) => d.stage === viewedStage) ??
    STAGE_DEFINITIONS[0];
  const viewedProgress = stageProgressMap[viewedStage];

  const firstIncompleteDamCode =
    damDetails.sections.find((s) => !s.isComplete)?.code ??
    damDetails.sections[0]?.code ??
    "1.1";
  const selectedDamSectionCode = manualSectionCode ?? firstIncompleteDamCode;
  const activeDamSection =
    damDetails.sections.find((s) => s.code === selectedDamSectionCode) ??
    damDetails.sections[0];

  const viewedStageChecklistMap = useMemo<Record<string, boolean>>(() => {
    switch (viewedStage) {
      case 1:
        return normalizedChecklists.stage1;
      case 2:
        return normalizedChecklists.stage2;
      case 3:
        return normalizedChecklists.stage3;
      case 4:
        return normalizedChecklists.stage4;
      case 5:
        return normalizedChecklists.stage5;
      case 6:
        return normalizedChecklists.stage6;
    }
  }, [viewedStage, normalizedChecklists]);

  const hasAnyCaucus = Boolean(
    caucusMemory?.avatarA.ocurrido || caucusMemory?.avatarB.ocurrido
  );

  const barGradient = viewedProgress.isComplete
    ? "bg-[#15803D]"
    : viewedProgress.pct >= 45
      ? "bg-[#006A63]"
      : "bg-[#5E1700]";

  return (
    <div className="rounded-xl border border-[#DFD9D4] bg-white p-3.5">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowMilestones((s) => !s)}
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-[#1B1C1A] uppercase hover:text-[#5E1700]"
          >
            <Flame
              className={`h-3.5 w-3.5 ${
                viewedProgress.isComplete ? "text-[#15803D]" : "text-[#5E1700]"
              }`}
            />
            <span>
              {isCaucusView
                ? "Caucus & Preguntas"
                : `E${viewedStage} · ${viewedStageDef.shortTitle}`}
            </span>
            {!isCaucusView && (
              <span
                className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${
                  viewedProgress.isComplete
                    ? "bg-[#DCFCE7] text-[#14532D]"
                    : "bg-[#F5F3F0] text-[#1B1C1A]"
                }`}
              >
                {viewedProgress.doneCount}/{viewedProgress.totalCount} ·{" "}
                {viewedProgress.pct}%
              </span>
            )}
            {showMilestones ? (
              <ChevronUp className="h-3.5 w-3.5 text-[#7A655F]" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 text-[#7A655F]" />
            )}
          </button>

          {!isCaucusView && (
            <div
              className="h-1.5 w-24 overflow-hidden rounded-full bg-[#EFEEEB] sm:w-28"
              title={`Etapa ${viewedStage}: ${viewedProgress.pct}% | Global 6 etapas: ${overallTotals.done}/${overallTotals.total} (${overallTotals.pct}%)`}
            >
              <div
                className={`h-full rounded-full transition-all duration-500 ${barGradient}`}
                style={{ width: `${Math.max(4, viewedProgress.pct)}%` }}
              />
            </div>
          )}

          <span className="rounded-full bg-[#F5F3F0] px-2 py-0.5 font-mono text-[10px] font-medium text-[#55423D] tabular-nums">
            Global {overallTotals.done}/{overallTotals.total} ({overallTotals.pct}%)
          </span>

          {institutionMode && (
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                institutionMode === "privado"
                  ? "bg-[#FEF3C7] text-[#78350F]"
                  : "bg-[#E0EFF8] text-[#00334F]"
              }`}
            >
              {institutionMode === "privado"
                ? "Centro Privado"
                : "Centro Público PJNL"}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isCaucusView && viewedStage === 1 && showMilestones && (
            <button
              type="button"
              onClick={() => setShowAllDam((v) => !v)}
              className="inline-flex items-center gap-1 rounded-md border border-[#DFD9D4] bg-[#F5F3F0] px-2 py-1 text-[10px] font-semibold text-[#1B1C1A] hover:bg-[#EFEEEB]"
            >
              <ListChecks className="h-3 w-3 text-[#006A63]" />
              {showAllDam
                ? "Vista compacta"
                : `Ver todos (${damDetails.totalSubitems})`}
            </button>
          )}

          {!isCaucusView &&
            onSelectStage &&
            viewedStage !== currentStage && (
              <button
                type="button"
                onClick={() => onSelectStage(viewedStage)}
                className="inline-flex items-center gap-1 rounded-md border border-[#5E1700]/30 bg-[#F9DCD4]/60 px-2 py-1 text-[10px] font-semibold text-[#5E1700] hover:bg-[#F9DCD4]"
              >
                Ir a Etapa {viewedStage}
              </button>
            )}

          {!isCaucusView && viewedProgress.isComplete ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[10px] font-semibold text-[#14532D]">
              <Sparkles className="h-3 w-3" />
              Etapa {viewedStage} completa
            </span>
          ) : (
            !isCaucusView &&
            viewedProgress.missingRequired.length > 0 && (
              <span
                className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-[10px] font-semibold text-[#78350F]"
                title={`Pendientes obligatorios: ${viewedProgress.missingRequired
                  .map((m) => m.code)
                  .join(", ")}`}
              >
                Obligatorios:{" "}
                {viewedProgress.missingRequired.map((m) => m.code).join(", ")}
              </span>
            )
          )}
        </div>
      </div>

      {/* Compact 6-Stage + Caucus & Preguntas Selector */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {STAGE_DEFINITIONS.map((def) => {
          const p = stageProgressMap[def.stage];
          const isSelected = activeTab === def.stage;
          const isLive = currentStage === def.stage;
          return (
            <button
              key={def.stage}
              type="button"
              onClick={() => {
                setActiveTab(def.stage);
                setShowMilestones(true);
                setExpandedItemKey(null);
              }}
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                isSelected
                  ? "border-[#5E1700] bg-[#5E1700] text-white"
                  : p.isComplete
                    ? "border-[#006A63]/30 bg-[#D8F3EF] text-[#004D47] hover:bg-[#BCEBE4]"
                    : "border-[#DFD9D4] bg-[#F5F3F0] text-[#55423D] hover:border-[#89726C] hover:text-[#1B1C1A]"
              }`}
              title={`${def.title}: ${p.doneCount}/${p.totalCount} (${p.pct}%)`}
            >
              {isLive && (
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isSelected ? "bg-[#FFDBD0]" : "bg-[#006A63]"
                  }`}
                  aria-label="Etapa actual"
                />
              )}
              <span>
                E{def.stage} · {def.shortTitle}
              </span>
              <span
                className={`rounded-full px-1.5 font-mono text-[10px] font-semibold tabular-nums ${
                  isSelected
                    ? "bg-white/20 text-white"
                    : p.isComplete
                      ? "bg-white/70 text-[#004D47]"
                      : "bg-white text-[#55423D]"
                }`}
              >
                {p.doneCount}/{p.totalCount}
              </span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => {
            setActiveTab("caucus");
            setShowMilestones(true);
          }}
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
            isCaucusView
              ? "border-[#00334F] bg-[#00334F] text-white"
              : "border-[#00334F]/25 bg-[#E0EFF8] text-[#00334F] hover:bg-[#CBE4F4]"
          }`}
        >
          <Lock className="h-3 w-3" />
          <span>Caucus & Preguntas</span>
          {hasAnyCaucus && (
            <span
              className={`rounded-full px-1.5 font-mono text-[10px] font-bold ${
                isCaucusView
                  ? "bg-white/20 text-white"
                  : "bg-[#00334F] text-white"
              }`}
            >
              {caucusMemory?.avatarA.ocurrido ? "A" : ""}
              {caucusMemory?.avatarA.ocurrido && caucusMemory?.avatarB.ocurrido
                ? "+"
                : ""}
              {caucusMemory?.avatarB.ocurrido ? "B" : ""}
            </span>
          )}
        </button>
      </div>

      {/* Expanded Content */}
      {showMilestones && (
        <div className="mt-3">
          {/* TAB: CAUCUS & PREGUNTAS MÁGICAS */}
          {isCaucusView ? (
            <div className="space-y-3 rounded-xl border border-[#00334F]/20 bg-[#FBF9F6] p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex rounded-lg border border-[#DFD9D4] bg-[#F5F3F0] p-0.5 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setCaucusSubTab("guia")}
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 transition ${
                      caucusSubTab === "guia"
                        ? "bg-[#00334F] text-white"
                        : "text-[#55423D] hover:text-[#1B1C1A]"
                    }`}
                  >
                    <BookMarked className="h-3 w-3" />
                    Guía Caucus (C.1–C.7)
                  </button>
                  <button
                    type="button"
                    onClick={() => setCaucusSubTab("preguntas")}
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 transition ${
                      caucusSubTab === "preguntas"
                        ? "bg-[#006A63] text-white"
                        : "text-[#55423D] hover:text-[#1B1C1A]"
                    }`}
                  >
                    <HelpCircle className="h-3 w-3" />
                    Preguntas Mágicas (2–8)
                  </button>
                </div>

                {caucusMemory && (
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                    <span
                      className={`rounded-full px-2 py-0.5 font-semibold ${
                        caucusMemory.avatarA.ocurrido
                          ? "bg-[#E0EFF8] text-[#00334F]"
                          : "bg-[#EFEEEB] text-[#55423D]"
                      }`}
                    >
                      Parte A:{" "}
                      {caucusMemory.avatarA.ocurrido
                        ? `${caucusMemory.avatarA.turnos} turnos`
                        : "Sin caucus"}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 font-semibold ${
                        caucusMemory.avatarB.ocurrido
                          ? "bg-[#E0EFF8] text-[#00334F]"
                          : "bg-[#EFEEEB] text-[#55423D]"
                      }`}
                    >
                      Parte B:{" "}
                      {caucusMemory.avatarB.ocurrido
                        ? `${caucusMemory.avatarB.turnos} turnos`
                        : "Sin caucus"}
                    </span>
                  </div>
                )}
              </div>

              {caucusSubTab === "guia" ? (
                <div className="grid max-h-[60vh] grid-cols-1 gap-2.5 overflow-y-auto pr-1">
                  {CAUCUS_GUIDE.map((sec) => (
                    <div
                      key={sec.code}
                      className="rounded-lg border border-[#DFD9D4] bg-white p-2.5 text-xs"
                    >
                      <p className="font-semibold text-[#00334F]">
                        {sec.code} {sec.title}
                      </p>
                      <ul className="mt-1 space-y-1 text-[11px] text-[#55423D]">
                        {sec.points.map((pt, idx) => (
                          <li key={idx} className="leading-snug">
                            • {pt}
                          </li>
                        ))}
                      </ul>
                      {tutorMode && sec.script && (
                        <p className="mt-2 rounded-lg border border-[#00334F]/15 bg-[#E0EFF8]/60 px-2.5 py-1.5 text-[11px] italic text-[#00334F]">
                          &ldquo;{sec.script}&rdquo;
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid max-h-[60vh] grid-cols-1 gap-2.5 overflow-y-auto pr-1">
                  {MAGIC_QUESTIONS_BANK.map((cat) => (
                    <div
                      key={cat.id}
                      className="rounded-lg border border-[#DFD9D4] bg-white p-2.5 text-xs"
                    >
                      <p className="font-semibold text-[#006A63]">
                        {cat.sectionNumber}. {cat.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#55423D]">
                        {cat.purpose}
                      </p>
                      <ul className="mt-2 space-y-1.5 text-[11px] text-[#1B1C1A]">
                        {cat.questions.map((q) => (
                          <li
                            key={q.code}
                            className="rounded-lg border border-[#DFD9D4]/70 bg-[#FBF9F6] px-2.5 py-1.5 leading-snug"
                          >
                            <span className="font-semibold text-[#5E1700]">
                              {q.code} {q.label}:
                            </span>{" "}
                            <span className="italic">
                              &ldquo;{q.question}&rdquo;
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : viewedStage === 1 ? (
            /* STAGE 1: DAM 1.1–1.7 */
            <div className="space-y-2.5">
              <div className="flex flex-wrap gap-1.5">
                {damDetails.sections.map((sec) => {
                  const isSelected =
                    !showAllDam && activeDamSection?.code === sec.code;
                  const stateClasses = sec.isComplete
                    ? "border-[#006A63]/30 bg-[#D8F3EF] text-[#004D47]"
                    : sec.doneCount > 0
                      ? "border-[#B45309]/30 bg-[#FEF3C7] text-[#78350F]"
                      : "border-[#DFD9D4] bg-[#F5F3F0] text-[#55423D]";

                  return (
                    <button
                      key={sec.code}
                      type="button"
                      onClick={() => {
                        setShowAllDam(false);
                        setManualSectionCode(sec.code);
                        setExpandedItemKey(null);
                      }}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${stateClasses} ${
                        isSelected ? "ring-2 ring-[#5E1700]/40" : ""
                      }`}
                      title={`${sec.code} ${sec.title} (${sec.doneCount}/${sec.totalCount})`}
                    >
                      {sec.isComplete ? (
                        <CheckCircle2 className="h-3 w-3 text-[#006A63]" />
                      ) : (
                        <Circle
                          className={`h-3 w-3 ${
                            sec.doneCount > 0
                              ? "text-[#B45309]"
                              : "text-[#7A655F]"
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

              {showAllDam ? (
                <div className="grid max-h-[60vh] grid-cols-1 gap-2.5 overflow-y-auto rounded-xl border border-[#DFD9D4] bg-[#FBF9F6] p-3">
                  {damDetails.sections.map((sec) => (
                    <div
                      key={sec.code}
                      className="rounded-lg border border-[#DFD9D4] bg-white p-2.5"
                    >
                      <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-[#1B1C1A]">
                        <span>
                          {sec.code} {sec.title}
                        </span>
                        <span
                          className={`font-mono text-[11px] tabular-nums ${
                            sec.isComplete
                              ? "text-[#15803D]"
                              : sec.doneCount > 0
                                ? "text-[#B45309]"
                                : "text-[#7A655F]"
                          }`}
                        >
                          {sec.doneCount}/{sec.totalCount}
                        </span>
                      </div>
                      <ul className="space-y-1.5">
                        {sec.items.map((item) => {
                          const isExpanded = expandedItemKey === item.key;
                          return (
                            <li key={item.key} className="text-[11px]">
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedItemKey(
                                    isExpanded ? null : item.key
                                  )
                                }
                                className={`flex w-full items-start gap-1.5 text-left leading-snug ${
                                  item.done
                                    ? "text-[#004D47]"
                                    : "text-[#55423D] hover:text-[#1B1C1A]"
                                }`}
                              >
                                {item.done ? (
                                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#006A63]" />
                                ) : (
                                  <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7A655F]" />
                                )}
                                <span className="flex-1">
                                  <strong className="font-semibold text-[#1B1C1A]">
                                    {item.code}
                                  </strong>{" "}
                                  {item.label}{" "}
                                  {item.requiredForAdvance && (
                                    <span className="ml-1 rounded-full bg-[#FEF3C7] px-1.5 py-0.5 text-[9px] font-semibold text-[#78350F]">
                                      Obligatorio
                                    </span>
                                  )}
                                </span>
                              </button>
                              {isExpanded && tutorMode && (
                                <p className="mt-1 ml-5 rounded-lg border border-[#006A63]/20 bg-[#D8F3EF]/60 px-2.5 py-1.5 italic text-[#004D47]">
                                  Speech modelo: &ldquo;{item.example}&rdquo;
                                </p>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))}
                </div>
              ) : (
                activeDamSection && (
                  <div className="rounded-xl border border-[#DFD9D4] bg-[#FBF9F6] p-3">
                    <div className="mb-2 flex items-center justify-between text-xs font-semibold text-[#1B1C1A]">
                      <span>
                        {activeDamSection.code} {activeDamSection.title}
                      </span>
                      <span className="font-mono text-[11px] font-normal text-[#55423D] tabular-nums">
                        {activeDamSection.doneCount}/
                        {activeDamSection.totalCount}
                        {tutorMode ? " · clic para speech" : ""}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {activeDamSection.items.map((item) => {
                        const isExpanded = expandedItemKey === item.key;
                        return (
                          <button
                            key={item.key}
                            type="button"
                            onClick={() =>
                              setExpandedItemKey(isExpanded ? null : item.key)
                            }
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-left text-[11px] transition ${
                              item.done
                                ? "border-[#006A63]/30 bg-[#D8F3EF] text-[#004D47]"
                                : "border-[#DFD9D4] bg-white text-[#55423D] hover:border-[#89726C]"
                            } ${isExpanded ? "ring-2 ring-[#006A63]/30" : ""}`}
                          >
                            {item.done ? (
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#006A63]" />
                            ) : (
                              <Circle className="h-3.5 w-3.5 shrink-0 text-[#7A655F]" />
                            )}
                            <span>
                              <strong className="text-[#1B1C1A]">
                                {item.code}
                              </strong>{" "}
                              {item.label}
                            </span>
                            {item.requiredForAdvance && (
                              <span className="ml-0.5 rounded-full bg-[#FEF3C7] px-1.5 py-0.5 text-[9px] font-semibold text-[#78350F]">
                                Oblig.
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                    {tutorMode &&
                      expandedItemKey &&
                      activeDamSection.items.some(
                        (i) => i.key === expandedItemKey
                      ) && (
                        <div className="mt-2.5 flex items-start gap-2 rounded-lg border border-[#006A63]/20 bg-[#D8F3EF] px-3 py-2 text-[11px] text-[#004D47]">
                          <MessageSquareQuote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#006A63]" />
                          <span>
                            <strong className="font-semibold">
                              Speech modelo:
                            </strong>{" "}
                            <span className="italic">
                              &ldquo;
                              {
                                activeDamSection.items.find(
                                  (i) => i.key === expandedItemKey
                                )?.example
                              }
                              &rdquo;
                            </span>
                          </span>
                        </div>
                      )}
                  </div>
                )
              )}
            </div>
          ) : (
            /* STAGES 2–6: UNIFIED STAGE_DEFINITIONS */
            <div className="space-y-2.5 rounded-xl border border-[#DFD9D4] bg-[#FBF9F6] p-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#1B1C1A]">
                  {viewedStageDef.title}
                </span>
                <span className="font-mono text-[11px] text-[#55423D] tabular-nums">
                  {viewedProgress.doneCount}/{viewedProgress.totalCount} (
                  {viewedProgress.pct}%)
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {viewedStageDef.items.map((item) => {
                  const done = Boolean(viewedStageChecklistMap[item.key]);
                  const isExpanded = expandedItemKey === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() =>
                        setExpandedItemKey(isExpanded ? null : item.key)
                      }
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-left text-[11px] font-medium transition ${
                        done
                          ? "border-[#006A63]/30 bg-[#D8F3EF] text-[#004D47]"
                          : "border-[#DFD9D4] bg-white text-[#55423D] hover:border-[#89726C]"
                      } ${isExpanded ? "ring-2 ring-[#006A63]/30" : ""}`}
                      title={item.label}
                    >
                      {done ? (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#006A63]" />
                      ) : (
                        <Circle className="h-3.5 w-3.5 shrink-0 text-[#7A655F]" />
                      )}
                      <span>
                        <strong className="text-[#1B1C1A]">{item.code}</strong>{" "}
                        {item.title}
                      </span>
                      {item.requiredForAdvance && (
                        <span className="ml-0.5 rounded-full bg-[#FEF3C7] px-1.5 py-0.5 text-[9px] font-semibold text-[#78350F]">
                          Oblig.
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {expandedItemKey &&
                (() => {
                  const selectedItem = viewedStageDef.items.find(
                    (i) => i.key === expandedItemKey
                  );
                  if (!selectedItem) return null;
                  return (
                    <div className="rounded-lg border border-[#DFD9D4] bg-white px-3 py-2 text-[11px] text-[#1B1C1A]">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <strong className="text-[#5E1700]">
                          {selectedItem.code} {selectedItem.title}
                        </strong>
                        {selectedItem.requiredForAdvance && (
                          <span className="rounded-full bg-[#FEF3C7] px-1.5 py-0.5 text-[9px] font-semibold text-[#78350F]">
                            Obligatorio para avanzar
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[#55423D]">
                        {selectedItem.label}
                      </p>
                      {tutorMode && (
                        <p className="mt-2 flex items-start gap-1.5 rounded-lg border border-[#006A63]/20 bg-[#D8F3EF] px-2.5 py-1.5 italic text-[#004D47]">
                          <MessageSquareQuote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#006A63]" />
                          <span>
                            <strong className="font-sans font-semibold not-italic">
                              Speech modelo:
                            </strong>{" "}
                            &ldquo;{selectedItem.example}&rdquo;
                          </span>
                        </p>
                      )}
                    </div>
                  );
                })()}

              {tutorMode && viewedStageDef.goldenRules.length > 0 && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[#DFD9D4] pt-2 text-[10px] text-[#55423D]">
                  <span className="font-semibold text-[#5E1700]">
                    Reglas clave E{viewedStage}:
                  </span>
                  {viewedStageDef.goldenRules.map((rule, i) => (
                    <span key={i}>• {rule}</span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
