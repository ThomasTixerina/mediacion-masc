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
  Clock,
  Flame,
  GraduationCap,
  History,
  KeyRound,
  Loader2,
  LogOut,
  Play,
  PlusCircle,
  Scale,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
} from "lucide-react";
import KnowledgeDrawer from "@/components/KnowledgeDrawer";
import { calculateRubricScore } from "@/lib/rubric";
import type {
  Difficulty,
  Materia,
  MediationCase,
  MediationSessionRecord,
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
  onStartSimulation: (params: {
    mediationCase: MediationCase;
    difficulty: Difficulty;
    durationMinutes: 20 | 40 | 60;
    tutorMode: boolean;
    initialStage?: 1 | 2;
  }) => void;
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
  const [initialStage, setInitialStage] = useState<1 | 2>(1);

  const [rawCaseText, setRawCaseText] = useState("");
  const [customMateria, setCustomMateria] = useState<Materia>("Civil");
  const [isGenerating, setIsGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [showKnowledgeDrawer, setShowKnowledgeDrawer] = useState(false);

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
    <div className="min-h-screen bg-[#F8FAFC]">
      {/* Institutional Hero Header */}
      <header className="border-b border-slate-800 bg-[#0F172A] text-white">
        <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-400/30">
                <Scale className="h-3.5 w-3.5" />
                MASC México · Ley General de Mecanismos Alternativos (LGMASC)
              </div>
              <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
                Simulador de Entrenamiento en Mediación
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Practica sesiones realistas con dos partes simuladas por IA, voz nativa del navegador (es-MX), modo Caucus, Rotafolio Digital, Borrador de Convenio y evaluación automatizada con la{" "}
                <strong className="text-white">
                  Rúbrica Oficial de 20 Criterios
                </strong>
                .
              </p>
            </div>

            <div className="flex flex-col items-stretch gap-3 sm:items-end">
              <div className="grid grid-cols-3 gap-2.5 text-center sm:w-auto">
                <div className="rounded-xl border border-slate-700/80 bg-slate-800/60 px-3.5 py-2.5">
                  <div className="text-lg font-extrabold text-emerald-400">20</div>
                  <div className="text-[11px] text-slate-300">Criterios Oficiales</div>
                </div>
                <div className="rounded-xl border border-slate-700/80 bg-slate-800/60 px-3.5 py-2.5">
                  <div className="text-lg font-extrabold text-emerald-400">6</div>
                  <div className="text-[11px] text-slate-300">Etapas LGMASC</div>
                </div>
                <div className="rounded-xl border border-slate-700/80 bg-slate-800/60 px-3.5 py-2.5">
                  <div className="text-lg font-extrabold text-emerald-400">≥80</div>
                  <div className="text-[11px] text-slate-300">Aprobación</div>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2">
                {userEmail && (
                  <div className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs text-slate-200">
                    <UserCheck className="h-3.5 w-3.5 text-emerald-400" />
                    <span className="max-w-[180px] truncate">{userEmail}</span>
                    {onSignOut && (
                      <button
                        type="button"
                        onClick={onSignOut}
                        className="inline-flex items-center gap-1 rounded-md bg-slate-700 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-slate-600"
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
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/70 px-3 py-1.5 text-[11px] font-semibold text-slate-300 hover:bg-slate-800 hover:text-white"
                    title="Supabase Auth listo · configura NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY en .env.local para activar el login"
                  >
                    <KeyRound className="h-3.5 w-3.5 text-amber-400" />
                    Supabase Auth: pendiente
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => setShowKnowledgeDrawer(true)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-400/40 bg-indigo-600/20 px-4 py-2 text-xs font-bold text-indigo-100 transition hover:bg-indigo-600/35"
                >
                  <Brain className="h-4 w-4 text-indigo-300" />
                  Base RAG y Aprendizajes
                </button>
                <button
                  type="button"
                  onClick={onOpenHistory}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-600/20 px-4 py-2 text-xs font-bold text-emerald-200 transition hover:bg-emerald-600/35"
                >
                  <BarChart3 className="h-4 w-4" />
                  Historial y Avances ({evaluatedCount})
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* Missing GEMINI_API_KEY Alert */}
        {hasApiKey === false && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 shadow-2xs">
            <div className="flex items-start gap-3">
              <KeyRound className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
              <div className="text-xs leading-relaxed text-amber-950">
                <p className="font-bold">
                  Falta configurar <code>GEMINI_API_KEY</code> en el servidor
                </p>
                <p className="mt-1 text-amber-900">
                  Puedes explorar la interfaz y revisar los casos, pero para ejecutar los turnos en vivo de los avatares, generar casos libres o emitir la boleta de evaluación necesitas crear un archivo{" "}
                  <code className="rounded bg-amber-100 px-1.5 py-0.5 font-semibold">
                    .env.local
                  </code>{" "}
                  basado en{" "}
                  <code className="rounded bg-amber-100 px-1.5 py-0.5 font-semibold">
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
          <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <Play className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
              <div>
                <p className="text-xs font-bold tracking-wide text-emerald-900 uppercase">
                  Sesión en curso (sin finalizar)
                </p>
                <p className="text-sm font-bold text-slate-900">
                  {activeSession.mediationCase.titulo}
                </p>
                <p className="text-xs text-slate-600">
                  {activeSession.messages.length} intervenciones registradas · Etapa{" "}
                  {activeSession.currentStage}/6 · Modalidad{" "}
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
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Descartar
              </button>
              <button
                type="button"
                onClick={onResumeActiveSession}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-800"
              >
                <Play className="h-3.5 w-3.5" />
                Reanudar Sala
              </button>
            </div>
          </div>
        )}

        {/* Session Configuration Bar */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900">
              1. Configura tu Sesión de Práctica
            </h2>
            <span className="text-xs text-slate-500">
              Estos parámetros se aplicarán al caso que selecciones o generes
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {/* Difficulty Mode */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
              <span className="mb-2 block text-[11px] font-bold tracking-wide text-slate-600 uppercase">
                Modalidad de Simulación
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setDifficulty("estandar")}
                  className={`flex flex-col items-start rounded-lg border p-2.5 text-left transition ${
                    difficulty === "estandar"
                      ? "border-slate-900 bg-slate-900 text-white shadow-xs"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <span className="flex items-center gap-1.5 text-xs font-bold">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Estándar
                  </span>
                  <span
                    className={`mt-1 text-[11px] ${
                      difficulty === "estandar"
                        ? "text-slate-300"
                        : "text-slate-500"
                    }`}
                  >
                    Resistencia realista y progresiva
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setDifficulty("gauntlet")}
                  className={`flex flex-col items-start rounded-lg border p-2.5 text-left transition ${
                    difficulty === "gauntlet"
                      ? "border-amber-600 bg-amber-600 text-white shadow-xs"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-amber-50"
                  }`}
                >
                  <span className="flex items-center gap-1.5 text-xs font-bold">
                    <Flame className="h-3.5 w-3.5" />
                    Gauntlet
                  </span>
                  <span
                    className={`mt-1 text-[11px] ${
                      difficulty === "gauntlet"
                        ? "text-amber-100"
                        : "text-slate-500"
                    }`}
                  >
                    Interrupciones y alta presión
                  </span>
                </button>
              </div>
            </div>

            {/* Duration */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
              <span className="mb-2 flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-slate-600 uppercase">
                <Clock className="h-3.5 w-3.5" />
                Cronómetro de Sesión
              </span>
              <div className="grid grid-cols-3 gap-2">
                {DURATIONS.map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setDurationMinutes(mins)}
                    className={`rounded-lg border py-3 text-center text-xs font-bold transition ${
                      durationMinutes === mins
                        ? "border-emerald-700 bg-emerald-600 text-white shadow-xs"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {mins} min
                  </button>
                ))}
              </div>
            </div>

            {/* Tutor Mode */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
              <span className="mb-2 flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-slate-600 uppercase">
                <GraduationCap className="h-3.5 w-3.5" />
                Modo Tutor (Pistas en vivo)
              </span>
              <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-2.5">
                <div className="text-xs">
                  <p className="font-bold text-slate-900">
                    {tutorMode ? "Práctica Guiada Activa" : "Modo Examen Real"}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {tutorMode
                      ? "Recibirás sugerencias técnicas tras cada turno"
                      : "Sin pistas en vivo (también modificable en sala)"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setTutorMode((v) => !v)}
                  role="switch"
                  aria-checked={tutorMode}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors ${
                    tutorMode ? "bg-emerald-600" : "bg-slate-300"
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

          {/* Starting Stage Selector */}
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
            <div className="flex flex-col justify-between gap-2.5 sm:flex-row sm:items-center">
              <div>
                <span className="block text-[11px] font-bold tracking-wide text-slate-600 uppercase">
                  Punto de Inicio de la Práctica
                </span>
                <p className="text-[11px] text-slate-500">
                  Inicia desde el Discurso de Apertura completo o entra directo a entrenar la Etapa 2 (Narración · Pasos 0 a 6).
                </p>
              </div>
              <div className="grid shrink-0 grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setInitialStage(1)}
                  className={`rounded-lg border px-3 py-2 text-xs font-bold transition ${
                    initialStage === 1
                      ? "border-slate-900 bg-slate-900 text-white shadow-xs"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  1. Desde DAM (Completa)
                </button>
                <button
                  type="button"
                  onClick={() => setInitialStage(2)}
                  className={`rounded-lg border px-3 py-2 text-xs font-bold transition ${
                    initialStage === 2
                      ? "border-emerald-700 bg-emerald-600 text-white shadow-xs"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-emerald-50"
                  }`}
                >
                  2. Directo a Narración
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Cases Grid */}
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <BookOpen className="h-4 w-4 text-emerald-700" />
              2. Selecciona un Caso Precargado (Contexto México)
            </h2>
            <span className="text-xs text-slate-500">
              {allCases.length} casos disponibles
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {allCases.map((item) => (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs transition hover:border-slate-300 hover:shadow-sm"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md bg-slate-900 px-2 py-0.5 text-[11px] font-semibold text-white">
                        {item.materia}
                      </span>
                      {item.involucraNNA && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                          <AlertTriangle className="h-3 w-3" />
                          NNA
                        </span>
                      )}
                      {item.isCustom && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                          <Sparkles className="h-3 w-3" />
                          IA
                        </span>
                      )}
                    </div>
                    {item.isCustom && (
                      <button
                        type="button"
                        onClick={() => onDeleteCustomCase(item.id)}
                        className="text-slate-400 hover:text-red-600"
                        title="Eliminar caso personalizado"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  <h3 className="mt-3 text-base font-bold leading-snug text-slate-900">
                    {item.titulo}
                  </h3>
                  <p className="mt-2 line-clamp-4 text-xs leading-relaxed text-slate-600">
                    {item.resumenPublico}
                  </p>

                  <div className="mt-3 rounded-lg bg-slate-50 p-2.5 text-xs text-slate-700">
                    <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                      <Users className="h-3.5 w-3.5 text-slate-500" />
                      Intervinientes
                    </div>
                    <p className="mt-1 text-[11px] text-slate-600">
                      <strong>A:</strong> {item.avatarA.nombre} ({item.avatarA.ocupacion})
                    </p>
                    <p className="text-[11px] text-slate-600">
                      <strong>B:</strong> {item.avatarB.nombre} ({item.avatarB.ocupacion})
                    </p>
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
                    })
                  }
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F172A] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-slate-800"
                >
                  <Play className="h-3.5 w-3.5" />
                  {initialStage === 2
                    ? "Entrar directo a Etapa 2 (Narración)"
                    : "Entrar a Sala de Mediación"}
                </button>
              </article>
            ))}
          </div>
        </section>

        {/* AI Custom Case Generator + Past Sessions */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Custom Case Creator */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-7">
            <div className="flex items-center gap-2">
              <PlusCircle className="h-5 w-5 text-emerald-700" />
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  3. Creador de Caso Libre con IA (Gemini 2.5 Flash)
                </h2>
                <p className="text-xs text-slate-500">
                  Pega cualquier caso real (anonimizado) o idea de controversia y la IA construirá perfiles ocultos, emociones y ZOPA para ambos avatares.
                </p>
              </div>
            </div>

            <form onSubmit={handleGenerateCustomCase} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Materia del conflicto
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {MATERIAS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setCustomMateria(m)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                        customMateria === m
                          ? "border-emerald-700 bg-emerald-600 text-white"
                          : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Describe brevemente la controversia
                </label>
                <textarea
                  rows={4}
                  value={rawCaseText}
                  onChange={(e) => setRawCaseText(e.target.value)}
                  placeholder="Ej.: Dos hermanos heredaron una casa en Guadalajara. Uno quiere venderla ya porque tiene deudas médicas y el otro vive ahí con su familia y no quiere salirse..."
                  className="w-full rounded-xl border border-slate-200 p-3 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
                />
              </div>

              {genError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {genError}
                </div>
              )}

              <button
                type="submit"
                disabled={isGenerating}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Generando perfiles psicológicos y ZOPA...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Generar Caso e Iniciar Simulación
                  </>
                )}
              </button>
            </form>
          </section>

          {/* Past Sessions / Reports History */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <History className="h-5 w-5 text-slate-700" />
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Historial Reciente de Avances
                  </h2>
                  <p className="text-xs text-slate-500">
                    Cada evaluación archivada reinicia el caso desde cero
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenHistory}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
              >
                Ver todo
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>

            <div className="mt-4 space-y-2.5">
              {pastSessions.filter((s) => s.evaluation).length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-400">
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
                        className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-left transition hover:border-slate-300 hover:bg-slate-100/70"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold text-slate-900">
                            {session.mediationCase.titulo}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-500">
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
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                                calc.approved
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-red-100 text-red-700"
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
