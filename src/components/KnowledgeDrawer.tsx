"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  BookOpen,
  Brain,
  CheckCircle2,
  Database,
  Loader2,
  Plus,
  RefreshCw,
  Shield,
  ToggleLeft,
  ToggleRight,
  Trash2,
  X,
} from "lucide-react";

interface RagLearningItem {
  id: string;
  stage: number;
  kind: "avatar_correction" | "evaluator_rule" | "rubric_note" | "style_preference" | string;
  title: string;
  lesson: string;
  source_turn_excerpt?: string | null;
  active: boolean;
  created_at: string;
}

interface RagKnowledgeChunkItem {
  id: string;
  user_id: string | null;
  source_name: string;
  stage: number;
  category: string;
  title: string;
  content: string;
  created_at: string;
}

interface KnowledgeDrawerProps {
  open: boolean;
  onClose: () => void;
}

const STAGE_OPTIONS = [
  { value: 0, label: "Transversal (Todas las etapas)" },
  { value: 1, label: "Etapa 1 · Discurso de Apertura (DAM)" },
  { value: 2, label: "Etapa 2 · Narración" },
  { value: 3, label: "Etapa 3 · Clarificación y Agenda" },
  { value: 4, label: "Etapa 4 · Generación de Opciones" },
  { value: 5, label: "Etapa 5 · Evaluación de Opciones" },
  { value: 6, label: "Etapa 6 · Cierre y Convenio" },
];

const KIND_LABELS: Record<string, string> = {
  avatar_correction: "Corrección de Avatar",
  evaluator_rule: "Criterio del Evaluador",
  rubric_note: "Nota de Rúbrica",
  style_preference: "Estilo / Tono",
};

export default function KnowledgeDrawer({ open, onClose }: KnowledgeDrawerProps) {
  const [activeTab, setActiveTab] = useState<"learnings" | "knowledge">("learnings");

  const [learnings, setLearnings] = useState<RagLearningItem[]>([]);
  const [loadingLearnings, setLoadingLearnings] = useState(false);
  const [learningsError, setLearningsError] = useState<string | null>(null);

  const [chunks, setChunks] = useState<RagKnowledgeChunkItem[]>([]);
  const [knowledgeSummary, setKnowledgeSummary] = useState({
    totalCount: 0,
    officialCount: 0,
    userCount: 0,
  });
  const [loadingKnowledge, setLoadingKnowledge] = useState(false);
  const [knowledgeError, setKnowledgeError] = useState<string | null>(null);

  // Add learning form
  const [newStage, setNewStage] = useState<number>(0);
  const [newKind, setNewKind] = useState<string>("avatar_correction");
  const [newTitle, setNewTitle] = useState("");
  const [newLesson, setNewLesson] = useState("");
  const [savingLearning, setSavingLearning] = useState(false);
  const [learningSuccess, setLearningSuccess] = useState<string | null>(null);

  // Add NotebookLM / expert note form
  const [docSourceName, setDocSourceName] = useState("NotebookLM Asesor Mediación");
  const [docStage, setDocStage] = useState<number>(0);
  const [docCategory, setDocCategory] = useState("notebooklm");
  const [docTitle, setDocTitle] = useState("");
  const [docContent, setDocContent] = useState("");
  const [savingDoc, setSavingDoc] = useState(false);
  const [docSuccess, setDocSuccess] = useState<string | null>(null);
  const [syncingOfficial, setSyncingOfficial] = useState(false);
  const [syncOfficialMessage, setSyncOfficialMessage] = useState<string | null>(null);

  const loadLearnings = useCallback(async () => {
    setLoadingLearnings(true);
    setLearningsError(null);
    try {
      const res = await fetch("/api/rag/learnings", { cache: "no-store" });
      if (res.status === 401) {
        setLearningsError("Inicia sesión para consultar y guardar tus aprendizajes RAG.");
        setLearnings([]);
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setLearningsError(data.error || "No se pudieron cargar los aprendizajes.");
        return;
      }
      setLearnings(Array.isArray(data.learnings) ? data.learnings : []);
    } catch {
      setLearningsError("Error de conexión al cargar aprendizajes.");
    } finally {
      setLoadingLearnings(false);
    }
  }, []);

  const loadKnowledge = useCallback(async () => {
    setLoadingKnowledge(true);
    setKnowledgeError(null);
    try {
      const res = await fetch("/api/rag/knowledge", { cache: "no-store" });
      if (res.status === 401) {
        setKnowledgeError("Inicia sesión para consultar la base experta RAG e indexar notas.");
        setChunks([]);
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setKnowledgeError(data.error || "No se pudo cargar la base experta.");
        return;
      }
      setChunks(Array.isArray(data.chunks) ? data.chunks : []);
      if (data.summary) {
        setKnowledgeSummary(data.summary);
      }
    } catch {
      setKnowledgeError("Error de conexión al cargar la base experta.");
    } finally {
      setLoadingKnowledge(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    void loadLearnings();
    void loadKnowledge();
  }, [open, loadLearnings, loadKnowledge]);

  if (!open) return null;

  const handleCreateLearning = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newLesson.trim() || savingLearning) return;

    setSavingLearning(true);
    setLearningsError(null);
    setLearningSuccess(null);
    try {
      const res = await fetch("/api/rag/learnings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stage: newStage,
          kind: newKind,
          title: newTitle.trim(),
          lesson: newLesson.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLearningsError(data.error || "No se pudo guardar el aprendizaje.");
        return;
      }
      if (data.learning) {
        setLearnings((prev) => [data.learning as RagLearningItem, ...prev]);
      }
      setNewTitle("");
      setNewLesson("");
      setLearningSuccess("Aprendizaje vectorizado y guardado en RAG.");
    } catch {
      setLearningsError("Error de red al guardar el aprendizaje.");
    } finally {
      setSavingLearning(false);
    }
  };

  const handleToggleLearning = async (item: RagLearningItem) => {
    try {
      const res = await fetch("/api/rag/learnings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id, active: !item.active }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLearningsError(data.error || "No se pudo actualizar el estado.");
        return;
      }
      if (data.learning) {
        setLearnings((prev) =>
          prev.map((l) => (l.id === item.id ? (data.learning as RagLearningItem) : l))
        );
      }
    } catch {
      setLearningsError("Error de red al actualizar la regla.");
    }
  };

  const handleDeleteLearning = async (id: string) => {
    try {
      const res = await fetch(`/api/rag/learnings?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json();
        setLearningsError(data.error || "No se pudo eliminar el aprendizaje.");
        return;
      }
      setLearnings((prev) => prev.filter((l) => l.id !== id));
    } catch {
      setLearningsError("Error de red al eliminar.");
    }
  };

  const handleIndexKnowledge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docTitle.trim() || !docContent.trim() || savingDoc) return;

    setSavingDoc(true);
    setKnowledgeError(null);
    setDocSuccess(null);
    try {
      const res = await fetch("/api/rag/knowledge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceName: docSourceName.trim() || "NotebookLM Asesor Mediación",
          stage: docStage,
          category: docCategory.trim() || "notebooklm",
          title: docTitle.trim(),
          content: docContent.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setKnowledgeError(data.error || "No se pudo indexar el documento.");
        return;
      }
      setDocTitle("");
      setDocContent("");
      setDocSuccess(
        `Se indexaron ${data.insertedCount ?? 1} fragmento(s) en la base vectorial RAG.`
      );
      await loadKnowledge();
    } catch {
      setKnowledgeError("Error de red al indexar en RAG.");
    } finally {
      setSavingDoc(false);
    }
  };

  const handleDeleteChunk = async (id: string) => {
    try {
      const res = await fetch(`/api/rag/knowledge?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json();
        setKnowledgeError(data.error || "No se pudo eliminar el fragmento.");
        return;
      }
      setChunks((prev) => prev.filter((c) => c.id !== id));
      setKnowledgeSummary((prev) => ({
        ...prev,
        totalCount: Math.max(0, prev.totalCount - 1),
        userCount: Math.max(0, prev.userCount - 1),
      }));
    } catch {
      setKnowledgeError("Error de red al eliminar fragmento.");
    }
  };

  const handleSyncOfficialBase = async () => {
    if (syncingOfficial) return;
    setSyncingOfficial(true);
    setKnowledgeError(null);
    setSyncOfficialMessage(null);
    try {
      const res = await fetch("/api/rag/seed", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setKnowledgeError(
          data.error || "No se pudo sincronizar la base oficial MASC."
        );
        return;
      }
      const inserted = Number(data.insertedCount ?? 0);
      const replaced = Number(data.replacedCount ?? 0);
      const skipped = Number(data.skippedOfficialCount ?? 0);
      const total = Number(data.totalOfficialChunks ?? 0);
      setSyncOfficialMessage(
        `Base oficial sincronizada (${total} bloques): ${inserted} nuevo(s), ${replaced} actualizado(s), ${skipped} omitido(s) por existir como base global.`
      );
      await loadKnowledge();
    } catch {
      setKnowledgeError("Error de red al sincronizar la base oficial MASC.");
    } finally {
      setSyncingOfficial(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#1B1C1A]/40 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-2xl flex-col border-l border-[#DFD9D4] bg-white shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-[#DFD9D4] bg-[#F5F3F0] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#D8F3EF] text-[#006A63]">
              <Brain className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-semibold text-[#1B1C1A]">
                Base RAG y Aprendizajes Continuos
              </h2>
              <p className="text-[11px] text-[#55423D]">
                Memoria vectorial MASC NL + reglas enseñadas + notas de NotebookLM
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#55423D] hover:bg-[#EFEEEB] hover:text-[#1B1C1A]"
            aria-label="Cerrar panel RAG"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex overflow-x-auto border-b border-[#DFD9D4] bg-[#FBF9F6] px-3 pt-2 sm:px-5">
          <button
            type="button"
            onClick={() => setActiveTab("learnings")}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-3 py-2.5 text-xs font-semibold transition sm:px-4 ${
              activeTab === "learnings"
                ? "border-[#5E1700] text-[#5E1700]"
                : "border-transparent text-[#55423D] hover:text-[#1B1C1A]"
            }`}
          >
            <Brain className="h-3.5 w-3.5" />
            Aprendizajes de la IA ({learnings.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("knowledge")}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-3 py-2.5 text-xs font-semibold transition sm:px-4 ${
              activeTab === "knowledge"
                ? "border-[#006A63] text-[#006A63]"
                : "border-transparent text-[#55423D] hover:text-[#1B1C1A]"
            }`}
          >
            <Database className="h-3.5 w-3.5" />
            Base Experta RAG ({knowledgeSummary.totalCount})
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:p-5">
          {activeTab === "learnings" ? (
            <div className="space-y-5">
              <form
                onSubmit={handleCreateLearning}
                className="space-y-3 rounded-xl border border-[#DFD9D4] bg-[#FBF9F6] p-4"
              >
                <div className="flex items-center gap-2 text-xs font-bold text-[#1B1C1A]">
                  <Plus className="h-4 w-4 text-[#006A63]" />
                  Enseñar nueva regla o corrección a los avatares y evaluador
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#55423D]">
                      Etapa aplicable
                    </label>
                    <select
                      value={newStage}
                      onChange={(e) => setNewStage(Number(e.target.value))}
                      className="w-full rounded-lg border border-[#DFD9D4] bg-white px-2.5 py-1.5 text-base text-[#1B1C1A] sm:text-xs"
                    >
                      {STAGE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#55423D]">
                      Tipo de regla
                    </label>
                    <select
                      value={newKind}
                      onChange={(e) => setNewKind(e.target.value)}
                      className="w-full rounded-lg border border-[#DFD9D4] bg-white px-2.5 py-1.5 text-base text-[#1B1C1A] sm:text-xs"
                    >
                      {Object.entries(KIND_LABELS).map(([k, label]) => (
                        <option key={k} value={k}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[#55423D]">
                    Título breve
                  </label>
                  <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Ej. Esperar a confirmar ambos nombres en 1.1.4 antes de hablar del conflicto"
                    className="w-full rounded-lg border border-[#DFD9D4] bg-white px-3 py-1.5 text-base text-[#1B1C1A] sm:text-xs"
                    required
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[#55423D]">
                    Regla o comportamiento exacto esperado
                  </label>
                  <textarea
                    rows={3}
                    value={newLesson}
                    onChange={(e) => setNewLesson(e.target.value)}
                    placeholder="Describe qué debe hacer o evitar la IA en futuras sesiones..."
                    className="w-full rounded-lg border border-[#DFD9D4] bg-white px-3 py-2 text-base text-[#1B1C1A] sm:text-xs"
                    required
                  />
                </div>

                <div className="flex items-center justify-between gap-2">
                  {learningSuccess ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#006A63]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {learningSuccess}
                    </span>
                  ) : (
                    <span className="text-[11px] text-[#55423D]">
                      Se limpia ortográficamente y se indexa en pgvector automáticamente.
                    </span>
                  )}
                  <button
                    type="submit"
                    disabled={savingLearning || !newTitle.trim() || !newLesson.trim()}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#006A63] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#006A63] disabled:opacity-50"
                  >
                    {savingLearning ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Brain className="h-3.5 w-3.5" />
                    )}
                    Guardar en RAG
                  </button>
                </div>
              </form>

              {learningsError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                  {learningsError}
                </div>
              )}

              {loadingLearnings ? (
                <div className="flex items-center justify-center py-8 text-xs text-[#55423D]">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Cargando aprendizajes...
                </div>
              ) : learnings.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#DFD9D4] p-6 text-center text-xs text-[#55423D]">
                  Aún no has guardado aprendizajes propios. Puedes agregar uno arriba o usar{" "}
                  <strong>Enseñar / Corregir</strong> directamente sobre cualquier turno en Sala o en tu Boleta de Evaluación.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {learnings.map((item) => (
                    <div
                      key={item.id}
                      className={`rounded-xl border p-3.5 transition ${
                        item.active
                          ? "border-[#DFD9D4] bg-white"
                          : "border-[#DFD9D4]/70 bg-[#FBF9F6] opacity-65"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-full bg-[#E0EFF8] px-2 py-0.5 text-[10px] font-bold text-[#00334F]">
                            {item.stage > 0 ? `Etapa ${item.stage}` : "Transversal"}
                          </span>
                          <span className="rounded-full bg-[#F5F3F0] px-2 py-0.5 text-[10px] font-semibold text-[#1B1C1A]">
                            {KIND_LABELS[item.kind] ?? item.kind}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleToggleLearning(item)}
                            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-[#55423D] hover:bg-[#F5F3F0]"
                            title={item.active ? "Desactivar temporalmente" : "Activar regla"}
                          >
                            {item.active ? (
                              <>
                                <ToggleRight className="h-4 w-4 text-[#006A63]" />
                                Activa
                              </>
                            ) : (
                              <>
                                <ToggleLeft className="h-4 w-4 text-[#7A655F]" />
                                Pausada
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteLearning(item.id)}
                            className="rounded-md p-1 text-[#7A655F] hover:bg-red-50 hover:text-red-600"
                            title="Eliminar aprendizaje"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <h3 className="mt-1.5 text-xs font-bold text-[#1B1C1A]">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#1B1C1A]">
                        {item.lesson}
                      </p>
                      {item.source_turn_excerpt && (
                        <p className="mt-2 rounded-lg bg-[#FBF9F6] px-2.5 py-1.5 text-[11px] italic text-[#55423D]">
                          Referencia del turno: &ldquo;{item.source_turn_excerpt}&rdquo;
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-5">
              {/* Counters */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-xl border border-[#006A63]/20 bg-[#D8F3EF]/75 p-3 text-center">
                  <div className="text-lg font-extrabold text-[#004D47]">
                    {knowledgeSummary.officialCount}
                  </div>
                  <div className="text-[11px] font-semibold text-[#006A63]">
                    Base Oficial MASC
                  </div>
                </div>
                <div className="rounded-xl border border-[#00334F]/20 bg-[#E0EFF8]/70 p-3 text-center">
                  <div className="text-lg font-extrabold text-[#00334F]">
                    {knowledgeSummary.userCount}
                  </div>
                  <div className="text-[11px] font-semibold text-[#00334F]">
                    Notas Propias / NotebookLM
                  </div>
                </div>
                <div className="rounded-xl border border-[#DFD9D4] bg-[#FBF9F6] p-3 text-center">
                  <div className="text-lg font-extrabold text-[#1B1C1A]">
                    {knowledgeSummary.totalCount}
                  </div>
                  <div className="text-[11px] font-semibold text-[#55423D]">
                    Total Indexado
                  </div>
                </div>
              </div>

              {/* Sync official MASC base */}
              <div className="flex flex-col gap-2 rounded-xl border border-[#006A63]/20 bg-[#D8F3EF]/55 p-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#004D47]">
                    Base Oficial MASC (Doc + LGMASC)
                  </div>
                  <p className="text-[11px] text-[#004D47]/80">
                    Sincroniza DAM 1.1–1.7, Etapas 2–6, Caucus C.1–C.8 y Rúbrica PJNL 2026.
                  </p>
                  {syncOfficialMessage && (
                    <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[#006A63]">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      <span>{syncOfficialMessage}</span>
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleSyncOfficialBase}
                  disabled={syncingOfficial}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#006A63] px-3.5 py-2 text-xs font-bold text-white shadow-2xs transition hover:bg-[#00524C] disabled:opacity-60"
                >
                  {syncingOfficial ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5" />
                  )}
                  {syncingOfficial ? (
                    "Sincronizando..."
                  ) : (
                    <>
                      <span className="sm:hidden">Sincronizar Base Oficial</span>
                      <span className="hidden sm:inline">
                        Sincronizar Base Oficial MASC (Doc + LGMASC)
                      </span>
                    </>
                  )}
                </button>
              </div>

              {/* Paste from NotebookLM form */}
              <form
                onSubmit={handleIndexKnowledge}
                className="space-y-3 rounded-xl border border-[#DFD9D4] bg-[#FBF9F6] p-4"
              >
                <div className="flex items-center gap-2 text-xs font-bold text-[#1B1C1A]">
                  <BookOpen className="h-4 w-4 text-indigo-600" />
                  Indexar guía o notas desde NotebookLM / Manuales
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#55423D]">
                      Fuente / Cuaderno
                    </label>
                    <input
                      type="text"
                      value={docSourceName}
                      onChange={(e) => setDocSourceName(e.target.value)}
                      className="w-full rounded-lg border border-[#DFD9D4] bg-white px-2.5 py-1.5 text-base text-[#1B1C1A] sm:text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#55423D]">
                      Etapa
                    </label>
                    <select
                      value={docStage}
                      onChange={(e) => setDocStage(Number(e.target.value))}
                      className="w-full rounded-lg border border-[#DFD9D4] bg-white px-2.5 py-1.5 text-base text-[#1B1C1A] sm:text-xs"
                    >
                      {STAGE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#55423D]">
                      Categoría
                    </label>
                    <input
                      type="text"
                      value={docCategory}
                      onChange={(e) => setDocCategory(e.target.value)}
                      placeholder="notebooklm, dam, ley..."
                      className="w-full rounded-lg border border-[#DFD9D4] bg-white px-2.5 py-1.5 text-base text-[#1B1C1A] sm:text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[#55423D]">
                    Título del documento o criterio
                  </label>
                  <input
                    type="text"
                    value={docTitle}
                    onChange={(e) => setDocTitle(e.target.value)}
                    placeholder="Ej. Criterios del Asesor de Mediación para Preguntas Circulares"
                    className="w-full rounded-lg border border-[#DFD9D4] bg-white px-3 py-1.5 text-base text-[#1B1C1A] sm:text-xs"
                    required
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[#55423D]">
                    Contenido (se divide automáticamente en fragmentos vectoriales)
                  </label>
                  <textarea
                    rows={4}
                    value={docContent}
                    onChange={(e) => setDocContent(e.target.value)}
                    placeholder="Pega aquí resúmenes, artículos de la LGMASC, guiones o notas de tu cuaderno NotebookLM..."
                    className="w-full rounded-lg border border-[#DFD9D4] bg-white px-3 py-2 text-base text-[#1B1C1A] sm:text-xs"
                    required
                  />
                </div>

                <div className="flex items-center justify-between gap-2">
                  {docSuccess ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#006A63]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {docSuccess}
                    </span>
                  ) : (
                    <span className="text-[11px] text-[#55423D]">
                      Máximo 15 fragmentos por envío (~1,100 caracteres c/u).
                    </span>
                  )}
                  <button
                    type="submit"
                    disabled={savingDoc || !docTitle.trim() || docContent.trim().length < 15}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#00334F] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#00446A] disabled:opacity-50"
                  >
                    {savingDoc ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Database className="h-3.5 w-3.5" />
                    )}
                    Indexar en RAG
                  </button>
                </div>
              </form>

              {knowledgeError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                  {knowledgeError}
                </div>
              )}

              {loadingKnowledge ? (
                <div className="flex items-center justify-center py-8 text-xs text-[#55423D]">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Cargando base de conocimiento...
                </div>
              ) : (
                <div className="space-y-2.5">
                  {chunks.map((chunk) => {
                    const isOfficial = chunk.user_id === null;
                    return (
                      <div
                        key={chunk.id}
                        className="rounded-xl border border-[#DFD9D4] bg-white p-3.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {isOfficial ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#D8F3EF] px-2 py-0.5 text-[10px] font-bold text-[#004D47]">
                                <Shield className="h-3 w-3" />
                                Oficial MASC NL
                              </span>
                            ) : (
                              <span className="rounded-full bg-[#E0EFF8] px-2 py-0.5 text-[10px] font-bold text-[#00334F]">
                                {chunk.source_name}
                              </span>
                            )}
                            <span className="rounded-full bg-[#F5F3F0] px-2 py-0.5 text-[10px] font-semibold text-[#1B1C1A]">
                              {chunk.stage > 0 ? `Etapa ${chunk.stage}` : "Transversal"} ·{" "}
                              {chunk.category}
                            </span>
                          </div>
                          {!isOfficial && (
                            <button
                              type="button"
                              onClick={() => handleDeleteChunk(chunk.id)}
                              className="rounded-md p-1 text-[#7A655F] hover:bg-red-50 hover:text-red-600"
                              title="Eliminar fragmento propio"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                        <h3 className="mt-1.5 text-xs font-bold text-[#1B1C1A]">
                          {chunk.title}
                        </h3>
                        <p className="mt-1 line-clamp-4 whitespace-pre-line text-xs leading-relaxed text-[#55423D]">
                          {chunk.content}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
