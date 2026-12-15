"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  ArrowDownUp,
  BookOpen,
  CheckCircle2,
  Circle,
  ClipboardList,
  FileSignature,
  HelpCircle,
  Plus,
  Scale,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { getDamProgress, normalizeDamChecklist } from "@/lib/damStructure";
import type {
  AgendaItem,
  ConvenioState,
  DamChecklist,
  MediationCase,
  OptionMatrixRow,
  RotafolioState,
} from "@/types/mediation";

interface WorkspacePanelProps {
  mediationCase: MediationCase;
  rotafolio: RotafolioState;
  convenio: ConvenioState;
  damChecklist?: DamChecklist;
  tutorMode?: boolean;
  onUpdateRotafolio: (next: RotafolioState) => void;
  onUpdateConvenio: (next: ConvenioState) => void;
  onInsertPromptSuggestion?: (text: string) => void;
}

type TabKey = "ficha" | "rotafolio" | "convenio";

const QUESTION_GUIDES = [
  {
    tipo: "Abierta",
    uso: "Explorar relato e intereses sin limitar respuestas",
    ejemplo: "¿Qué es lo que más le preocupa que ocurra si esto no se resuelve?",
  },
  {
    tipo: "Aclaratoria",
    uso: "Precisar fechas, montos o hechos ambiguos",
    ejemplo: "Cuando menciona retrasos frecuentes, ¿a qué días u horarios se refiere exactamente?",
  },
  {
    tipo: "Reflexiva",
    uso: "Invitar a mirar necesidades propias a futuro",
    ejemplo: "¿Qué necesitaría usted para sentir tranquilidad en los próximos meses?",
  },
  {
    tipo: "Circular",
    uso: "Fomentar empatía hacia la perspectiva del otro o terceros (ej. NNA)",
    ejemplo: "¿Cómo cree que está viviendo esta situación la otra persona (o su hijo)?",
  },
  {
    tipo: "Hipotética",
    uso: "Destrabar posiciones rígidas y abrir opciones",
    ejemplo: "¿Qué pasaría si se acordara un calendario quincenal con aviso previo de 24 horas?",
  },
  {
    tipo: "Prueba de realidad",
    uso: "Evaluar viabilidad económica y logística de una propuesta",
    ejemplo: "Considerando sus gastos mensuales actuales, ¿ese monto resulta sostenible durante 6 meses?",
  },
];

const COMPLEXITY_ORDER: Record<AgendaItem["complejidad"], number> = {
  baja: 1,
  media: 2,
  alta: 3,
};

export default function WorkspacePanel({
  mediationCase,
  rotafolio,
  convenio,
  damChecklist,
  tutorMode = true,
  onUpdateRotafolio,
  onUpdateConvenio,
  onInsertPromptSuggestion,
}: WorkspacePanelProps) {
  const damProgress = getDamProgress(normalizeDamChecklist(damChecklist));
  const [showDamExamples, setShowDamExamples] = useState(false);
  const [activeTab, setActiveTab] = useState<TabKey>("ficha");
  const [newTema, setNewTema] = useState("");
  const [newComplejidad, setNewComplejidad] =
    useState<AgendaItem["complejidad"]>("baja");

  const [newOptionTema, setNewOptionTema] = useState("");
  const [newOptionText, setNewOptionText] = useState("");

  const handleAddAgendaItem = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTema.trim();
    if (!trimmed) return;
    const nextItem: AgendaItem = {
      id: `tema-${Date.now()}`,
      tema: trimmed,
      complejidad: newComplejidad,
      orden: rotafolio.agendaItems.length + 1,
    };
    onUpdateRotafolio({
      ...rotafolio,
      agendaItems: [...rotafolio.agendaItems, nextItem],
    });
    setNewTema("");
  };

  const handleSortAgendaByComplexity = () => {
    const sorted = [...rotafolio.agendaItems]
      .sort(
        (a, b) => COMPLEXITY_ORDER[a.complejidad] - COMPLEXITY_ORDER[b.complejidad]
      )
      .map((item, idx) => ({ ...item, orden: idx + 1 }));
    onUpdateRotafolio({ ...rotafolio, agendaItems: sorted });
  };

  const handleRemoveAgendaItem = (id: string) => {
    const filtered = rotafolio.agendaItems
      .filter((item) => item.id !== id)
      .map((item, idx) => ({ ...item, orden: idx + 1 }));
    onUpdateRotafolio({ ...rotafolio, agendaItems: filtered });
  };

  const handleAddOptionRow = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOptionText.trim()) return;
    const row: OptionMatrixRow = {
      id: `opt-${Date.now()}`,
      tema:
        newOptionTema.trim() ||
        rotafolio.agendaItems[0]?.tema ||
        "Tema general",
      opcion: newOptionText.trim(),
      posturaA: "",
      posturaB: "",
      viabilidad: "",
    };
    onUpdateRotafolio({
      ...rotafolio,
      optionMatrix: [...rotafolio.optionMatrix, row],
    });
    setNewOptionText("");
  };

  const handleUpdateOptionRow = (
    id: string,
    field: keyof OptionMatrixRow,
    value: string
  ) => {
    onUpdateRotafolio({
      ...rotafolio,
      optionMatrix: rotafolio.optionMatrix.map((row) =>
        row.id === id ? { ...row, [field]: value } : row
      ),
    });
  };

  const handleRemoveOptionRow = (id: string) => {
    onUpdateRotafolio({
      ...rotafolio,
      optionMatrix: rotafolio.optionMatrix.filter((row) => row.id !== id),
    });
  };

  const handleAddClause = () => {
    onUpdateConvenio({
      ...convenio,
      clausulas: [
        ...convenio.clausulas,
        {
          id: `clausula-${Date.now()}`,
          que: "",
          quien: "",
          como: "",
          cuando: "",
          donde: "",
        },
      ],
    });
  };

  const handleUpdateClause = (
    id: string,
    field: "que" | "quien" | "como" | "cuando" | "donde",
    value: string
  ) => {
    onUpdateConvenio({
      ...convenio,
      clausulas: convenio.clausulas.map((c) =>
        c.id === id ? { ...c, [field]: value } : c
      ),
    });
  };

  const handleRemoveClause = (id: string) => {
    if (convenio.clausulas.length <= 1) return;
    onUpdateConvenio({
      ...convenio,
      clausulas: convenio.clausulas.filter((c) => c.id !== id),
    });
  };

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
      {/* Tabs Header */}
      <div className="grid grid-cols-3 border-b border-slate-200 bg-slate-50 p-1">
        <button
          type="button"
          onClick={() => setActiveTab("ficha")}
          className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold transition ${
            activeTab === "ficha"
              ? "bg-white text-slate-900 shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <BookOpen className="h-3.5 w-3.5" />
          Ficha
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("rotafolio")}
          className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold transition ${
            activeTab === "rotafolio"
              ? "bg-white text-slate-900 shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <ClipboardList className="h-3.5 w-3.5" />
          Rotafolio
          {rotafolio.agendaItems.length > 0 && (
            <span className="rounded-full bg-emerald-100 px-1.5 py-0.2 text-[10px] font-bold text-emerald-700">
              {rotafolio.agendaItems.length}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("convenio")}
          className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold transition ${
            activeTab === "convenio"
              ? "bg-white text-slate-900 shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <FileSignature className="h-3.5 w-3.5" />
          Convenio
        </button>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {/* TAB 1: FICHA DEL CASO */}
        {activeTab === "ficha" && (
          <div className="space-y-4">
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-slate-900 px-2 py-0.5 text-[11px] font-semibold text-white">
                  {mediationCase.materia}
                </span>
                {mediationCase.involucraNNA && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                    <AlertTriangle className="h-3 w-3" />
                    Involucra NNA
                  </span>
                )}
              </div>
              <h3 className="text-sm font-bold text-slate-900">
                {mediationCase.titulo}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-700">
                {mediationCase.resumenPublico}
              </p>

              <div className="mt-3 grid grid-cols-1 gap-2 border-t border-slate-200 pt-3 sm:grid-cols-2">
                <div className="rounded-md bg-white p-2 text-xs">
                  <p className="font-semibold text-slate-900">
                    Parte A: {mediationCase.avatarA.nombre}
                  </p>
                  <p className="text-slate-500">
                    {mediationCase.avatarA.edad} años · {mediationCase.avatarA.ocupacion}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-600">
                    {mediationCase.avatarA.relacionConContraparte}
                  </p>
                </div>
                <div className="rounded-md bg-white p-2 text-xs">
                  <p className="font-semibold text-slate-900">
                    Parte B: {mediationCase.avatarB.nombre}
                  </p>
                  <p className="text-slate-500">
                    {mediationCase.avatarB.edad} años · {mediationCase.avatarB.ocupacion}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-600">
                    {mediationCase.avatarB.relacionConContraparte}
                  </p>
                </div>
              </div>
              <p className="mt-2 text-[11px] italic text-slate-500">
                Nota: Los intereses y hechos ocultos de cada parte solo se descubrirán mediante preguntas estratégicas y escucha activa.
              </p>
            </div>

            {/* Guía Oficial DAM (1.1 a 1.7) */}
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3.5">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-emerald-900">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-emerald-700" />
                  Guía Oficial DAM (1.1 – 1.7)
                </span>
                <div className="flex items-center gap-1.5">
                  {tutorMode && (
                    <button
                      type="button"
                      onClick={() => setShowDamExamples((v) => !v)}
                      className="rounded-md border border-emerald-300 bg-white px-2 py-0.5 text-[10px] font-semibold text-emerald-800 hover:bg-emerald-100"
                    >
                      {showDamExamples ? "Ocultar ejemplos" : "Ver ejemplos"}
                    </button>
                  )}
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                    {damProgress.completedSubitems}/{damProgress.totalSubitems} ({damProgress.pct}%)
                  </span>
                </div>
              </div>
              <div className="space-y-2.5">
                {damProgress.sections.map((sec) => (
                  <div
                    key={sec.code}
                    className="rounded-md border border-emerald-200/80 bg-white/90 p-2.5"
                  >
                    <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold text-slate-900">
                      <span>
                        {sec.code} {sec.title}
                      </span>
                      <span
                        className={
                          sec.isComplete
                            ? "text-emerald-700"
                            : sec.doneCount > 0
                              ? "text-amber-600"
                              : "text-slate-400"
                        }
                      >
                        {sec.doneCount}/{sec.totalCount}
                      </span>
                    </div>
                    {tutorMode && showDamExamples && sec.introExample && (
                      <div className="mb-1.5 flex items-start justify-between gap-2 rounded bg-emerald-50/80 px-2 py-1 text-[10px] italic text-emerald-900">
                        <span>&ldquo;{sec.introExample}&rdquo;</span>
                        {onInsertPromptSuggestion && (
                          <button
                            type="button"
                            onClick={() =>
                              onInsertPromptSuggestion(sec.introExample!)
                            }
                            className="shrink-0 font-sans font-bold text-emerald-700 not-italic hover:underline"
                          >
                            Usar
                          </button>
                        )}
                      </div>
                    )}
                    <ul className="space-y-1.5 text-[11px] text-slate-700">
                      {sec.items.map((item) => (
                        <li key={item.key} className="space-y-1">
                          <div
                            className={`flex items-start gap-1.5 ${
                              item.done ? "text-emerald-900" : "text-slate-600"
                            }`}
                          >
                            {item.done ? (
                              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                            ) : (
                              <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-300" />
                            )}
                            <span>
                              <strong className="font-semibold">
                                {item.code}
                              </strong>{" "}
                              {item.label}
                            </span>
                          </div>
                          {tutorMode && showDamExamples && (
                            <div className="ml-5 flex items-start justify-between gap-2 rounded bg-slate-50 px-2 py-1 text-[10px] italic text-slate-600">
                              <span>&ldquo;{item.example}&rdquo;</span>
                              {onInsertPromptSuggestion && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onInsertPromptSuggestion(item.example)
                                  }
                                  className="shrink-0 font-sans font-bold text-emerald-700 not-italic hover:underline"
                                >
                                  Usar
                                </button>
                              )}
                            </div>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            {/* Guía de Preguntas */}
            <div className="rounded-lg border border-slate-200 p-3.5">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-900">
                <HelpCircle className="h-4 w-4 text-slate-700" />
                Tipos de Preguntas Estratégicas
              </div>
              <div className="space-y-2">
                {QUESTION_GUIDES.map((q) => (
                  <div
                    key={q.tipo}
                    className="rounded-lg border border-slate-100 bg-slate-50 p-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900">{q.tipo}</span>
                      {onInsertPromptSuggestion && (
                        <button
                          type="button"
                          onClick={() => onInsertPromptSuggestion(q.ejemplo)}
                          className="text-[11px] font-semibold text-emerald-700 hover:underline"
                        >
                          Usar ejemplo
                        </button>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500">{q.uso}</p>
                    <p className="mt-1 italic text-slate-700">&ldquo;{q.ejemplo}&rdquo;</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: ROTAFOLIO DIGITAL */}
        {activeTab === "rotafolio" && (
          <div className="space-y-5">
            {/* Agenda de Temas */}
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-bold tracking-wide text-slate-900 uppercase">
                    1. Agenda de Temas (Neutral)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Redacta temas sin culpabilizar y ordénalos de menor a mayor complejidad.
                  </p>
                </div>
                {rotafolio.agendaItems.length > 1 && (
                  <button
                    type="button"
                    onClick={handleSortAgendaByComplexity}
                    className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                    title="Ordenar de menor a mayor complejidad"
                  >
                    <ArrowDownUp className="h-3 w-3" />
                    Ordenar
                  </button>
                )}
              </div>

              <form onSubmit={handleAddAgendaItem} className="space-y-2">
                <input
                  type="text"
                  value={newTema}
                  onChange={(e) => setNewTema(e.target.value)}
                  placeholder="Ej. Comunicación y avisos para entregas..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
                />
                <div className="flex items-center gap-2">
                  <select
                    value={newComplejidad}
                    onChange={(e) =>
                      setNewComplejidad(
                        e.target.value as AgendaItem["complejidad"]
                      )
                    }
                    className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-emerald-600 focus:outline-none"
                  >
                    <option value="baja">Complejidad Baja (iniciar aquí)</option>
                    <option value="media">Complejidad Media</option>
                    <option value="alta">Complejidad Alta</option>
                  </select>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Agregar
                  </button>
                </div>
              </form>

              <div className="mt-3 space-y-2">
                {rotafolio.agendaItems.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-slate-200 p-3 text-center text-xs text-slate-400">
                    Aún no registras temas en la agenda.
                  </p>
                ) : (
                  rotafolio.agendaItems.map((item, idx) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <span className="mr-1.5 font-bold text-slate-500">
                          {idx + 1}.
                        </span>
                        <span className="font-medium text-slate-900">
                          {item.tema}
                        </span>
                        <span
                          className={`ml-2 inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                            item.complejidad === "baja"
                              ? "bg-emerald-100 text-emerald-800"
                              : item.complejidad === "media"
                                ? "bg-amber-100 text-amber-800"
                                : "bg-red-100 text-red-800"
                          }`}
                        >
                          {item.complejidad}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveAgendaItem(item.id)}
                        className="text-slate-400 hover:text-red-600"
                        aria-label="Eliminar tema"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Matriz de Opciones */}
            <div className="border-t border-slate-200 pt-4">
              <h3 className="text-xs font-bold tracking-wide text-slate-900 uppercase">
                2. Matriz de Generación y Evaluación de Opciones
              </h3>
              <p className="mb-2 text-[11px] text-slate-500">
                Registra propuestas y contrasta la postura de cada parte + viabilidad.
              </p>

              <form onSubmit={handleAddOptionRow} className="space-y-2">
                <input
                  type="text"
                  value={newOptionTema}
                  onChange={(e) => setNewOptionTema(e.target.value)}
                  placeholder="Tema de agenda (ej. Esquema de pagos)"
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
                />
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newOptionText}
                    onChange={(e) => setNewOptionText(e.target.value)}
                    placeholder="Nueva opción generada por las partes..."
                    className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Añadir
                  </button>
                </div>
              </form>

              <div className="mt-3 space-y-2.5">
                {rotafolio.optionMatrix.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-slate-200 p-3 text-center text-xs text-slate-400">
                    Registra aquí las opciones de la lluvia de ideas.
                  </p>
                ) : (
                  rotafolio.optionMatrix.map((row) => (
                    <div
                      key={row.id}
                      className="rounded-lg border border-slate-200 bg-white p-2.5 text-xs shadow-2xs"
                    >
                      <div className="mb-1.5 flex items-start justify-between gap-2">
                        <div>
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                            {row.tema}
                          </span>
                          <p className="mt-1 font-semibold text-slate-900">
                            {row.opcion}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveOptionRow(row.id)}
                          className="text-slate-400 hover:text-red-600"
                          aria-label="Eliminar opción"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="mb-0.5 block text-[10px] font-semibold text-slate-500">
                            Parte A ({mediationCase.avatarA.nombre.split(" ")[0]})
                          </label>
                          <input
                            type="text"
                            value={row.posturaA}
                            onChange={(e) =>
                              handleUpdateOptionRow(
                                row.id,
                                "posturaA",
                                e.target.value
                              )
                            }
                            placeholder="Postura / ajuste..."
                            className="w-full rounded border border-slate-200 px-2 py-1 text-[11px] focus:border-emerald-600 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="mb-0.5 block text-[10px] font-semibold text-slate-500">
                            Parte B ({mediationCase.avatarB.nombre.split(" ")[0]})
                          </label>
                          <input
                            type="text"
                            value={row.posturaB}
                            onChange={(e) =>
                              handleUpdateOptionRow(
                                row.id,
                                "posturaB",
                                e.target.value
                              )
                            }
                            placeholder="Postura / ajuste..."
                            className="w-full rounded border border-slate-200 px-2 py-1 text-[11px] focus:border-emerald-600 focus:outline-none"
                          />
                        </div>
                      </div>
                      <div className="mt-2">
                        <label className="mb-0.5 block text-[10px] font-semibold text-slate-500">
                          Prueba de realidad / Criterio objetivo
                        </label>
                        <input
                          type="text"
                          value={row.viabilidad}
                          onChange={(e) =>
                            handleUpdateOptionRow(
                              row.id,
                              "viabilidad",
                              e.target.value
                            )
                          }
                          placeholder="¿Es viable en tiempos, montos y condiciones?"
                          className="w-full rounded border border-slate-200 px-2 py-1 text-[11px] focus:border-emerald-600 focus:outline-none"
                        />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: BORRADOR DE CONVENIO */}
        {activeTab === "convenio" && (
          <div className="space-y-4">
            {/* Alerta NNA 30 días hábiles */}
            {mediationCase.involucraNNA && (
              <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <div>
                    <p className="font-bold">
                      Alerta LGMASC — Caso con NNA (Validación 30 días hábiles)
                    </p>
                    <p className="mt-1 leading-relaxed text-amber-900">
                      Al involucrar derechos de Niñas, Niños o Adolescentes, el convenio debe salvaguardar su Interés Superior y someterse a revisión/validación correspondiente dentro del plazo de <strong>30 días hábiles</strong> para surtir plenos efectos.
                    </p>
                    <label className="mt-2 flex cursor-pointer items-center gap-2 font-semibold">
                      <input
                        type="checkbox"
                        checked={convenio.alertaValidacionNNAConfirmada}
                        onChange={(e) =>
                          onUpdateConvenio({
                            ...convenio,
                            alertaValidacionNNAConfirmada: e.target.checked,
                          })
                        }
                        className="h-3.5 w-3.5 accent-amber-600"
                      />
                      Verificado e informado a las partes
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* Declaraciones */}
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-900">
                Declaraciones Generales
              </label>
              <textarea
                rows={3}
                value={convenio.declaraciones}
                onChange={(e) =>
                  onUpdateConvenio({ ...convenio, declaraciones: e.target.value })
                }
                placeholder={`Manifiestan ${mediationCase.avatarA.nombre} y ${mediationCase.avatarB.nombre} que acuden de forma voluntaria, libre de coacción, conforme a la LGMASC...`}
                className="w-full rounded-lg border border-slate-200 p-2.5 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
            </div>

            {/* Cláusulas */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-900">
                  Cláusulas Operativas (Qué · Quién · Cómo · Cuándo · Dónde)
                </h3>
                <button
                  type="button"
                  onClick={handleAddClause}
                  className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-slate-800"
                >
                  <Plus className="h-3 w-3" />
                  Cláusula
                </button>
              </div>

              <div className="space-y-3">
                {convenio.clausulas.map((clausula, idx) => (
                  <div
                    key={clausula.id}
                    className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs"
                  >
                    <div className="mb-2 flex items-center justify-between">
                      <span className="font-bold text-slate-800">
                        Cláusula {idx + 1}
                      </span>
                      {convenio.clausulas.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveClause(clausula.id)}
                          className="text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 gap-2">
                      <input
                        type="text"
                        value={clausula.que}
                        onChange={(e) =>
                          handleUpdateClause(clausula.id, "que", e.target.value)
                        }
                        placeholder="QUÉ: Compromiso concreto y medible"
                        className="w-full rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs focus:border-emerald-600 focus:outline-none"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={clausula.quien}
                          onChange={(e) =>
                            handleUpdateClause(
                              clausula.id,
                              "quien",
                              e.target.value
                            )
                          }
                          placeholder="QUIÉN: Responsable"
                          className="w-full rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs focus:border-emerald-600 focus:outline-none"
                        />
                        <input
                          type="text"
                          value={clausula.cuando}
                          onChange={(e) =>
                            handleUpdateClause(
                              clausula.id,
                              "cuando",
                              e.target.value
                            )
                          }
                          placeholder="CUÁNDO: Fecha / periodicidad"
                          className="w-full rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs focus:border-emerald-600 focus:outline-none"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={clausula.como}
                          onChange={(e) =>
                            handleUpdateClause(
                              clausula.id,
                              "como",
                              e.target.value
                            )
                          }
                          placeholder="CÓMO: Medio / cuenta / forma"
                          className="w-full rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs focus:border-emerald-600 focus:outline-none"
                        />
                        <input
                          type="text"
                          value={clausula.donde}
                          onChange={(e) =>
                            handleUpdateClause(
                              clausula.id,
                              "donde",
                              e.target.value
                            )
                          }
                          placeholder="DÓNDE: Lugar / banco / canal"
                          className="w-full rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs focus:border-emerald-600 focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Plan B */}
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-900">
                Plan B / Cláusula de Contingencia
              </label>
              <textarea
                rows={2}
                value={convenio.planContingencia}
                onChange={(e) =>
                  onUpdateConvenio({
                    ...convenio,
                    planContingencia: e.target.value,
                  })
                }
                placeholder="Ej. En caso de retraso por causa justificada, se avisará con 24 h de anticipación y se reagendará en 48 h o se regresará a mesa de mediación..."
                className="w-full rounded-lg border border-slate-200 p-2.5 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
            </div>

            {/* Aviso Art. 98 LGMASC */}
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
              <div className="flex items-start gap-2">
                <Scale className="mt-0.5 h-4 w-4 shrink-0 text-slate-800" />
                <div>
                  <p className="font-bold text-slate-900">
                    Efectos Jurídicos — Cosa Juzgada (Art. 98 LGMASC)
                  </p>
                  <p className="mt-1 leading-relaxed text-slate-600">
                    El convenio celebrado y suscrito ante Persona Facilitadora certificada adquiere el carácter de <strong>cosa juzgada</strong>, equivalente a sentencia ejecutoriada para su exigibilidad legal en caso de incumplimiento.
                  </p>
                  <label className="mt-2 flex cursor-pointer items-center gap-2 font-semibold text-slate-800">
                    <input
                      type="checkbox"
                      checked={convenio.avisoCosaJuzgadaConfirmado}
                      onChange={(e) =>
                        onUpdateConvenio({
                          ...convenio,
                          avisoCosaJuzgadaConfirmado: e.target.checked,
                        })
                      }
                      className="h-3.5 w-3.5 accent-emerald-600"
                    />
                    Expliqué el alcance de cosa juzgada a ambas partes
                  </label>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
