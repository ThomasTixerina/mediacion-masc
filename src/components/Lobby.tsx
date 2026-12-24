"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Brain,
  Building2,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Flame,
  GraduationCap,
  History,
  KeyRound,
  Landmark,
  Layers,
  Loader2,
  LogOut,
  Play,
  PlusCircle,
  Scale,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
} from "lucide-react";
import KnowledgeDrawer from "@/components/KnowledgeDrawer";
import ProceduralAvatar from "@/components/ProceduralAvatar";
import { calculateRubricScore } from "@/lib/rubric";
import {
  MEDIATION_STAGES,
  type Difficulty,
  type InitialStage,
  type InstitutionMode,
  type Materia,
  type MediationCase,
  type MediationSessionRecord,
  type StartSimulationParams,
} from "@/types/mediation";

interface LobbyProps {
  preloadedCases: MediationCase[];
  customCases: MediationCase[];
  pastSessions: MediationSessionRecord[];
  activeSession: MediationSessionRecord | null;
  hasApiKey: boolean | null;
  hasSupabaseConfig?: boolean | null;
  userEmail?: string | null;
  onSignOut?: () => void;
  onStartSimulation: (params: StartSimulationParams) => void;
  onResumeActiveSession: () => void;
  onDiscardActiveSession: () => void;
  onOpenHistory: () => void;
  onOpenPastEvaluation: (session: MediationSessionRecord) => void;
  onCustomCaseCreated: (created: MediationCase) => void;
  onDeleteCustomCase: (caseId: string) => void;
}

const MATERIAS: Materia[] = [
  "Familiar",
  "Mercantil",
  "Civil",
  "Vecinal",
  "Escolar",
  "Administrativa",
];

const DURATIONS: (20 | 40 | 60)[] = [20, 40, 60];

export default function Lobby({
  preloadedCases,
  customCases,
  pastSessions,
  activeSession,
  hasApiKey,
  hasSupabaseConfig,
  userEmail,
  onSignOut,
  onStartSimulation,
  onResumeActiveSession,
  onDiscardActiveSession,
  onOpenHistory,
  onOpenPastEvaluation,
  onCustomCaseCreated,
  onDeleteCustomCase,
}: LobbyProps) {
  const [difficulty, setDifficulty] = useState<Difficulty>("estandar");
  const [durationMinutes, setDurationMinutes] = useState<20 | 40 | 60>(40);
  const [tutorMode, setTutorMode] = useState<boolean>(true);
  const [institutionMode, setInstitutionMode] =
    useState<InstitutionMode>("publico");
  const [initialStage, setInitialStage] = useState<InitialStage>(1);
  const [noAgreementScenario, setNoAgreementScenario] =
    useState<boolean>(false);

  const [rawCaseText, setRawCaseText] = useState("");
  const [customMateria, setCustomMateria] = useState<Materia>("Civil");
  const [isGenerating, setIsGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [showKnowledgeDrawer, setShowKnowledgeDrawer] = useState(false);
  const [showAdvancedConfig, setShowAdvancedConfig] = useState(false);

  const allCases = [...customCases, ...preloadedCases];
  const evaluatedCount = pastSessions.filter((s) => Boolean(s.evaluation)).length;

  const handleGenerateCustomCase = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenError(null);
    if (rawCaseText.trim().length < 10) {
      setGenError(
        "Describe el conflicto con al menos 10 caracteres (quiénes participan y cuál es la controversia)."
      );
      return;
    }

    setIsGenerating(true);
    try {
      const res = await fetch("/api/generate-case", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rawCaseText: rawCaseText.trim(),
          materia: customMateria,
          difficulty,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setGenError(
          data.error || "No fue posible generar el caso en este momento."
        );
        return;
      }

      const generated: MediationCase = data.case;
      onCustomCaseCreated(generated);
      setRawCaseText("");
      onStartSimulation({
        mediationCase: generated,
        difficulty,
        durationMinutes,
        tutorMode,
        initialStage,
        institutionMode,
        noAgreementScenario,
      });
    } catch {
      setGenError(
        "Error de conexión al generar el caso. Verifica que el servidor esté en ejecución."
      );
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FBF9F6]">
      {/* Calm Institutional Editorial Header */}
      <header className="border-b border-[#DFD9D4] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#006A63]/20 bg-[#D8F3EF] px-3 py-1 text-xs font-semibold text-[#004D47]">
                <Scale className="h-3.5 w-3.5" />
                MASC México · LGMASC
              </div>
              <h1 className="mt-3 font-display text-2xl font-semibold tracking-tight text-[#1B1C1A] sm:text-3xl">
                Simulador de Entrenamiento en Mediación
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-[#55423D]">
                Practica sesiones por voz con dos partes simuladas, Caucus, Rotafolio Digital, Convenio y evaluación con la{" "}
                <strong className="font-semibold text-[#1B1C1A]">
                  Rúbrica Oficial de 20 Criterios
                </strong>
                .
              </p>
            </div>

            <div className="grid w-full shrink-0 grid-cols-3 gap-2 text-center lg:w-auto">
              <div className="rounded-xl border border-[#DFD9D4] bg-[#FBF9F6] px-4 py-2">
                <div className="font-mono text-lg font-semibold text-[#5E1700] tabular-nums">
                  20
                </div>
                <div className="text-[11px] font-medium text-[#55423D]">
                  Criterios
                </div>
              </div>
              <div className="rounded-xl border border-[#DFD9D4] bg-[#FBF9F6] px-4 py-2">
                <div className="font-mono text-lg font-semibold text-[#5E1700] tabular-nums">
                  6
                </div>
                <div className="text-[11px] font-medium text-[#55423D]">
                  Etapas
                </div>
              </div>
              <div className="rounded-xl border border-[#DFD9D4] bg-[#FBF9F6] px-4 py-2">
                <div className="font-mono text-lg font-semibold text-[#006A63] tabular-nums">
                  ≥80
                </div>
                <div className="text-[11px] font-medium text-[#55423D]">
                  Aprobación
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-2 border-t border-[#EFEAE4] pt-3.5 sm:flex-row sm:items-center sm:justify-end">
            <div className="grid grid-cols-2 items-center gap-2 sm:flex sm:flex-wrap sm:justify-end">
              {userEmail && (
                <div className="col-span-2 inline-flex items-center justify-between gap-2 rounded-lg border border-[#DFD9D4] bg-[#F5F3F0] px-3 py-1.5 text-xs text-[#1B1C1A] sm:justify-start">
                  <span className="flex min-w-0 items-center gap-2">
                    <UserCheck className="h-3.5 w-3.5 shrink-0 text-[#006A63]" />
                    <span className="truncate">{userEmail}</span>
                  </span>
                  {onSignOut && (
                    <button
                      type="button"
                      onClick={onSignOut}
                      className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#DFD9D4] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#55423D] transition hover:text-[#1B1C1A]"
                    >
                      <LogOut className="h-3 w-3" />
                      Salir
                    </button>
                  )}
                </div>
              )}
              {!userEmail && hasSupabaseConfig === false && (
                <Link
                  href="/login"
                  className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#B45309]/30 bg-[#FEF3C7] px-3 py-1.5 text-[11px] font-semibold text-[#78350F] hover:bg-[#FDE68A]/70"
                  title="Supabase Auth listo · configura NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY en .env.local para activar el login"
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  Auth pendiente
                </Link>
              )}
              <a
                href="/guia"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#DFD9D4] bg-[#F5F3F0] px-3 py-2 text-xs font-semibold text-[#1B1C1A] transition hover:bg-[#EFEEEB]"
              >
                <BookOpen className="h-3.5 w-3.5 text-[#006A63]" />
                Guía Paso a Paso
                <ExternalLink className="h-3 w-3 text-[#55423D]" />
              </a>
              <button
                type="button"
                onClick={() => setShowKnowledgeDrawer(true)}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#DFD9D4] bg-[#F5F3F0] px-3 py-2 text-xs font-semibold text-[#1B1C1A] transition hover:bg-[#EFEEEB]"
              >
                <Brain className="h-3.5 w-3.5 text-[#00334F]" />
                Base RAG
              </button>
              <button
                type="button"
                onClick={onOpenHistory}
                className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#006A63]/30 bg-[#D8F3EF] px-3 py-2 text-xs font-semibold text-[#004D47] transition hover:bg-[#BCEBE4]"
              >
                <BarChart3 className="h-3.5 w-3.5" />
                Historial ({evaluatedCount})
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* Missing GEMINI_API_KEY Alert */}
        {hasApiKey === false && (
          <div className="rounded-xl border border-[#B45309]/30 bg-[#FEF3C7] p-4">
            <div className="flex items-start gap-3">
              <KeyRound className="mt-0.5 h-5 w-5 shrink-0 text-[#B45309]" />
              <div className="text-xs leading-relaxed text-[#78350F]">
                <p className="font-bold">
                  Falta configurar <code>GEMINI_API_KEY</code> en el servidor
                </p>
                <p className="mt-1">
                  Puedes explorar la interfaz y revisar los casos, pero para ejecutar los turnos en vivo de los avatares, generar casos libres o emitir la boleta de evaluación necesitas crear{" "}
                  <code className="rounded bg-white/70 px-1.5 py-0.5 font-mono font-semibold">
                    .env.local
                  </code>{" "}
                  basado en{" "}
                  <code className="rounded bg-white/70 px-1.5 py-0.5 font-mono font-semibold">
                    .env.example
                  </code>{" "}
                  con tu clave de Google AI Studio (<code>GEMINI_API_KEY=tu_clave</code>) y reiniciar el servidor.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Active Session Resume Banner (only for unfinished sessions) */}
        {activeSession && !activeSession.evaluation && (
          <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-[#006A63]/30 bg-[#D8F3EF]/70 p-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <Play className="mt-0.5 h-5 w-5 shrink-0 text-[#006A63]" />
              <div>
                <p className="text-[11px] font-bold tracking-wide text-[#004D47] uppercase">
                  Sesión en curso (sin finalizar)
                </p>
                <p className="font-display text-base font-semibold text-[#1B1C1A]">
                  {activeSession.mediationCase.titulo}
                </p>
                <p className="text-xs text-[#55423D]">
                  <span className="font-mono tabular-nums">
                    {activeSession.messages.length}
                  </span>{" "}
                  intervenciones · Etapa{" "}
                  <span className="font-mono tabular-nums">
                    {activeSession.currentStage}/6
                  </span>{" "}
                  ·{" "}
                  {activeSession.institutionMode === "privado"
                    ? "Privado"
                    : "Público PJNL"}{" "}
                  ·{" "}
                  {activeSession.difficulty === "gauntlet"
                    ? "Gauntlet"
                    : "Estándar"}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={onDiscardActiveSession}
                className="rounded-lg border border-[#DFD9D4] bg-white px-3 py-2 text-xs font-semibold text-[#55423D] hover:bg-[#F5F3F0]"
              >
                Descartar
              </button>
              <button
                type="button"
                onClick={onResumeActiveSession}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#006A63] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#00524C]"
              >
                <Play className="h-3.5 w-3.5" />
                Reanudar Sala
              </button>
            </div>
          </div>
        )}

        {/* Session Configuration Bar — Decluttered 2-tier layout */}
        <section className="rounded-2xl border border-[#DFD9D4] bg-white p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-[#1B1C1A]">
                1. Configura tu sesión
              </h2>
              <p className="text-xs text-[#55423D]">
                Elige modalidad, duración y modo tutor antes de seleccionar un caso.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAdvancedConfig((v) => !v)}
              className="inline-flex items-center gap-2 rounded-lg border border-[#DFD9D4] bg-[#F5F3F0] px-3 py-1.5 text-xs font-semibold text-[#1B1C1A] transition hover:bg-[#EFEEEB]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#55423D]" />
              <span>Configuración avanzada</span>
              <span className="rounded-full bg-white px-2 py-0.5 font-mono text-[10px] font-medium text-[#55423D] ring-1 ring-[#DFD9D4]">
                {institutionMode === "publico" ? "Público" : "Privado"} · Inicia en Etapa {initialStage}
                {noAgreementScenario ? " · Difícil" : ""}
              </span>
              {showAdvancedConfig ? (
                <ChevronUp className="h-3.5 w-3.5 text-[#55423D]" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5 text-[#55423D]" />
              )}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {/* Difficulty Mode */}
            <div className="rounded-xl border border-[#DFD9D4] bg-[#FBF9F6] p-3.5">
              <span className="mb-2 block text-[11px] font-semibold tracking-wide text-[#55423D] uppercase">
                Modalidad de simulación
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setDifficulty("estandar")}
                  className={`flex flex-col items-start rounded-lg border p-2.5 text-left transition ${
                    difficulty === "estandar"
                      ? "border-[#5E1700] bg-[#5E1700] text-white"
                      : "border-[#DFD9D4] bg-white text-[#1B1C1A] hover:bg-[#F5F3F0]"
                  }`}
                >
                  <span className="flex items-center gap-1.5 text-xs font-semibold">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Estándar
                  </span>
                  <span
                    className={`mt-1 text-[11px] ${
                      difficulty === "estandar"
                        ? "text-[#FFDBD0]"
                        : "text-[#55423D]"
                    }`}
                  >
                    Guiada con pista si hay silencio
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setDifficulty("gauntlet")}
                  className={`flex flex-col items-start rounded-lg border p-2.5 text-left transition ${
                    difficulty === "gauntlet"
                      ? "border-[#B45309] bg-[#B45309] text-white"
                      : "border-[#DFD9D4] bg-white text-[#1B1C1A] hover:bg-[#FEF3C7]/60"
                  }`}
                >
                  <span className="flex items-center gap-1.5 text-xs font-semibold">
                    <Flame className="h-3.5 w-3.5" />
                    Gauntlet
                  </span>
                  <span
                    className={`mt-1 text-[11px] ${
                      difficulty === "gauntlet"
                        ? "text-[#FEF3C7]"
                        : "text-[#55423D]"
                    }`}
                  >
                    Interrupciones y retos reales
                  </span>
                </button>
              </div>
            </div>

            {/* Duration */}
            <div className="rounded-xl border border-[#DFD9D4] bg-[#FBF9F6] p-3.5">
              <span className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-[#55423D] uppercase">
                <Clock className="h-3.5 w-3.5" />
                Cronómetro de sesión
              </span>
              <div className="grid grid-cols-3 gap-2">
                {DURATIONS.map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setDurationMinutes(mins)}
                    className={`rounded-lg border py-3 text-center font-mono text-xs font-semibold tabular-nums transition ${
                      durationMinutes === mins
                        ? "border-[#006A63] bg-[#006A63] text-white"
                        : "border-[#DFD9D4] bg-white text-[#1B1C1A] hover:bg-[#F5F3F0]"
                    }`}
                  >
                    {mins} min
                  </button>
                ))}
              </div>
            </div>

            {/* Tutor Mode */}
            <div className="rounded-xl border border-[#DFD9D4] bg-[#FBF9F6] p-3.5">
              <span className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-[#55423D] uppercase">
                <GraduationCap className="h-3.5 w-3.5" />
                Modo tutor (pistas en vivo)
              </span>
              <div className="flex items-center justify-between gap-3 rounded-lg border border-[#DFD9D4] bg-white p-2.5">
                <div className="text-xs">
                  <p className="font-semibold text-[#1B1C1A]">
                    {tutorMode ? "Práctica guiada activa" : "Modo examen real"}
                  </p>
                  <p className="text-[11px] text-[#55423D]">
                    {tutorMode
                      ? "Sugerencias técnicas tras cada turno"
                      : "Sin pistas en vivo ni guía rápida"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setTutorMode((v) => !v)}
                  role="switch"
                  aria-checked={tutorMode}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors ${
                    tutorMode ? "bg-[#006A63]" : "bg-[#DFD9D4]"
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 translate-y-0.5 rounded-full bg-white shadow-xs transition-transform ${
                      tutorMode ? "translate-x-5.5" : "translate-x-0.5"
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>

          {/* Collapsible Advanced Exam Options */}
          {showAdvancedConfig && (
            <div className="mt-4 space-y-4 border-t border-[#DFD9D4] pt-4">
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {/* Institution Mode */}
                <div className="rounded-xl border border-[#DFD9D4] bg-[#FBF9F6] p-3.5">
                  <span className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-[#55423D] uppercase">
                    <Landmark className="h-3.5 w-3.5" />
                    Modalidad institucional
                  </span>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setInstitutionMode("publico")}
                      className={`flex flex-col items-start rounded-lg border p-2.5 text-left transition ${
                        institutionMode === "publico"
                          ? "border-[#5E1700] bg-[#5E1700] text-white"
                          : "border-[#DFD9D4] bg-white text-[#1B1C1A] hover:bg-[#F5F3F0]"
                      }`}
                    >
                      <span className="flex items-center gap-1.5 text-xs font-semibold">
                        <Landmark className="h-3.5 w-3.5 shrink-0" />
                        Centro Público (PJNL)
                      </span>
                      <span
                        className={`mt-1 text-[11px] ${
                          institutionMode === "publico"
                            ? "text-[#FFDBD0]"
                            : "text-[#55423D]"
                        }`}
                      >
                        Gratuito conforme a LGMASC
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setInstitutionMode("privado")}
                      className={`flex flex-col items-start rounded-lg border p-2.5 text-left transition ${
                        institutionMode === "privado"
                          ? "border-[#00334F] bg-[#00334F] text-white"
                          : "border-[#DFD9D4] bg-white text-[#1B1C1A] hover:bg-[#E0EFF8]/60"
                      }`}
                    >
                      <span className="flex items-center gap-1.5 text-xs font-semibold">
                        <Building2 className="h-3.5 w-3.5 shrink-0" />
                        Centro Privado (Art. 97)
                      </span>
                      <span
                        className={`mt-1 text-[11px] ${
                          institutionMode === "privado"
                            ? "text-[#E0EFF8]"
                            : "text-[#55423D]"
                        }`}
                      >
                        Honorarios y validación NNA
                      </span>
                    </button>
                  </div>
                </div>

                {/* Difficult / No Agreement Scenario Toggle */}
                <div className="rounded-xl border border-[#DFD9D4] bg-[#FBF9F6] p-3.5">
                  <span className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-[#55423D] uppercase">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Escenario de cierre avanzado
                  </span>
                  <div className="flex items-center justify-between gap-3 rounded-lg border border-[#DFD9D4] bg-white p-2.5">
                    <div className="text-xs">
                      <p className="font-semibold text-[#1B1C1A]">
                        Escenario difícil / Sin acuerdo (6.7)
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#55423D]">
                        Estrecha la ZOPA en Etapas 5–6 para practicar acuerdo parcial o cierre sin acuerdo.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setNoAgreementScenario((v) => !v)}
                      role="switch"
                      aria-checked={noAgreementScenario}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors ${
                        noAgreementScenario ? "bg-[#B45309]" : "bg-[#DFD9D4]"
                      }`}
                    >
                      <span
                        className={`inline-block h-5 w-5 translate-y-0.5 rounded-full bg-white shadow-xs transition-transform ${
                          noAgreementScenario ? "translate-x-5.5" : "translate-x-0.5"
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </div>

              {/* Starting Stage Selector (1–6) */}
              <div className="rounded-xl border border-[#DFD9D4] bg-[#FBF9F6] p-3.5">
                <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-center">
                  <span className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-[#55423D] uppercase">
                    <Layers className="h-3.5 w-3.5" />
                    Etapa de inicio (1 a 6)
                  </span>
                  <span className="text-[11px] text-[#55423D]">
                    Inicia completa o entra directo a practicar una etapa
                  </span>
                </div>
                <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                  {MEDIATION_STAGES.map((stage) => {
                    const isSelected = initialStage === stage.id;
                    return (
                      <button
                        key={stage.id}
                        type="button"
                        onClick={() => setInitialStage(stage.id as InitialStage)}
                        className={`rounded-lg border px-2.5 py-2 text-left text-xs font-semibold transition ${
                          isSelected
                            ? stage.id === 1
                              ? "border-[#5E1700] bg-[#5E1700] text-white"
                              : "border-[#006A63] bg-[#006A63] text-white"
                            : "border-[#DFD9D4] bg-white text-[#1B1C1A] hover:bg-[#F5F3F0]"
                        }`}
                      >
                        {stage.label}
                      </button>
                    );
                  })}
                </div>
                {initialStage > 1 && (
                  <p className="mt-2.5 rounded-lg border border-[#006A63]/20 bg-[#D8F3EF] px-3 py-1.5 text-[11px] text-[#004D47]">
                    Práctica enfocada: el contexto previo se precarga y las etapas saltadas reciben 4 automático en la boleta de 20 criterios.
                  </p>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Cases Grid */}
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#1B1C1A]">
              <BookOpen className="h-4 w-4 text-[#006A63]" />
              2. Selecciona un caso (Contexto México)
            </h2>
            <span className="font-mono text-xs text-[#55423D] tabular-nums">
              {allCases.length} disponibles
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {allCases.map((item) => (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-[#DFD9D4] bg-white p-5 transition hover:border-[#89726C]/60"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full bg-[#D8F3EF] px-2.5 py-0.5 text-[11px] font-semibold text-[#004D47]">
                        {item.materia}
                      </span>
                      {item.involucraNNA && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-[11px] font-semibold text-[#78350F]">
                          <AlertTriangle className="h-3 w-3" />
                          NNA
                        </span>
                      )}
                      {item.isCustom && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#E0EFF8] px-2.5 py-0.5 text-[11px] font-semibold text-[#00334F]">
                          <Sparkles className="h-3 w-3" />
                          IA
                        </span>
                      )}
                    </div>
                    {item.isCustom && (
                      <button
                        type="button"
                        onClick={() => onDeleteCustomCase(item.id)}
                        className="text-[#7A655F] hover:text-[#BA1A1A]"
                        title="Eliminar caso personalizado"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  <h3 className="mt-3 font-display text-lg font-semibold leading-snug text-[#1B1C1A]">
                    {item.titulo}
                  </h3>
                  <p className="mt-2 line-clamp-4 min-h-[4.9rem] text-xs leading-relaxed text-[#55423D]">
                    {item.resumenPublico}
                  </p>

                  <div className="mt-3 rounded-xl border border-[#DFD9D4]/70 bg-[#F5F3F0] p-2.5 text-xs text-[#1B1C1A]">
                    <div className="mb-2 flex items-center gap-1.5 font-semibold text-[#55423D]">
                      <Users className="h-3.5 w-3.5" />
                      Intervinientes
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <ProceduralAvatar
                          seed={`${item.id}:avatarA:${item.avatarA.nombre}`}
                          role="avatarA"
                          genero={item.avatarA.genero}
                          edad={item.avatarA.edad}
                          emocion={item.avatarA.emocionInicial}
                          estres={item.avatarA.estresInicial}
                          size="sm"
                          alt={`Avatar de ${item.avatarA.nombre}`}
                        />
                        <p className="min-w-0 flex-1 truncate text-[11px] text-[#55423D]">
                          <strong className="text-[#1B1C1A]">A:</strong>{" "}
                          {item.avatarA.nombre}{" "}
                          <span className="text-[#89726C]">
                            ({item.avatarA.ocupacion})
                          </span>
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <ProceduralAvatar
                          seed={`${item.id}:avatarB:${item.avatarB.nombre}`}
                          role="avatarB"
                          genero={item.avatarB.genero}
                          edad={item.avatarB.edad}
                          emocion={item.avatarB.emocionInicial}
                          estres={item.avatarB.estresInicial}
                          size="sm"
                          alt={`Avatar de ${item.avatarB.nombre}`}
                        />
                        <p className="min-w-0 flex-1 truncate text-[11px] text-[#55423D]">
                          <strong className="text-[#1B1C1A]">B:</strong>{" "}
                          {item.avatarB.nombre}{" "}
                          <span className="text-[#89726C]">
                            ({item.avatarB.ocupacion})
                          </span>
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onStartSimulation({
                      mediationCase: item,
                      difficulty,
                      durationMinutes,
                      tutorMode,
                      initialStage,
                      institutionMode,
                      noAgreementScenario,
                    })
                  }
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#5E1700] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#7C2D12]"
                >
                  <Play className="h-3.5 w-3.5" />
                  {initialStage > 1
                    ? `Entrar a Etapa ${initialStage} (${
                        MEDIATION_STAGES.find((s) => s.id === initialStage)
                          ?.short ?? ""
                      })`
                    : "Entrar a Sala de Mediación"}
                </button>
              </article>
            ))}
          </div>
        </section>

        {/* AI Custom Case Generator + Past Sessions */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Custom Case Creator */}
          <section className="rounded-2xl border border-[#DFD9D4] bg-white p-5 lg:col-span-7">
            <div className="flex items-center gap-2.5">
              <PlusCircle className="h-5 w-5 text-[#006A63]" />
              <div>
                <h2 className="font-display text-base font-semibold text-[#1B1C1A]">
                  3. Creador de caso libre con IA
                </h2>
                <p className="text-xs text-[#55423D]">
                  Describe cualquier controversia anonimizada y la IA construirá perfiles, intereses ocultos y ZOPA.
                </p>
              </div>
            </div>

            <form onSubmit={handleGenerateCustomCase} className="mt-4 space-y-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1B1C1A]">
                  Materia del conflicto
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {MATERIAS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setCustomMateria(m)}
                      className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                        customMateria === m
                          ? "border-[#006A63] bg-[#006A63] text-white"
                          : "border-[#DFD9D4] bg-[#F5F3F0] text-[#55423D] hover:bg-[#EFEEEB] hover:text-[#1B1C1A]"
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1B1C1A]">
                  Describe brevemente la controversia
                </label>
                <textarea
                  rows={4}
                  value={rawCaseText}
                  onChange={(e) => setRawCaseText(e.target.value)}
                  placeholder="Ej.: Dos hermanos heredaron una casa en Guadalajara. Uno quiere venderla ya porque tiene deudas médicas y el otro vive ahí con su familia y no quiere salirse..."
                  className="w-full rounded-xl border border-[#DFD9D4] bg-[#FBF9F6] p-3 text-base text-[#1B1C1A] sm:text-xs placeholder:text-[#7A655F] focus:border-[#006A63] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#006A63]/15"
                />
              </div>

              {genError && (
                <div className="rounded-lg border border-[#BA1A1A]/25 bg-[#FFDAD6] px-3 py-2 text-xs text-[#93000A]">
                  {genError}
                </div>
              )}

              <button
                type="submit"
                disabled={isGenerating}
                className="inline-flex items-center gap-2 rounded-lg bg-[#006A63] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#00524C] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Generando perfiles psicológicos y ZOPA...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Generar caso e iniciar
                  </>
                )}
              </button>
            </form>
          </section>

          {/* Past Sessions / Reports History */}
          <section className="rounded-2xl border border-[#DFD9D4] bg-white p-5 lg:col-span-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <History className="h-5 w-5 text-[#5E1700]" />
                <div>
                  <h2 className="font-display text-base font-semibold text-[#1B1C1A]">
                    Historial reciente
                  </h2>
                  <p className="text-xs text-[#55423D]">
                    Últimas evaluaciones archivadas
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenHistory}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#DFD9D4] bg-[#F5F3F0] px-2.5 py-1.5 text-[11px] font-semibold text-[#1B1C1A] hover:bg-[#EFEEEB]"
              >
                Ver todo
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>

            <div className="mt-4 space-y-2.5">
              {pastSessions.filter((s) => s.evaluation).length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#DFD9D4] bg-[#FBF9F6] p-6 text-center text-xs text-[#7A655F]">
                  Aún no has completado ninguna evaluación. Tus boletas de 20 criterios aparecerán aquí.
                </div>
              ) : (
                pastSessions
                  .filter((s) => s.evaluation)
                  .slice(0, 6)
                  .map((session) => {
                    const calc = session.evaluation
                      ? calculateRubricScore(session.evaluation.criterios)
                      : null;
                    return (
                      <button
                        key={session.id}
                        type="button"
                        onClick={() => onOpenPastEvaluation(session)}
                        className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#DFD9D4] bg-[#FBF9F6] p-3 text-left transition hover:border-[#89726C]/60 hover:bg-[#F5F3F0]"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-[#1B1C1A]">
                            {session.mediationCase.titulo}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#55423D]">
                            {session.mediationCase.materia} ·{" "}
                            {calc?.formulaType ?? "Evaluada"} ·{" "}
                            {new Date(session.updatedAt).toLocaleDateString(
                              "es-MX"
                            )}
                          </p>
                        </div>
                        {calc && (
                          <div className="shrink-0 text-right">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums ${
                                calc.approved
                                  ? "bg-[#DCFCE7] text-[#14532D]"
                                  : "bg-[#FFDAD6] text-[#93000A]"
                              }`}
                            >
                              <Award className="h-3 w-3" />
                              {calc.finalScore.toFixed(1)}
                            </span>
                          </div>
                        )}
                      </button>
                    );
                  })
              )}
            </div>
          </section>
        </div>
      </main>

      <KnowledgeDrawer
        open={showKnowledgeDrawer}
        onClose={() => setShowKnowledgeDrawer(false)}
      />
    </div>
  );
}
