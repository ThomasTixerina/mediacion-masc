"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Check,
  Lock,
  Radio,
  Sparkles,
} from "lucide-react";
import {
  OFFICIAL_RUBRIC_CRITERIA,
  RUBRIC_SCORE_GUIDES,
} from "@/lib/rubric";
import {
  CAUCUS_GUIDE,
  CAUCUS_INTRO_RULES,
  MAGIC_QUESTIONS_BANK,
  MAGIC_QUESTIONS_ERRORS,
  STAGE_DEFINITIONS,
  getNextPendingSubitem,
  getStageProgress,
  normalizeStageChecklists,
  type StageNumber,
} from "@/lib/stageStructure";
import { loadActiveSession } from "@/lib/storage";
import type { MediationSessionRecord } from "@/types/mediation";

type GuideTab = "etapas" | "caucus" | "rubrica";

const SYNC_CHANNEL_NAME = "lgmasc_sim_sync";
const ACTIVE_SESSION_KEY = "lgmasc_sim_active_session_v1";

function personalizeTemplate(
  text: string,
  names?: { nameA: string; nameB: string } | null
): string {
  if (!names) return text;
  return text
    .replaceAll("[Nombre A]", names.nameA)
    .replaceAll("[Nombre B]", names.nameB)
    .replaceAll("[nombre]", names.nameA);
}

export default function GuiaPasoAPasoPage() {
  const [activeTab, setActiveTab] = useState<GuideTab>("etapas");
  const [selectedStage, setSelectedStage] = useState<StageNumber>(1);
  const [followLiveStage, setFollowLiveStage] = useState<boolean>(true);
  const [liveSession, setLiveSession] = useState<MediationSessionRecord | null>(
    null
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    const syncFromStorage = () => {
      const saved = loadActiveSession();
      if (saved && !saved.evaluation) {
        setLiveSession(saved);
      } else {
        setLiveSession(null);
      }
    };

    syncFromStorage();

    const handleStorage = (e: StorageEvent) => {
      if (e.key === ACTIVE_SESSION_KEY || e.key === null) {
        syncFromStorage();
      }
    };

    window.addEventListener("storage", handleStorage);

    let channel: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== "undefined") {
        channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
        channel.onmessage = (event) => {
          const payload = event.data as {
            type?: string;
            session?: MediationSessionRecord | null;
          };
          if (payload?.type === "SESSION_UPDATE") {
            const next = payload.session;
            if (next && !next.evaluation) {
              setLiveSession(next);
            } else {
              setLiveSession(null);
            }
          }
        };
      }
    } catch {
      // Ignore environments without BroadcastChannel support
    }

    return () => {
      window.removeEventListener("storage", handleStorage);
      if (channel) {
        try {
          channel.close();
        } catch {
          // Ignore close error
        }
      }
    };
  }, []);

  useEffect(() => {
    if (followLiveStage && liveSession?.currentStage) {
      const stage = Math.min(
        6,
        Math.max(1, Math.round(liveSession.currentStage))
      ) as StageNumber;
      setSelectedStage(stage);
    }
  }, [followLiveStage, liveSession?.currentStage]);

  const activeChecklists = useMemo(() => {
    if (!liveSession) return null;
    return normalizeStageChecklists(
      liveSession.stageChecklists,
      liveSession.damChecklist,
      liveSession.narrationChecklist
    );
  }, [liveSession]);

  const names = useMemo(() => {
    if (!liveSession) return null;
    return {
      nameA: liveSession.mediationCase.avatarA.nombre,
      nameB: liveSession.mediationCase.avatarB.nombre,
    };
  }, [liveSession]);

  const nextPending = useMemo(() => {
    if (!liveSession || !activeChecklists || !names) return null;
    return getNextPendingSubitem(
      liveSession.currentStage,
      activeChecklists,
      names
    );
  }, [liveSession, activeChecklists, names]);

  const currentStageDef =
    STAGE_DEFINITIONS.find((s) => s.stage === selectedStage) ??
    STAGE_DEFINITIONS[0];

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  return (
    <div className="min-h-screen bg-[#FBF9F6] text-[#1B1C1A]">
      {/* Top Bar */}
      <header className="bg-white">
        <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-[#D8F3EF] px-2.5 py-0.5 text-[11px] font-semibold text-[#004D47]">
                <BookOpen className="h-3.5 w-3.5" />
                Guía Paso a Paso · Examen Práctico PJNL (LGMASC)
              </div>
              <h1 className="mt-1.5 font-display text-lg font-semibold tracking-tight text-[#1B1C1A] sm:text-2xl">
                Apuntador Externo de Mediación (Etapas 1–6 + Caucus + Rúbrica)
              </h1>
            </div>

            {liveSession ? (
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#006A63]/25 bg-[#D8F3EF] px-3 py-2 text-xs text-[#004D47]">
                <Radio className="h-3.5 w-3.5 animate-pulse text-[#006A63]" />
                <div>
                  <p className="font-semibold text-[#004D47]">
                    Conectado en vivo con tu sala
                  </p>
                  <p className="text-[11px] text-[#004D47]/90">
                    Etapa {liveSession.currentStage}/6 ·{" "}
                    {liveSession.institutionMode === "privado"
                      ? "Centro Privado"
                      : "Centro Público PJNL"}{" "}
                    · {names?.nameA.split(" ")[0]} y{" "}
                    {names?.nameB.split(" ")[0]}
                  </p>
                </div>
                <label className="ml-2 flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#006A63]/20 bg-white px-2 py-1 text-[10px] font-semibold text-[#004D47]">
                  <input
                    type="checkbox"
                    checked={followLiveStage}
                    onChange={(e) => setFollowLiveStage(e.target.checked)}
                    className="h-3 w-3 accent-[#006A63]"
                  />
                  Seguir etapa
                </label>
              </div>
            ) : (
              <div className="rounded-xl border border-[#DFD9D4] bg-[#F5F3F0] px-3 py-2 text-xs text-[#55423D]">
                Modo preparación (sin sala activa). Cuando inicies una práctica,
                esta pestaña se sincronizará automáticamente.
              </div>
            )}
          </div>

        </div>
      </header>

      {/* Sticky compact tabs */}
      <div className="sticky top-0 z-20 border-b border-[#DFD9D4] bg-white/95 backdrop-blur-xs">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <nav className="-mx-1 flex gap-2 overflow-x-auto px-1 py-2.5">
            <button
              type="button"
              onClick={() => setActiveTab("etapas")}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                activeTab === "etapas"
                  ? "bg-[#5E1700] text-white"
                  : "border border-[#DFD9D4] bg-[#F5F3F0] text-[#55423D] hover:bg-[#EFEEEB] hover:text-[#1B1C1A]"
              }`}
            >
              <ClipboardCheck className="h-3.5 w-3.5" />
              Etapas 1 a 6 (1.1–6.7)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("caucus")}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                activeTab === "caucus"
                  ? "bg-[#00334F] text-white"
                  : "border border-[#DFD9D4] bg-[#F5F3F0] text-[#55423D] hover:bg-[#EFEEEB] hover:text-[#1B1C1A]"
              }`}
            >
              <Lock className="h-3.5 w-3.5" />
              Caucus &amp; Preguntas Mágicas
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("rubrica")}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                activeTab === "rubrica"
                  ? "bg-[#006A63] text-white"
                  : "border border-[#DFD9D4] bg-[#F5F3F0] text-[#55423D] hover:bg-[#EFEEEB] hover:text-[#1B1C1A]"
              }`}
            >
              <Award className="h-3.5 w-3.5" />
              Rúbrica PJNL (Cómo sacar 5)
            </button>
          </nav>
        </div>
      </div>

      <main className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6">
        {/* Highlighted Live Next Step */}
        {liveSession && nextPending && (
          <section className="rounded-2xl border border-[#006A63]/30 bg-[#D8F3EF]/85 p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#006A63] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    <Sparkles className="h-3 w-3" />
                    Siguiente paso recomendado ahora
                  </span>
                  <span className="rounded-full bg-white px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#004D47] ring-1 ring-[#006A63]/20">
                    {nextPending.code} ·{" "}
                    {nextPending.title.startsWith(`${nextPending.code} `)
                      ? nextPending.title.slice(nextPending.code.length + 1)
                      : nextPending.title}
                  </span>
                  {nextPending.isRequired && (
                    <span className="rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[10px] font-semibold text-[#78350F] uppercase">
                      Obligatorio para avanzar
                    </span>
                  )}
                </div>
                <p className="text-xs leading-relaxed text-[#004D47]">
                  {nextPending.label}
                </p>
                <div className="mt-2 rounded-xl border border-[#006A63]/20 bg-white p-3 text-xs italic leading-relaxed text-[#1B1C1A]">
                  &ldquo;{nextPending.example}&rdquo;
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleCopy("next-step", nextPending.example)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#006A63] px-3 py-2 text-xs font-bold text-white hover:bg-[#00524C]"
              >
                {copiedId === "next-step" ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Copiado
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copiar frase
                  </>
                )}
              </button>
            </div>
          </section>
        )}

        {/* TAB 1: ETAPAS 1 A 6 */}
        {activeTab === "etapas" && (
          <div className="space-y-4">
            {/* Stage Selector */}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
              {STAGE_DEFINITIONS.map((stage) => {
                const progress = activeChecklists
                  ? getStageProgress(stage.stage, activeChecklists)
                  : null;
                const isSelected = selectedStage === stage.stage;
                const isLiveCurrent = liveSession?.currentStage === stage.stage;

                return (
                  <button
                    key={stage.stage}
                    type="button"
                    onClick={() => {
                      setFollowLiveStage(false);
                      setSelectedStage(stage.stage);
                    }}
                    className={`flex flex-col items-start rounded-xl border p-3 text-left transition ${
                      isSelected
                        ? "border-[#5E1700] bg-[#5E1700] text-white shadow-sm"
                        : "border-[#DFD9D4] bg-white text-[#1B1C1A] hover:bg-[#FBF9F6]"
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-1">
                      <span className="text-xs font-extrabold">
                        Etapa {stage.stage}
                      </span>
                      {progress && (
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                            isSelected
                              ? "bg-white/15 text-[#D8F3EF]"
                              : progress.isComplete
                                ? "bg-[#D8F3EF] text-[#004D47]"
                                : "bg-[#F5F3F0] text-[#55423D]"
                          }`}
                        >
                          {progress.pct}%
                        </span>
                      )}
                    </div>
                    <span
                      className={`mt-1 line-clamp-1 text-[11px] font-medium ${
                        isSelected ? "text-[#FFDBD0]" : "text-[#55423D]"
                      }`}
                    >
                      {stage.shortTitle}
                    </span>
                    {isLiveCurrent && (
                      <span
                        className={`mt-1 text-[10px] font-bold ${
                          isSelected ? "text-[#D8F3EF]" : "text-[#004D47]"
                        }`}
                      >
                        ● En sala ahora
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Active Stage Detail */}
            <article className="rounded-2xl border border-[#DFD9D4] bg-white p-5 shadow-xs">
              <div className="border-b border-[#DFD9D4] pb-4">
                <h2 className="text-base font-extrabold text-[#1B1C1A]">
                  {currentStageDef.title}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#55423D]">
                  {currentStageDef.description}
                </p>
                <div className="mt-3 rounded-xl border border-[#B45309]/25 bg-[#FEF3C7] p-3">
                  <p className="mb-1 text-[11px] font-bold tracking-wide text-[#78350F] uppercase">
                    Reglas de oro para sacar 5
                  </p>
                  <ul className="list-inside list-disc space-y-1 text-xs text-amber-950">
                    {currentStageDef.goldenRules.map((rule, idx) => (
                      <li key={idx}>{rule}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-4 space-y-3">
                {currentStageDef.items.map((item) => {
                  const stageMap = activeChecklists
                    ? (activeChecklists[
                        `stage${selectedStage}` as keyof typeof activeChecklists
                      ] as Record<string, boolean>)
                    : null;
                  const done = Boolean(stageMap?.[item.key]);
                  const speech = personalizeTemplate(item.example, names);
                  const isNext = nextPending?.key === item.key;

                  return (
                    <div
                      key={item.key}
                      className={`rounded-xl border p-4 transition ${
                        done
                          ? "border-[#006A63]/20 bg-[#D8F3EF]/55"
                          : isNext
                            ? "border-[#006A63] bg-[#D8F3EF]/30 ring-1 ring-[#006A63]/25"
                            : "border-[#DFD9D4] bg-[#FBF9F6]/40"
                      }`}
                    >
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            {done ? (
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#006A63]" />
                            ) : (
                              <span className="inline-block h-4 w-4 shrink-0 rounded-full border-2 border-[#DFD9D4] bg-white" />
                            )}
                            <span className="rounded bg-[#5E1700] px-2 py-0.5 text-[11px] font-bold text-white">
                              {item.code}
                            </span>
                            <h3 className="text-xs font-bold text-[#1B1C1A]">
                              {item.title.startsWith(`${item.code} `)
                                ? item.title.slice(item.code.length + 1)
                                : item.title}
                            </h3>
                            {item.requiredForAdvance && (
                              <span className="rounded bg-[#FEF3C7] px-1.5 py-0.5 text-[10px] font-bold text-[#78350F] uppercase">
                                Obligatorio
                              </span>
                            )}
                            {done && (
                              <span className="rounded bg-[#D8F3EF] px-1.5 py-0.5 text-[10px] font-bold text-[#004D47]">
                                Cubierto
                              </span>
                            )}
                          </div>
                          <p className="text-xs leading-relaxed text-[#1B1C1A]">
                            {personalizeTemplate(item.label, names)}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleCopy(item.key, speech)}
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#DFD9D4] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#1B1C1A] hover:bg-[#F5F3F0]"
                        >
                          {copiedId === item.key ? (
                            <>
                              <Check className="h-3 w-3 text-[#006A63]" />
                              Copiado
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              Copiar speech
                            </>
                          )}
                        </button>
                      </div>

                      <div className="mt-2.5 rounded-lg border border-[#DFD9D4] bg-white px-3 py-2 text-xs italic leading-relaxed text-[#1B1C1A]">
                        &ldquo;{speech}&rdquo;
                      </div>
                    </div>
                  );
                })}
              </div>
            </article>
          </div>
        )}

        {/* TAB 2: CAUCUS & PREGUNTAS MÁGICAS */}
        {activeTab === "caucus" && (
          <div className="space-y-5">
            <section className="rounded-2xl border border-[#00334F]/20 bg-white p-5 shadow-xs">
              <h2 className="text-base font-extrabold text-[#1B1C1A]">
                1. Preguntas &ldquo;mágicas&rdquo; en mediación y caucus
              </h2>
              <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
                {CAUCUS_INTRO_RULES.map((rule) => (
                  <div
                    key={rule.code}
                    className="rounded-xl border border-[#00334F]/15 bg-[#E0EFF8]/50 p-3"
                  >
                    <p className="text-xs font-bold text-[#00334F]">
                      {rule.code} {rule.title}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#00334F]">
                      {rule.description}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-[#DFD9D4] bg-white p-5 shadow-xs">
              <h2 className="mb-3 text-base font-extrabold text-[#1B1C1A]">
                2–8. Banco de Preguntas Estratégicas por Categoría
              </h2>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {MAGIC_QUESTIONS_BANK.map((cat) => (
                  <div
                    key={cat.id}
                    className="rounded-xl border border-[#DFD9D4] bg-[#FBF9F6] p-4"
                  >
                    <h3 className="text-xs font-extrabold text-[#1B1C1A]">
                      {cat.sectionNumber}. {cat.title}
                    </h3>
                    <p className="mt-0.5 text-[11px] text-[#55423D]">
                      {cat.purpose}
                    </p>
                    <ul className="mt-3 space-y-2">
                      {cat.questions.map((q) => (
                        <li
                          key={q.code}
                          className="rounded-lg border border-[#DFD9D4] bg-white p-2.5 text-xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <span className="font-bold text-[#00334F]">
                                {q.code} {q.label}:
                              </span>{" "}
                              <span className="italic text-[#1B1C1A]">
                                &ldquo;{q.question}&rdquo;
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleCopy(q.code, q.question)}
                              className="shrink-0 rounded p-1 text-[#7A655F] hover:bg-[#F5F3F0] hover:text-[#1B1C1A]"
                              title="Copiar pregunta"
                            >
                              {copiedId === q.code ? (
                                <Check className="h-3.5 w-3.5 text-[#006A63]" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-[#BA1A1A]/25 bg-[#FFDAD6]/50 p-5">
              <div className="flex items-center gap-2 text-[#93000A]">
                <AlertTriangle className="h-4 w-4" />
                <h2 className="text-sm font-extrabold">
                  9. Errores que bajan desempeño
                </h2>
              </div>
              <ul className="mt-2 list-inside list-disc space-y-1 text-xs text-[#93000A]">
                {MAGIC_QUESTIONS_ERRORS.map((err, idx) => (
                  <li key={idx}>{err}</li>
                ))}
              </ul>
            </section>

            <section className="rounded-2xl border border-[#DFD9D4] bg-white p-5 shadow-xs">
              <h2 className="mb-1 text-base font-extrabold text-[#1B1C1A]">
                Anexo: Protocolo de Caucus / Sesión Privada (C.1–C.7)
              </h2>
              <p className="mb-4 text-xs text-[#55423D]">
                No es criterio propio en la rúbrica 2026: se evalúa
                transversalmente en Criterios 6, 16, 17, 18, 19 y 20.
              </p>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {CAUCUS_GUIDE.map((sec) => (
                  <div
                    key={sec.code}
                    className="rounded-xl border border-[#DFD9D4] bg-[#FBF9F6] p-4"
                  >
                    <h3 className="text-xs font-extrabold text-[#1B1C1A]">
                      {sec.code} · {sec.title}
                    </h3>
                    <ul className="mt-2 list-inside list-disc space-y-1 text-xs text-[#1B1C1A]">
                      {sec.points.map((pt, idx) => (
                        <li key={idx}>{pt}</li>
                      ))}
                    </ul>
                    {sec.script && (
                      <div className="mt-2.5 rounded-lg border border-[#00334F]/20 bg-white p-2.5 text-xs italic text-[#00334F]">
                        &ldquo;{sec.script}&rdquo;
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* TAB 3: RÚBRICA PJNL 20 CRITERIOS */}
        {activeTab === "rubrica" && (
          <div className="space-y-4">
            <section className="rounded-2xl border border-[#DFD9D4] bg-white p-5 shadow-xs">
              <h2 className="text-base font-extrabold text-[#1B1C1A]">
                Escala y Fórmulas Oficiales PJNL (Aprobación ≥ 80)
              </h2>
              <p className="mt-1 text-xs text-[#55423D]">
                Valores permitidos: <strong>0</strong> (No lo realiza) ·{" "}
                <strong>1</strong> (Deficiente) · <strong>4</strong> (Adecuado)
                · <strong>5</strong> (Excelente) · <strong>N/A</strong> (solo en
                Criterios 13, 14 y/o 15 si por tiempo no se alcanzó esa etapa).
              </p>
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4 text-xs">
                <div className="rounded-lg border border-[#DFD9D4] bg-[#FBF9F6] p-3">
                  <p className="font-bold text-[#1B1C1A]">Tipo A (20/20)</p>
                  <p className="text-[#55423D]">Total de puntos (base 100)</p>
                </div>
                <div className="rounded-lg border border-[#DFD9D4] bg-[#FBF9F6] p-3">
                  <p className="font-bold text-[#1B1C1A]">
                    Tipo B (13, 14 y 15 N/A)
                  </p>
                  <p className="text-[#55423D]">(Total × 100) ÷ 85</p>
                </div>
                <div className="rounded-lg border border-[#DFD9D4] bg-[#FBF9F6] p-3">
                  <p className="font-bold text-[#1B1C1A]">
                    Tipo C (14 y 15 N/A)
                  </p>
                  <p className="text-[#55423D]">(Total × 100) ÷ 90</p>
                </div>
                <div className="rounded-lg border border-[#DFD9D4] bg-[#FBF9F6] p-3">
                  <p className="font-bold text-[#1B1C1A]">Tipo D (15 N/A)</p>
                  <p className="text-[#55423D]">(Total × 100) ÷ 95</p>
                </div>
              </div>
            </section>

            <div className="space-y-3">
              {OFFICIAL_RUBRIC_CRITERIA.map((c) => {
                const guide = RUBRIC_SCORE_GUIDES[c.id];
                return (
                  <article
                    key={c.id}
                    className="rounded-2xl border border-[#DFD9D4] bg-white p-4 shadow-xs"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-[#5E1700] px-2 py-0.5 text-xs font-extrabold text-white">
                        #{c.id}
                      </span>
                      <h3 className="text-sm font-extrabold text-[#1B1C1A]">
                        {c.nombre}
                      </h3>
                      <span className="rounded bg-[#F5F3F0] px-2 py-0.5 text-[10px] font-bold text-[#55423D] uppercase">
                        {c.categoria}
                      </span>
                      {c.allowsNA && (
                        <span className="rounded bg-[#FEF3C7] px-2 py-0.5 text-[10px] font-bold text-[#78350F]">
                          Admite N/A
                        </span>
                      )}
                      {c.isSelfAssessed && (
                        <span className="rounded bg-[#E0EFF8] px-2 py-0.5 text-[10px] font-bold text-[#00334F]">
                          Autoevaluación editable
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#1B1C1A]">
                      {c.descripcion}
                    </p>
                    {guide && (
                      <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-3 text-[11px]">
                        <div className="rounded-lg border border-[#006A63]/20 bg-[#D8F3EF]/75 p-2.5">
                          <p className="font-bold text-[#004D47]">
                            5 · Excelente
                          </p>
                          <p className="mt-0.5 text-[#004D47]">
                            {guide.excelente}
                          </p>
                        </div>
                        <div className="rounded-lg border border-sky-200 bg-sky-50/70 p-2.5">
                          <p className="font-bold text-sky-900">
                            4 · Adecuado
                          </p>
                          <p className="mt-0.5 text-sky-950">
                            {guide.adecuado}
                          </p>
                        </div>
                        <div className="rounded-lg border border-red-200 bg-red-50/70 p-2.5">
                          <p className="font-bold text-red-900">
                            1 · Deficiente
                          </p>
                          <p className="mt-0.5 text-red-950">
                            {guide.deficiente}
                          </p>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
