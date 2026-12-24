"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowDownUp,
  ArrowUp,
  BookOpen,
  CheckCircle2,
  Circle,
  ClipboardList,
  FileSignature,
  HelpCircle,
  Lightbulb,
  Lock,
  Maximize2,
  Plus,
  Scale,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { getDamProgress, normalizeDamChecklist } from "@/lib/damStructure";
import type {
  AcuerdoColumnaRow,
  AgendaItem,
  CaucusMemory,
  ConvenioState,
  DamChecklist,
  InstitutionMode,
  InteresItem,
  MediationCase,
  OptionMatrixRow,
  RotafolioState,
  TipoCierre,
} from "@/types/mediation";

interface WorkspacePanelProps {
  mediationCase: MediationCase;
  rotafolio: RotafolioState;
  convenio: ConvenioState;
  damChecklist?: DamChecklist;
  tutorMode?: boolean;
  institutionMode?: InstitutionMode;
  currentStage?: number;
  caucusMemory?: CaucusMemory;
  activeTabOverride?: TabKey;
  onTabChange?: (tab: TabKey) => void;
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
    ejemplo:
      "Cuando menciona retrasos frecuentes, ¿a qué días u horarios se refiere exactamente?",
  },
  {
    tipo: "Reflexiva",
    uso: "Invitar a mirar necesidades propias a futuro",
    ejemplo: "¿Qué necesitaría usted para sentir tranquilidad en los próximos meses?",
  },
  {
    tipo: "Circular",
    uso: "Fomentar empatía hacia la perspectiva del otro o terceros (ej. NNA)",
    ejemplo:
      "¿Cómo cree que está viviendo esta situación la otra persona (o su hijo)?",
  },
  {
    tipo: "Hipotética",
    uso: "Destrabar posiciones rígidas y abrir opciones",
    ejemplo:
      "¿Qué pasaría si se acordara un calendario quincenal con aviso previo de 24 horas?",
  },
  {
    tipo: "Prueba de realidad",
    uso: "Evaluar viabilidad económica y logística de una propuesta",
    ejemplo:
      "Considerando sus gastos mensuales actuales, ¿ese monto resulta sostenible durante 6 meses?",
  },
];

const COMPLEXITY_ORDER: Record<AgendaItem["complejidad"], number> = {
  baja: 1,
  media: 2,
  alta: 3,
};

const OPTION_STATUS_LABEL: Record<
  NonNullable<OptionMatrixRow["estatus"]>,
  string
> = {
  lluvia: "Lluvia",
  en_evaluacion: "En evaluación",
  acordada: "Acordada",
  descartada: "Descartada",
};

const AGENDA_STATUS_LABEL: Record<
  NonNullable<AgendaItem["estado"]>,
  string
> = {
  pendiente: "Pendiente",
  en_curso: "En curso",
  acordado: "Acordado",
  sin_acuerdo: "Sin acuerdo",
};

export default function WorkspacePanel({
  mediationCase,
  rotafolio,
  convenio,
  damChecklist,
  tutorMode = false,
  institutionMode = "publico",
  currentStage = 1,
  caucusMemory,
  activeTabOverride,
  onTabChange,
  onUpdateRotafolio,
  onUpdateConvenio,
  onInsertPromptSuggestion,
}: WorkspacePanelProps) {
  const damProgress = getDamProgress(normalizeDamChecklist(damChecklist));
  const [showDamExamples, setShowDamExamples] = useState(false);
  const [internalActiveTab, setInternalActiveTab] = useState<TabKey>("ficha");
  const activeTab: TabKey = activeTabOverride ?? internalActiveTab;
  const setActiveTab = (tab: TabKey) => {
    setInternalActiveTab(tab);
    onTabChange?.(tab);
  };
  const [isBoardExpanded, setIsBoardExpanded] = useState(false);
  const [showTutorSuggestions, setShowTutorSuggestions] = useState(false);

  // Intereses form
  const [newInteresParte, setNewInteresParte] =
    useState<InteresItem["parte"]>("avatarA");
  const [newInteresTexto, setNewInteresTexto] = useState("");

  // Agenda form
  const [newTema, setNewTema] = useState("");
  const [newComplejidad, setNewComplejidad] =
    useState<AgendaItem["complejidad"]>("baja");

  // Option matrix form
  const [newOptionTemaId, setNewOptionTemaId] = useState("");
  const [newOptionCustomTema, setNewOptionCustomTema] = useState("");
  const [newOptionPropuestaPor, setNewOptionPropuestaPor] = useState<
    NonNullable<OptionMatrixRow["propuestaPor"]>
  >("avatarA");
  const [newOptionText, setNewOptionText] = useState("");
  const [expandedOptEval, setExpandedOptEval] = useState<Record<string, boolean>>(
    {}
  );

  // 5-column acuerdos form
  const [newAcuerdoTema, setNewAcuerdoTema] = useState("");

  const intereses = rotafolio.intereses ?? [];
  const acuerdosColumnas = rotafolio.acuerdosColumnas ?? [];
  const tipoCierre: TipoCierre = convenio.tipoCierre ?? "pendiente";

  const firstNameA = mediationCase.avatarA.nombre.split(" ")[0];
  const firstNameB = mediationCase.avatarB.nombre.split(" ")[0];

  // Close expanded board modal on Escape
  useEffect(() => {
    if (!isBoardExpanded) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsBoardExpanded(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isBoardExpanded]);

  // --- Intereses handlers ---
  const handleAddInteres = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newInteresTexto.trim();
    if (!trimmed) return;
    const nextItem: InteresItem = {
      id: `int-${Date.now()}`,
      parte: newInteresParte,
      texto: trimmed,
      validado: false,
    };
    onUpdateRotafolio({
      ...rotafolio,
      intereses: [...intereses, nextItem],
    });
    setNewInteresTexto("");
  };

  const handleToggleInteresValidado = (id: string) => {
    onUpdateRotafolio({
      ...rotafolio,
      intereses: intereses.map((item) =>
        item.id === id ? { ...item, validado: !item.validado } : item
      ),
    });
  };

  const handleRemoveInteres = (id: string) => {
    onUpdateRotafolio({
      ...rotafolio,
      intereses: intereses.filter((item) => item.id !== id),
    });
  };

  // --- Agenda handlers ---
  const handleAddAgendaItem = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTema.trim();
    if (!trimmed) return;
    const nextItem: AgendaItem = {
      id: `tema-${Date.now()}`,
      tema: trimmed,
      complejidad: newComplejidad,
      orden: rotafolio.agendaItems.length + 1,
      validadoA: false,
      validadoB: false,
      estado: "pendiente",
    };
    onUpdateRotafolio({
      ...rotafolio,
      agendaItems: [...rotafolio.agendaItems, nextItem],
    });
    setNewTema("");
  };

  const handleMoveAgendaItem = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= rotafolio.agendaItems.length) return;
    const copy = [...rotafolio.agendaItems];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIdx, 0, moved);
    const reordered = copy.map((item, idx) => ({ ...item, orden: idx + 1 }));
    onUpdateRotafolio({ ...rotafolio, agendaItems: reordered });
  };

  const handleSortAgendaByComplexity = () => {
    const sorted = [...rotafolio.agendaItems]
      .sort(
        (a, b) =>
          COMPLEXITY_ORDER[a.complejidad] - COMPLEXITY_ORDER[b.complejidad]
      )
      .map((item, idx) => ({ ...item, orden: idx + 1 }));
    onUpdateRotafolio({ ...rotafolio, agendaItems: sorted });
  };

  const handleUpdateAgendaItem = (
    id: string,
    patch: Partial<AgendaItem>
  ) => {
    onUpdateRotafolio({
      ...rotafolio,
      agendaItems: rotafolio.agendaItems.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    });
  };

  const handleRemoveAgendaItem = (id: string) => {
    const filtered = rotafolio.agendaItems
      .filter((item) => item.id !== id)
      .map((item, idx) => ({ ...item, orden: idx + 1 }));
    onUpdateRotafolio({ ...rotafolio, agendaItems: filtered });
  };

  // --- Option Matrix handlers ---
  const handleAddOptionRow = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOptionText.trim()) return;
    const linkedAgenda = rotafolio.agendaItems.find(
      (a) => a.id === newOptionTemaId
    );
    const temaLabel =
      linkedAgenda?.tema ||
      newOptionCustomTema.trim() ||
      rotafolio.agendaItems[0]?.tema ||
      "Tema general";
    const resolvedTemaId =
      linkedAgenda?.id || rotafolio.agendaItems[0]?.id || undefined;

    const row: OptionMatrixRow = {
      id: `opt-${Date.now()}`,
      temaId: resolvedTemaId,
      tema: temaLabel,
      propuestaPor: newOptionPropuestaPor,
      opcion: newOptionText.trim(),
      posturaA: "",
      posturaB: "",
      viabilidad: "",
      criterioObjetivo: "",
      ventajasDesventajas: "",
      estatus: "lluvia",
    };
    onUpdateRotafolio({
      ...rotafolio,
      optionMatrix: [...rotafolio.optionMatrix, row],
    });
    setNewOptionText("");
  };

  const handleUpdateOptionRow = (
    id: string,
    patch: Partial<OptionMatrixRow>
  ) => {
    onUpdateRotafolio({
      ...rotafolio,
      optionMatrix: rotafolio.optionMatrix.map((row) =>
        row.id === id ? { ...row, ...patch } : row
      ),
    });
  };

  const handleRemoveOptionRow = (id: string) => {
    onUpdateRotafolio({
      ...rotafolio,
      optionMatrix: rotafolio.optionMatrix.filter((row) => row.id !== id),
    });
  };

  // --- 5-Column Acuerdos handlers ---
  const handleAddAcuerdoColumna = (e?: React.FormEvent) => {
    e?.preventDefault();
    const tema =
      newAcuerdoTema.trim() ||
      rotafolio.agendaItems[acuerdosColumnas.length]?.tema ||
      `Tema ${acuerdosColumnas.length + 1}`;
    const row: AcuerdoColumnaRow = {
      id: `acuerdo-${Date.now()}`,
      tema,
      compromisoA: "",
      compromisoB: "",
      acuerdoAmbos: "",
    };
    onUpdateRotafolio({
      ...rotafolio,
      acuerdosColumnas: [...acuerdosColumnas, row],
    });
    setNewAcuerdoTema("");
  };

  const handleUpdateAcuerdoColumna = (
    id: string,
    patch: Partial<AcuerdoColumnaRow>
  ) => {
    onUpdateRotafolio({
      ...rotafolio,
      acuerdosColumnas: acuerdosColumnas.map((row) =>
        row.id === id ? { ...row, ...patch } : row
      ),
    });
  };

  const handleRemoveAcuerdoColumna = (id: string) => {
    onUpdateRotafolio({
      ...rotafolio,
      acuerdosColumnas: acuerdosColumnas.filter((row) => row.id !== id),
    });
  };

  // --- Tutor Quick Suggestions (hidden in Exam Mode) ---
  const tutorSuggestedIntereses: Array<{
    parte: InteresItem["parte"];
    texto: string;
  }> = [
    ...mediationCase.avatarA.interesesOcultos.slice(0, 2).map((texto) => ({
      parte: "avatarA" as const,
      texto,
    })),
    ...mediationCase.avatarB.interesesOcultos.slice(0, 2).map((texto) => ({
      parte: "avatarB" as const,
      texto,
    })),
  ];

  const tutorSuggestedThemes = mediationCase.temasPotencialesAgenda ?? [];

  const tutorSuggestedCriterios = Array.from(
    new Set([
      ...(mediationCase.avatarA.criteriosObjetivos ?? []),
      ...(mediationCase.avatarB.criteriosObjetivos ?? []),
    ])
  );

  // --- Convenio handlers ---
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

  // --- Render Pizarrón Content (shared between sidebar & expanded modal) ---
  const renderRotafolioContent = (expanded: boolean) => {
    // Group options by agenda tema (Tema | Opciones Parte A | Opciones Parte B)
    const groupsMap = new Map<
      string,
      {
        groupKey: string;
        temaLabel: string;
        optionsA: OptionMatrixRow[];
        optionsB: OptionMatrixRow[];
      }
    >();

    for (const agenda of rotafolio.agendaItems) {
      groupsMap.set(agenda.id, {
        groupKey: agenda.id,
        temaLabel: agenda.tema,
        optionsA: [],
        optionsB: [],
      });
    }

    for (const row of rotafolio.optionMatrix) {
      const matchedAgenda = row.temaId
        ? rotafolio.agendaItems.find((a) => a.id === row.temaId)
        : rotafolio.agendaItems.find(
            (a) => a.tema.toLowerCase() === row.tema.toLowerCase()
          );
      const key = matchedAgenda?.id ?? `custom:${row.tema}`;
      if (!groupsMap.has(key)) {
        groupsMap.set(key, {
          groupKey: key,
          temaLabel: matchedAgenda?.tema ?? row.tema,
          optionsA: [],
          optionsB: [],
        });
      }
      const grp = groupsMap.get(key)!;
      if (row.propuestaPor === "avatarB") {
        grp.optionsB.push(row);
      } else {
        grp.optionsA.push(row);
      }
    }

    const optionGroups = Array.from(groupsMap.values()).filter(
      (g) => g.optionsA.length > 0 || g.optionsB.length > 0
    );

    const renderOptionCard = (row: OptionMatrixRow) => {
      const isEvalOpen = expanded || Boolean(expandedOptEval[row.id]);
      const status = row.estatus ?? "lluvia";
      return (
        <div
          key={row.id}
          className="rounded-lg border border-[#DFD9D4] bg-white p-2 text-[11px] shadow-2xs"
        >
          <div className="flex items-start justify-between gap-1.5">
            <div className="min-w-0 flex-1">
              <div className="mb-1 flex flex-wrap items-center gap-1">
                <select
                  value={row.propuestaPor ?? "avatarA"}
                  onChange={(e) =>
                    handleUpdateOptionRow(row.id, {
                      propuestaPor: e.target
                        .value as OptionMatrixRow["propuestaPor"],
                    })
                  }
                  className="rounded border border-[#DFD9D4] bg-[#FBF9F6] px-1 py-0.5 text-[10px] font-semibold text-[#1B1C1A]"
                >
                  <option value="avatarA">{firstNameA} (A)</option>
                  <option value="avatarB">{firstNameB} (B)</option>
                  <option value="ambos">Ambos</option>
                </select>
                <select
                  value={status}
                  onChange={(e) =>
                    handleUpdateOptionRow(row.id, {
                      estatus: e.target.value as OptionMatrixRow["estatus"],
                    })
                  }
                  className={`rounded border px-1 py-0.5 text-[10px] font-bold ${
                    status === "acordada"
                      ? "border-[#006A63]/30 bg-[#D8F3EF] text-[#004D47]"
                      : status === "descartada"
                        ? "border-red-200 bg-red-50 text-red-700"
                        : status === "en_evaluacion"
                          ? "border-amber-300 bg-[#FEF3C7] text-[#78350F]"
                          : "border-[#DFD9D4] bg-[#FBF9F6] text-[#1B1C1A]"
                  }`}
                >
                  {(
                    Object.keys(OPTION_STATUS_LABEL) as Array<
                      keyof typeof OPTION_STATUS_LABEL
                    >
                  ).map((k) => (
                    <option key={k} value={k}>
                      {OPTION_STATUS_LABEL[k]}
                    </option>
                  ))}
                </select>
              </div>
              <p className="font-medium text-[#1B1C1A]">{row.opcion}</p>
            </div>
            <button
              type="button"
              onClick={() => handleRemoveOptionRow(row.id)}
              className="text-[#7A655F] hover:text-red-600"
              aria-label="Eliminar opción"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>

          {!expanded && (
            <button
              type="button"
              onClick={() =>
                setExpandedOptEval((prev) => ({
                  ...prev,
                  [row.id]: !prev[row.id],
                }))
              }
              className="mt-1.5 text-[10px] font-semibold text-[#00334F] hover:underline"
            >
              {isEvalOpen
                ? "Ocultar evaluación (Etapa 5)"
                : "Evaluar opción (criterio / viabilidad)"}
            </button>
          )}

          {isEvalOpen && (
            <div className="mt-2 space-y-1.5 border-t border-slate-100 pt-2">
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="text"
                  value={row.posturaA}
                  onChange={(e) =>
                    handleUpdateOptionRow(row.id, { posturaA: e.target.value })
                  }
                  placeholder={`Postura ${firstNameA}...`}
                  className="w-full rounded border border-[#DFD9D4] px-2 py-1 text-[10px] focus:border-[#006A63] focus:outline-none"
                />
                <input
                  type="text"
                  value={row.posturaB}
                  onChange={(e) =>
                    handleUpdateOptionRow(row.id, { posturaB: e.target.value })
                  }
                  placeholder={`Postura ${firstNameB}...`}
                  className="w-full rounded border border-[#DFD9D4] px-2 py-1 text-[10px] focus:border-[#006A63] focus:outline-none"
                />
              </div>
              <input
                type="text"
                value={row.criterioObjetivo ?? ""}
                onChange={(e) =>
                  handleUpdateOptionRow(row.id, {
                    criterioObjetivo: e.target.value,
                  })
                }
                placeholder="Criterio objetivo (ej. nómina, cotización, reglamento)"
                className="w-full rounded border border-[#DFD9D4] px-2 py-1 text-[10px] focus:border-[#006A63] focus:outline-none"
              />
              <input
                type="text"
                value={row.ventajasDesventajas ?? ""}
                onChange={(e) =>
                  handleUpdateOptionRow(row.id, {
                    ventajasDesventajas: e.target.value,
                  })
                }
                placeholder="Ventajas y desventajas"
                className="w-full rounded border border-[#DFD9D4] px-2 py-1 text-[10px] focus:border-[#006A63] focus:outline-none"
              />
              <input
                type="text"
                value={row.viabilidad}
                onChange={(e) =>
                  handleUpdateOptionRow(row.id, { viabilidad: e.target.value })
                }
                placeholder="Viabilidad / prueba de realidad / plan B"
                className="w-full rounded border border-[#DFD9D4] px-2 py-1 text-[10px] focus:border-[#006A63] focus:outline-none"
              />
            </div>
          )}
        </div>
      );
    };

    return (
      <div className="space-y-5">
        {/* Header toolbar: Expand + Tutor Suggestions */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-[11px] text-[#55423D]">
            Pizarrón colaborativo · Etapa actual:{" "}
            <strong className="text-[#1B1C1A]">{currentStage}/6</strong>
            {!tutorMode && (
              <span className="ml-1.5 rounded bg-[#F5F3F0] px-1.5 py-0.5 text-[10px] font-semibold text-[#55423D]">
                Modo Examen · 100% manual
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            {tutorMode && (
              <button
                type="button"
                onClick={() => setShowTutorSuggestions((v) => !v)}
                className="inline-flex items-center gap-1 rounded-md border border-[#00334F]/20 bg-[#E0EFF8] px-2 py-1 text-[10px] font-semibold text-[#00334F] hover:bg-[#E0EFF8]"
              >
                <Lightbulb className="h-3 w-3" />
                Sugerencias rápidas (Tutor)
              </button>
            )}
            {!expanded && (
              <button
                type="button"
                onClick={() => setIsBoardExpanded(true)}
                className="inline-flex items-center gap-1 rounded-md border border-[#DFD9D4] bg-[#5E1700] px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-[#7C2D12]"
              >
                <Maximize2 className="h-3 w-3" />
                Expandir Pizarrón
              </button>
            )}
          </div>
        </div>

        {/* Discrete Tutor Quick Suggestions Drawer (NEVER rendered in Exam Mode) */}
        {tutorMode && showTutorSuggestions && (
          <div className="rounded-lg border border-[#00334F]/20 bg-[#E0EFF8]/70 p-3 text-[11px]">
            <div className="mb-2 flex items-center justify-between">
              <span className="inline-flex items-center gap-1 font-bold text-[#00334F]">
                <Sparkles className="h-3.5 w-3.5" />
                Sugerencias de apoyo (solo Modo Tutor)
              </span>
              <button
                type="button"
                onClick={() => setShowTutorSuggestions(false)}
                className="text-indigo-500 hover:text-[#00334F]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="space-y-2">
              {tutorSuggestedIntereses.length > 0 && (
                <div>
                  <p className="mb-1 text-[10px] font-bold text-[#00334F] uppercase">
                    Intereses detectables (clic para insertar):
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {tutorSuggestedIntereses.map((s, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() =>
                          onUpdateRotafolio({
                            ...rotafolio,
                            intereses: [
                              ...intereses,
                              {
                                id: `int-sug-${Date.now()}-${idx}`,
                                parte: s.parte,
                                texto: s.texto,
                                validado: false,
                              },
                            ],
                          })
                        }
                        className="rounded border border-[#00334F]/20 bg-white px-2 py-0.5 text-left text-[10px] text-[#1B1C1A] hover:border-indigo-400 hover:bg-[#E0EFF8]"
                      >
                        + ({s.parte === "avatarA" ? firstNameA : firstNameB}){" "}
                        {s.texto.slice(0, 56)}
                        {s.texto.length > 56 ? "…" : ""}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {tutorSuggestedThemes.length > 0 && (
                <div>
                  <p className="mb-1 text-[10px] font-bold text-[#00334F] uppercase">
                    Temas neutrales sugeridos:
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {tutorSuggestedThemes.map((t, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() =>
                          onUpdateRotafolio({
                            ...rotafolio,
                            agendaItems: [
                              ...rotafolio.agendaItems,
                              {
                                id: `tema-sug-${Date.now()}-${idx}`,
                                tema: t.tema,
                                complejidad: t.complejidad,
                                orden: rotafolio.agendaItems.length + 1,
                                validadoA: false,
                                validadoB: false,
                                estado: "pendiente",
                              },
                            ],
                          })
                        }
                        className="rounded border border-[#00334F]/20 bg-white px-2 py-0.5 text-left text-[10px] text-[#1B1C1A] hover:border-indigo-400 hover:bg-[#E0EFF8]"
                      >
                        + [{t.complejidad}] {t.tema}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {tutorSuggestedCriterios.length > 0 && (
                <div>
                  <p className="mb-1 text-[10px] font-bold text-[#00334F] uppercase">
                    Criterios objetivos del caso (referencia Etapa 5):
                  </p>
                  <ul className="space-y-0.5 text-[10px] text-indigo-950">
                    {tutorSuggestedCriterios.map((c, idx) => (
                      <li key={idx}>• {c}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}

        {/* SECCIÓN 1: INTERESES Y NECESIDADES */}
        <section>
          <div className="mb-2">
            <h3 className="text-xs font-bold tracking-wide text-[#1B1C1A] uppercase">
              1. Intereses y Necesidades (Etapa 3)
            </h3>
            <p className="text-[11px] text-[#55423D]">
              Registra lo que realmente importa cuidar a cada parte y valida con ellas.
            </p>
          </div>

          <form onSubmit={handleAddInteres} className="space-y-1.5">
            <div className="flex flex-col gap-1.5 sm:flex-row">
              <select
                value={newInteresParte}
                onChange={(e) =>
                  setNewInteresParte(e.target.value as InteresItem["parte"])
                }
                className="rounded-lg border border-[#DFD9D4] bg-white px-2 py-1.5 text-base font-semibold text-[#1B1C1A] focus:border-[#006A63] focus:outline-none sm:text-xs"
              >
                <option value="avatarA">Parte A ({firstNameA})</option>
                <option value="avatarB">Parte B ({firstNameB})</option>
                <option value="comun">Comunes</option>
              </select>
              <div className="flex flex-1 gap-1.5">
              <input
                type="text"
                value={newInteresTexto}
                onChange={(e) => setNewInteresTexto(e.target.value)}
                placeholder="Ej. Certeza financiera, tranquilidad en horarios..."
                className="min-w-0 flex-1 rounded-lg border border-[#DFD9D4] px-2.5 py-1.5 text-base text-[#1B1C1A] focus:border-[#006A63] focus:outline-none sm:text-xs"
              />
              <button
                type="submit"
                aria-label="Agregar interés"
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#5E1700] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#7C2D12] sm:px-2.5"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
              </div>
            </div>
          </form>

          <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
            {(["avatarA", "avatarB", "comun"] as const).map((grupo) => {
              const items = intereses.filter((i) => i.parte === grupo);
              const title =
                grupo === "avatarA"
                  ? `Parte A (${firstNameA})`
                  : grupo === "avatarB"
                    ? `Parte B (${firstNameB})`
                    : "Comunes";
              return (
                <div
                  key={grupo}
                  className="rounded-lg border border-[#DFD9D4] bg-[#FBF9F6] p-2"
                >
                  <p className="mb-1.5 text-[10px] font-bold tracking-wide text-[#1B1C1A] uppercase">
                    {title} ({items.length})
                  </p>
                  {items.length === 0 ? (
                    <p className="text-[10px] italic text-[#7A655F]">
                      Sin registros
                    </p>
                  ) : (
                    <ul className="space-y-1.5">
                      {items.map((item) => (
                        <li
                          key={item.id}
                          className="flex items-start justify-between gap-1 rounded border border-[#DFD9D4] bg-white px-2 py-1 text-[11px]"
                        >
                          <button
                            type="button"
                            onClick={() => handleToggleInteresValidado(item.id)}
                            className="flex flex-1 items-start gap-1 text-left"
                            title="Marcar o desmarcar como validado con la parte"
                          >
                            {item.validado ? (
                              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#006A63]" />
                            ) : (
                              <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-300" />
                            )}
                            <span
                              className={
                                item.validado
                                  ? "font-medium text-[#004D47]"
                                  : "text-[#1B1C1A]"
                              }
                            >
                              {item.texto}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveInteres(item.id)}
                            className="text-[#7A655F] hover:text-red-600"
                            aria-label="Eliminar interés"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* SECCIÓN 2: AGENDA DE TEMAS NEUTRALES */}
        <section className="border-t border-[#DFD9D4] pt-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold tracking-wide text-[#1B1C1A] uppercase">
                2. Agenda de Temas Neutrales
              </h3>
              <p className="text-[11px] text-[#55423D]">
                Redacta sin culpabilizar, valida con A y B, y ordena con flechas o complejidad.
              </p>
            </div>
            {rotafolio.agendaItems.length > 1 && (
              <button
                type="button"
                onClick={handleSortAgendaByComplexity}
                className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#DFD9D4] bg-[#FBF9F6] px-2 py-1 text-[11px] font-semibold text-[#1B1C1A] hover:bg-[#F5F3F0]"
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
              className="w-full rounded-lg border border-[#DFD9D4] px-3 py-2 text-base text-[#1B1C1A] focus:border-[#006A63] focus:outline-none sm:text-xs"
            />
            <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-2">
              <select
                value={newComplejidad}
                onChange={(e) =>
                  setNewComplejidad(e.target.value as AgendaItem["complejidad"])
                }
                className="w-full rounded-lg border border-[#DFD9D4] bg-white px-2.5 py-1.5 text-base text-[#1B1C1A] focus:border-[#006A63] focus:outline-none sm:flex-1 sm:text-xs"
              >
                <option value="baja">Complejidad Baja (iniciar aquí)</option>
                <option value="media">Complejidad Media</option>
                <option value="alta">Complejidad Alta</option>
              </select>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#5E1700] px-3 py-2 text-xs font-semibold text-white hover:bg-[#7C2D12] sm:py-1.5"
              >
                <Plus className="h-3.5 w-3.5" />
                Agregar
              </button>
            </div>
          </form>

          <div className="mt-3 space-y-2">
            {rotafolio.agendaItems.length === 0 ? (
              <p className="rounded-lg border border-dashed border-[#DFD9D4] p-3 text-center text-xs text-[#7A655F]">
                Aún no registras temas en la agenda.
              </p>
            ) : (
              rotafolio.agendaItems.map((item, idx) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-[#DFD9D4] bg-[#FBF9F6] px-3 py-2 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <span className="mr-1.5 font-bold text-[#55423D]">
                        {idx + 1}.
                      </span>
                      <span className="font-medium text-[#1B1C1A]">
                        {item.tema}
                      </span>
                      <span
                        className={`ml-2 inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                          item.complejidad === "baja"
                            ? "bg-[#D8F3EF] text-[#004D47]"
                            : item.complejidad === "media"
                              ? "bg-[#FEF3C7] text-[#78350F]"
                              : "bg-red-100 text-red-800"
                        }`}
                      >
                        {item.complejidad}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleMoveAgendaItem(idx, -1)}
                        disabled={idx === 0}
                        className="rounded border border-[#DFD9D4] bg-white p-1.5 text-[#55423D] hover:bg-[#F5F3F0] disabled:opacity-30 sm:p-0.5"
                        aria-label="Subir tema"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveAgendaItem(idx, 1)}
                        disabled={idx === rotafolio.agendaItems.length - 1}
                        className="rounded border border-[#DFD9D4] bg-white p-1.5 text-[#55423D] hover:bg-[#F5F3F0] disabled:opacity-30 sm:p-0.5"
                        aria-label="Bajar tema"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveAgendaItem(item.id)}
                        className="ml-0.5 p-1.5 text-[#7A655F] hover:text-red-600 sm:p-0"
                        aria-label="Eliminar tema"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-3 border-t border-[#DFD9D4] pt-1.5 text-[10px]">
                    <label className="flex cursor-pointer items-center gap-1 font-semibold text-[#1B1C1A]">
                      <input
                        type="checkbox"
                        checked={Boolean(item.validadoA)}
                        onChange={(e) =>
                          handleUpdateAgendaItem(item.id, {
                            validadoA: e.target.checked,
                          })
                        }
                        className="h-4 w-4 accent-emerald-600 sm:h-3 sm:w-3"
                      />
                      Validado A
                    </label>
                    <label className="flex cursor-pointer items-center gap-1 font-semibold text-[#1B1C1A]">
                      <input
                        type="checkbox"
                        checked={Boolean(item.validadoB)}
                        onChange={(e) =>
                          handleUpdateAgendaItem(item.id, {
                            validadoB: e.target.checked,
                          })
                        }
                        className="h-4 w-4 accent-emerald-600 sm:h-3 sm:w-3"
                      />
                      Validado B
                    </label>
                    <select
                      value={item.estado ?? "pendiente"}
                      onChange={(e) =>
                        handleUpdateAgendaItem(item.id, {
                          estado: e.target.value as AgendaItem["estado"],
                        })
                      }
                      className="ml-auto rounded border border-[#DFD9D4] bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#1B1C1A]"
                    >
                      {(
                        Object.keys(AGENDA_STATUS_LABEL) as Array<
                          keyof typeof AGENDA_STATUS_LABEL
                        >
                      ).map((k) => (
                        <option key={k} value={k}>
                          {AGENDA_STATUS_LABEL[k]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* SECCIÓN 3: PIZARRÓN DE OPCIONES (ETAPA 4–5): TEMA | OPCIONES A | OPCIONES B */}
        <section className="border-t border-[#DFD9D4] pt-4">
          <h3 className="text-xs font-bold tracking-wide text-[#1B1C1A] uppercase">
            3. Pizarrón de Opciones (Etapa 4–5)
          </h3>
          <p className="mb-2 text-[11px] text-[#55423D]">
            Layout del Doc: <strong>Tema</strong> a la izquierda |{" "}
            <strong>Opciones Parte A</strong> | <strong>Opciones Parte B</strong>.
          </p>

          <form onSubmit={handleAddOptionRow} className="space-y-2">
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {rotafolio.agendaItems.length > 0 ? (
                <select
                  value={newOptionTemaId}
                  onChange={(e) => setNewOptionTemaId(e.target.value)}
                  className="rounded-lg border border-[#DFD9D4] bg-white px-2.5 py-1.5 text-base text-[#1B1C1A] focus:border-[#006A63] focus:outline-none sm:text-xs"
                >
                  {rotafolio.agendaItems.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.orden}. {a.tema}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={newOptionCustomTema}
                  onChange={(e) => setNewOptionCustomTema(e.target.value)}
                  placeholder="Tema (ej. Esquema de pagos)"
                  className="rounded-lg border border-[#DFD9D4] px-2.5 py-1.5 text-base text-[#1B1C1A] focus:border-[#006A63] focus:outline-none sm:text-xs"
                />
              )}
              <select
                value={newOptionPropuestaPor}
                onChange={(e) =>
                  setNewOptionPropuestaPor(
                    e.target.value as NonNullable<
                      OptionMatrixRow["propuestaPor"]
                    >
                  )
                }
                className="rounded-lg border border-[#DFD9D4] bg-white px-2.5 py-1.5 text-base font-semibold text-[#1B1C1A] focus:border-[#006A63] focus:outline-none sm:text-xs"
              >
                <option value="avatarA">Propuesta por Parte A ({firstNameA})</option>
                <option value="avatarB">Propuesta por Parte B ({firstNameB})</option>
                <option value="ambos">Propuesta combinada (Ambos)</option>
              </select>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={newOptionText}
                onChange={(e) => setNewOptionText(e.target.value)}
                placeholder="Nueva alternativa neutral generada por las partes..."
                className="min-w-0 flex-1 rounded-lg border border-[#DFD9D4] px-3 py-1.5 text-base text-[#1B1C1A] focus:border-[#006A63] focus:outline-none sm:text-xs"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-lg bg-[#006A63] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#00524C]"
              >
                <Plus className="h-3.5 w-3.5" />
                Añadir
              </button>
            </div>
          </form>

          <div className="mt-3 overflow-x-auto">
            {optionGroups.length > 0 && (
              <p className="mb-1.5 text-[10px] font-medium text-[#7A655F] sm:hidden">
                ↔ Desliza horizontalmente para ver todas las columnas
              </p>
            )}
            {optionGroups.length === 0 ? (
              <p className="rounded-lg border border-dashed border-[#DFD9D4] p-3 text-center text-xs text-[#7A655F]">
                Registra aquí las opciones de la lluvia de ideas.
              </p>
            ) : (
              <div className="min-w-[520px] overflow-hidden rounded-2xl border-2 border-slate-700 bg-white shadow-sm">
                {/* Navy Header matching official whiteboard design */}
                <div className="bg-[#164266] px-5 py-3 text-center text-white">
                  <p className="text-sm font-extrabold tracking-wide uppercase">
                    GENERACIÓN DE OPCIONES
                  </p>
                  <p className="text-[11px] text-sky-100">
                    Lluvia de ideas por tema • Crear sin evaluar
                  </p>
                </div>

                <div className="p-3 sm:p-4">
                  {/* Column Headings (no heavy vertical borders) */}
                  <div className="grid grid-cols-12 items-end gap-3 border-b border-[#DFD9D4] pb-2 text-center">
                    <div className="col-span-4 text-left text-[11px] font-extrabold tracking-wide text-[#164266] uppercase">
                      TEMAS A TRATAR
                    </div>
                    <div className="col-span-4">
                      <p className="text-xs font-extrabold tracking-wide text-[#164266] uppercase">
                        PARTE A
                      </p>
                      <p className="text-[10px] font-medium text-[#55423D]">
                        {mediationCase.avatarA.nombre}
                      </p>
                    </div>
                    <div className="col-span-4">
                      <p className="text-xs font-extrabold tracking-wide text-[#164266] uppercase">
                        PARTE B
                      </p>
                      <p className="text-[10px] font-medium text-[#55423D]">
                        {mediationCase.avatarB.nombre}
                      </p>
                    </div>
                  </div>

                  {/* Theme Rows */}
                  <div className="divide-y divide-slate-100">
                    {optionGroups.map((grp, idx) => (
                      <div
                        key={grp.groupKey}
                        className="grid grid-cols-12 items-start gap-3 py-3"
                      >
                        <div className="col-span-4 flex items-start gap-2.5">
                          <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-teal-700 text-xs font-extrabold text-white shadow-xs">
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold text-[#1B1C1A]">
                              Tema {idx + 1}
                            </p>
                            <p className="text-[11px] leading-snug text-[#55423D]">
                              {grp.temaLabel}
                            </p>
                          </div>
                        </div>

                        <div className="col-span-4 space-y-1.5">
                          {grp.optionsA.length === 0 ? (
                            <p className="text-[11px] italic text-slate-300">
                              • Sin opciones aún
                            </p>
                          ) : (
                            grp.optionsA.map((row) => (
                              <div
                                key={row.id}
                                className="flex items-start gap-1.5"
                              >
                                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-700" />
                                <div className="min-w-0 flex-1">
                                  {renderOptionCard(row)}
                                </div>
                              </div>
                            ))
                          )}
                        </div>

                        <div className="col-span-4 space-y-1.5">
                          {grp.optionsB.length === 0 ? (
                            <p className="text-[11px] italic text-slate-300">
                              • Sin opciones aún
                            </p>
                          ) : (
                            grp.optionsB.map((row) => (
                              <div
                                key={row.id}
                                className="flex items-start gap-1.5"
                              >
                                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-700" />
                                <div className="min-w-0 flex-1">
                                  {renderOptionCard(row)}
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Amber Footer */}
                <div className="border-t border-slate-100 bg-[#FBF9F6] px-4 py-2.5 text-center">
                  <p className="text-[11px] font-bold text-[#78350F]">
                    Turnos equilibrados • Varias opciones por tema • Sin evaluar
                    ni descartar todavía
                  </p>
                  <p className="text-[10px] text-amber-700/90">
                    La persona facilitadora registra en lenguaje neutral y no
                    propone la solución.
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* SECCIÓN 4: TABLA DE ACUERDOS 5 COLUMNAS */}
        <section className="border-t border-[#DFD9D4] pt-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold tracking-wide text-[#1B1C1A] uppercase">
                4. Tabla de Acuerdos (5 Columnas)
              </h3>
              <p className="text-[11px] text-[#55423D]">
                PARTE A | ACUERDOS | PARTE B | ACUERDOS | ACUERDOS AMBOS
              </p>
            </div>
          </div>

          <form
            onSubmit={handleAddAcuerdoColumna}
            className="mb-2.5 flex gap-2"
          >
            <input
              type="text"
              value={newAcuerdoTema}
              onChange={(e) => setNewAcuerdoTema(e.target.value)}
              placeholder="Tema o fila nueva de acuerdos..."
              className="flex-1 rounded-lg border border-[#DFD9D4] px-3 py-1.5 text-base text-[#1B1C1A] focus:border-[#006A63] focus:outline-none sm:text-xs"
            />
            <button
              type="submit"
              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#5E1700] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#7C2D12]"
            >
              <Plus className="h-3.5 w-3.5" />
              Fila
            </button>
          </form>

          {acuerdosColumnas.length === 0 ? (
            <p className="rounded-lg border border-dashed border-[#DFD9D4] p-3 text-center text-xs text-[#7A655F]">
              Agrega filas para sistematizar los compromisos de Parte A, Parte B y acuerdos conjuntos.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <p className="mb-1.5 text-[10px] font-medium text-[#7A655F] sm:hidden">
                ↔ Desliza horizontalmente para ver todas las columnas
              </p>
              <table className="w-full min-w-[560px] border-collapse overflow-hidden rounded-lg border border-[#DFD9D4] text-[11px]">
                <thead>
                  <tr className="bg-slate-800 text-left text-[10px] font-bold tracking-wide text-white uppercase">
                    <th className="border-r border-slate-700 px-2 py-2">
                      PARTE A
                    </th>
                    <th className="border-r border-slate-700 px-2 py-2">
                      ACUERDOS
                    </th>
                    <th className="border-r border-slate-700 px-2 py-2">
                      PARTE B
                    </th>
                    <th className="border-r border-slate-700 px-2 py-2">
                      ACUERDOS
                    </th>
                    <th className="px-2 py-2">ACUERDOS AMBOS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {acuerdosColumnas.map((row) => (
                    <tr key={row.id} className="align-top">
                      <td className="border-r border-[#DFD9D4] bg-[#FBF9F6] p-1.5">
                        <div className="mb-1 flex items-center justify-between gap-1">
                          <span className="text-[10px] font-bold text-[#1B1C1A]">
                            {firstNameA}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveAcuerdoColumna(row.id)}
                            className="text-[#7A655F] hover:text-red-600"
                            aria-label="Eliminar fila de acuerdos"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                        <input
                          type="text"
                          value={row.tema}
                          onChange={(e) =>
                            handleUpdateAcuerdoColumna(row.id, {
                              tema: e.target.value,
                            })
                          }
                          placeholder="Tema"
                          className="w-full rounded border border-[#DFD9D4] bg-white px-1.5 py-1 text-[10px] font-medium focus:border-[#006A63] focus:outline-none"
                        />
                      </td>
                      <td className="border-r border-[#DFD9D4] p-1.5">
                        <textarea
                          rows={2}
                          value={row.compromisoA}
                          onChange={(e) =>
                            handleUpdateAcuerdoColumna(row.id, {
                              compromisoA: e.target.value,
                            })
                          }
                          placeholder={`Acuerdo de ${firstNameA}...`}
                          className="w-full rounded border border-[#DFD9D4] px-1.5 py-1 text-[10px] focus:border-[#006A63] focus:outline-none"
                        />
                      </td>
                      <td className="border-r border-[#DFD9D4] bg-[#FBF9F6] p-1.5 text-[10px] font-bold text-[#1B1C1A]">
                        {firstNameB}
                      </td>
                      <td className="border-r border-[#DFD9D4] p-1.5">
                        <textarea
                          rows={2}
                          value={row.compromisoB}
                          onChange={(e) =>
                            handleUpdateAcuerdoColumna(row.id, {
                              compromisoB: e.target.value,
                            })
                          }
                          placeholder={`Acuerdo de ${firstNameB}...`}
                          className="w-full rounded border border-[#DFD9D4] px-1.5 py-1 text-[10px] focus:border-[#006A63] focus:outline-none"
                        />
                      </td>
                      <td className="p-1.5">
                        <textarea
                          rows={2}
                          value={row.acuerdoAmbos}
                          onChange={(e) =>
                            handleUpdateAcuerdoColumna(row.id, {
                              acuerdoAmbos: e.target.value,
                            })
                          }
                          placeholder="Acuerdo conjunto..."
                          className="w-full rounded border border-[#006A63]/20 bg-[#D8F3EF]/40 px-1.5 py-1 text-[10px] focus:border-[#006A63] focus:outline-none"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    );
  };

  return (
    <>
      <div className="flex h-full flex-col overflow-hidden rounded-xl border border-[#DFD9D4] bg-white">
        {/* Tabs Header */}
        <div className="grid grid-cols-3 border-b border-[#DFD9D4] bg-[#F5F3F0] p-1">
          <button
            type="button"
            onClick={() => setActiveTab("ficha")}
            className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold transition ${
              activeTab === "ficha"
                ? "border border-[#DFD9D4] bg-white text-[#5E1700]"
                : "text-[#55423D] hover:text-[#1B1C1A]"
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
                ? "border border-[#DFD9D4] bg-white text-[#5E1700]"
                : "text-[#55423D] hover:text-[#1B1C1A]"
            }`}
          >
            <ClipboardList className="h-3.5 w-3.5" />
            Rotafolio
            {rotafolio.agendaItems.length > 0 && (
              <span className="rounded-full bg-[#D8F3EF] px-1.5 font-mono text-[10px] font-semibold text-[#004D47] tabular-nums">
                {rotafolio.agendaItems.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("convenio")}
            className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold transition ${
              activeTab === "convenio"
                ? "border border-[#DFD9D4] bg-white text-[#5E1700]"
                : "text-[#55423D] hover:text-[#1B1C1A]"
            }`}
          >
            <FileSignature className="h-3.5 w-3.5" />
            Convenio
          </button>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-3.5">
          {/* TAB 1: FICHA DEL CASO */}
          {activeTab === "ficha" && (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#DFD9D4] bg-[#FBF9F6] p-3.5">
                <div className="mb-2 flex flex-wrap items-center gap-1.5">
                  <span className="rounded-full bg-[#D8F3EF] px-2.5 py-0.5 text-[11px] font-semibold text-[#004D47]">
                    {mediationCase.materia}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      institutionMode === "privado"
                        ? "bg-[#FEF3C7] text-[#78350F]"
                        : "bg-[#E0EFF8] text-[#00334F]"
                    }`}
                  >
                    {institutionMode === "privado"
                      ? "Centro Privado"
                      : "Centro Público PJNL"}
                  </span>
                  {mediationCase.involucraNNA && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-[11px] font-semibold text-[#78350F]">
                      <AlertTriangle className="h-3 w-3" />
                      Involucra NNA
                    </span>
                  )}
                </div>
                <h3 className="font-display text-base font-semibold text-[#1B1C1A]">
                  {mediationCase.titulo}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#55423D]">
                  {mediationCase.resumenPublico}
                </p>

                <div className="mt-3 grid grid-cols-1 gap-2 border-t border-[#DFD9D4] pt-3 sm:grid-cols-2">
                  <div className="rounded-lg border border-[#DFD9D4] bg-white p-2.5 text-xs">
                    <p className="font-semibold text-[#5E1700]">
                      Parte A: {mediationCase.avatarA.nombre}
                    </p>
                    <p className="text-[#55423D]">
                      {mediationCase.avatarA.edad} años ·{" "}
                      {mediationCase.avatarA.ocupacion}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#7A655F]">
                      {mediationCase.avatarA.relacionConContraparte}
                    </p>
                  </div>
                  <div className="rounded-md bg-white p-2 text-xs">
                    <p className="font-semibold text-[#1B1C1A]">
                      Parte B: {mediationCase.avatarB.nombre}
                    </p>
                    <p className="text-[#55423D]">
                      {mediationCase.avatarB.edad} años ·{" "}
                      {mediationCase.avatarB.ocupacion}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#55423D]">
                      {mediationCase.avatarB.relacionConContraparte}
                    </p>
                  </div>
                </div>
                <p className="mt-2 text-[11px] italic text-[#55423D]">
                  Nota: Los intereses y hechos ocultos de cada parte solo se descubrirán mediante preguntas estratégicas y escucha activa.
                </p>
              </div>

              {/* Resumen seguro de Caucus (si ocurrió alguno) */}
              {caucusMemory &&
                (caucusMemory.avatarA.ocurrido ||
                  caucusMemory.avatarB.ocurrido) && (
                  <div className="rounded-lg border border-[#00334F]/20 bg-[#E0EFF8]/60 p-3 text-xs">
                    <div className="mb-1.5 flex items-center gap-1.5 font-bold text-[#00334F]">
                      <Lock className="h-3.5 w-3.5" />
                      Registro de Caucus (solo autorizado para conjunta)
                    </div>
                    <div className="space-y-2 text-[11px]">
                      {(["avatarA", "avatarB"] as const).map((party) => {
                        const mem = caucusMemory[party];
                        if (!mem.ocurrido) return null;
                        const label =
                          party === "avatarA"
                            ? mediationCase.avatarA.nombre
                            : mediationCase.avatarB.nombre;
                        return (
                          <div
                            key={party}
                            className="rounded border border-[#00334F]/20 bg-white p-2"
                          >
                            <p className="font-semibold text-[#1B1C1A]">
                              {label}{" "}
                              <span className="font-normal text-[#55423D]">
                                ({mem.turnos} turnos privados)
                              </span>
                            </p>
                            {mem.autorizadoCompartir.length > 0 ? (
                              <ul className="mt-1 space-y-0.5 text-[#004D47]">
                                {mem.autorizadoCompartir.map((line, i) => (
                                  <li key={i}>• Autorizado: {line}</li>
                                ))}
                              </ul>
                            ) : (
                              <p className="mt-0.5 italic text-[#55423D]">
                                Sin información autorizada para compartir aún.
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

              {/* Guía Oficial DAM (1.1 a 1.7) */}
              <div className="rounded-lg border border-[#006A63]/20 bg-[#D8F3EF]/55 p-3.5">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#004D47]">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-[#006A63]" />
                    Guía Oficial DAM (1.1 – 1.7)
                  </span>
                  <div className="flex items-center gap-1.5">
                    {tutorMode && (
                      <button
                        type="button"
                        onClick={() => setShowDamExamples((v) => !v)}
                        className="rounded-md border border-[#006A63]/30 bg-white px-2 py-0.5 text-[10px] font-semibold text-[#004D47] hover:bg-[#D8F3EF]"
                      >
                        {showDamExamples ? "Ocultar ejemplos" : "Ver ejemplos"}
                      </button>
                    )}
                    <span className="rounded-full bg-[#D8F3EF] px-2 py-0.5 text-[10px] font-bold text-[#004D47]">
                      {damProgress.completedSubitems}/{damProgress.totalSubitems}{" "}
                      ({damProgress.pct}%)
                    </span>
                  </div>
                </div>
                <div className="space-y-2.5">
                  {damProgress.sections.map((sec) => (
                    <div
                      key={sec.code}
                      className="rounded-md border border-[#006A63]/20 bg-white/90 p-2.5"
                    >
                      <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold text-[#1B1C1A]">
                        <span>
                          {sec.code} {sec.title}
                        </span>
                        <span
                          className={
                            sec.isComplete
                              ? "text-[#006A63]"
                              : sec.doneCount > 0
                                ? "text-amber-600"
                                : "text-[#7A655F]"
                          }
                        >
                          {sec.doneCount}/{sec.totalCount}
                        </span>
                      </div>
                      {tutorMode && showDamExamples && sec.introExample && (
                        <div className="mb-1.5 flex items-start justify-between gap-2 rounded bg-[#D8F3EF]/80 px-2 py-1 text-[10px] italic text-[#004D47]">
                          <span>&ldquo;{sec.introExample}&rdquo;</span>
                          {onInsertPromptSuggestion && (
                            <button
                              type="button"
                              onClick={() =>
                                onInsertPromptSuggestion(sec.introExample!)
                              }
                              className="shrink-0 font-sans font-bold text-[#006A63] not-italic hover:underline"
                            >
                              Usar
                            </button>
                          )}
                        </div>
                      )}
                      <ul className="space-y-1.5 text-[11px] text-[#1B1C1A]">
                        {sec.items.map((item) => (
                          <li key={item.key} className="space-y-1">
                            <div
                              className={`flex items-start gap-1.5 ${
                                item.done ? "text-[#004D47]" : "text-[#55423D]"
                              }`}
                            >
                              {item.done ? (
                                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#006A63]" />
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
                              <div className="ml-5 flex items-start justify-between gap-2 rounded bg-[#FBF9F6] px-2 py-1 text-[10px] italic text-[#55423D]">
                                <span>&ldquo;{item.example}&rdquo;</span>
                                {onInsertPromptSuggestion && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onInsertPromptSuggestion(item.example)
                                    }
                                    className="shrink-0 font-sans font-bold text-[#006A63] not-italic hover:underline"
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
              <div className="rounded-lg border border-[#DFD9D4] p-3.5">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[#1B1C1A]">
                  <HelpCircle className="h-4 w-4 text-[#1B1C1A]" />
                  Tipos de Preguntas Estratégicas
                </div>
                <div className="space-y-2">
                  {QUESTION_GUIDES.map((q) => (
                    <div
                      key={q.tipo}
                      className="rounded-lg border border-slate-100 bg-[#FBF9F6] p-2.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#1B1C1A]">
                          {q.tipo}
                        </span>
                        {onInsertPromptSuggestion && (
                          <button
                            type="button"
                            onClick={() => onInsertPromptSuggestion(q.ejemplo)}
                            className="text-[11px] font-semibold text-[#006A63] hover:underline"
                          >
                            Usar ejemplo
                          </button>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#55423D]">
                        {q.uso}
                      </p>
                      <p className="mt-1 italic text-[#1B1C1A]">
                        &ldquo;{q.ejemplo}&rdquo;
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: ROTAFOLIO DIGITAL */}
          {activeTab === "rotafolio" && renderRotafolioContent(false)}

          {/* TAB 3: CONVENIO / CIERRE (ETAPA 6) */}
          {activeTab === "convenio" && (
            <div className="space-y-4">
              {/* Tipo de cierre */}
              <div className="rounded-lg border border-[#DFD9D4] bg-[#FBF9F6] p-3">
                <label className="mb-1.5 block text-xs font-bold text-[#1B1C1A]">
                  Tipo de Cierre (Etapa 6)
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { value: "pendiente", label: "Pendiente" },
                      { value: "acuerdo_total", label: "Acuerdo total" },
                      { value: "acuerdo_parcial", label: "Acuerdo parcial" },
                      { value: "sin_acuerdo", label: "Sin acuerdo" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        onUpdateConvenio({ ...convenio, tipoCierre: opt.value })
                      }
                      className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                        tipoCierre === opt.value
                          ? opt.value === "sin_acuerdo"
                            ? "border-amber-500 bg-amber-600 text-white"
                            : "border-[#006A63] bg-[#006A63] text-white"
                          : "border-[#DFD9D4] bg-white text-[#1B1C1A] hover:bg-[#F5F3F0]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Alerta NNA 30 días hábiles (Art. 97 LGMASC destacado cuando privado + NNA) */}
              {mediationCase.involucraNNA && (
                <div
                  className={`rounded-lg border p-3 text-xs ${
                    institutionMode === "privado"
                      ? "border-red-300 bg-red-50 text-red-950"
                      : "border-amber-300 bg-[#FEF3C7] text-amber-950"
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <AlertTriangle
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        institutionMode === "privado"
                          ? "text-red-600"
                          : "text-amber-600"
                      }`}
                    />
                    <div>
                      <p className="font-bold">
                        {institutionMode === "privado"
                          ? "OBLIGATORIO Art. 97 LGMASC — Validación 30 días hábiles (Privado + NNA)"
                          : "Alerta LGMASC — Caso con NNA (Interés Superior de la Niñez)"}
                      </p>
                      <p className="mt-1 leading-relaxed">
                        {institutionMode === "privado" ? (
                          <>
                            Al tratarse de un{" "}
                            <strong>facilitador/centro privado</strong> con
                            derechos de Niñas, Niños o Adolescentes, conforme al{" "}
                            <strong>Art. 97 LGMASC</strong> el convenio debe
                            someterse a{" "}
                            <strong>
                              validación ante Centro Público / órgano
                              jurisdiccional competente en 30 días hábiles
                            </strong>
                            .
                          </>
                        ) : (
                          <>
                            Al involucrar derechos de Niñas, Niños o
                            Adolescentes, el convenio debe salvaguardar su
                            Interés Superior y cumplir la revisión/validación
                            correspondiente dentro de{" "}
                            <strong>30 días hábiles</strong> para plenos
                            efectos.
                          </>
                        )}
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
                          className={`h-3.5 w-3.5 ${
                            institutionMode === "privado"
                              ? "accent-red-600"
                              : "accent-amber-600"
                          }`}
                        />
                        Verificado e informado a las partes (Art. 97)
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {/* Campos específicos para acuerdo parcial o sin acuerdo (6.7) */}
              {(tipoCierre === "acuerdo_parcial" ||
                tipoCierre === "sin_acuerdo") && (
                <div className="space-y-3 rounded-lg border border-amber-300 bg-[#FEF3C7]/70 p-3 text-xs">
                  <p className="font-bold text-amber-950">
                    Cierre respetuoso (6.7) —{" "}
                    {tipoCierre === "acuerdo_parcial"
                      ? "Acuerdo parcial"
                      : "Sin acuerdo"}
                  </p>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-amber-950">
                      Temas pendientes
                    </label>
                    <textarea
                      rows={2}
                      value={convenio.temasPendientes ?? ""}
                      onChange={(e) =>
                        onUpdateConvenio({
                          ...convenio,
                          temasPendientes: e.target.value,
                        })
                      }
                      placeholder="Anota los temas que quedaron sin resolver o para una sesión posterior..."
                      className="w-full rounded border border-[#B45309]/25 bg-white p-2 text-base text-[#1B1C1A] sm:text-xs focus:border-amber-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-amber-950">
                      Motivo / cierre sin acuerdo (resguardando confidencialidad)
                    </label>
                    <textarea
                      rows={2}
                      value={convenio.motivoSinAcuerdo ?? ""}
                      onChange={(e) =>
                        onUpdateConvenio({
                          ...convenio,
                          motivoSinAcuerdo: e.target.value,
                        })
                      }
                      placeholder="Sin revelar confidencias ni culpar a ninguna parte..."
                      className="w-full rounded border border-[#B45309]/25 bg-white p-2 text-base text-[#1B1C1A] sm:text-xs focus:border-amber-600 focus:outline-none"
                    />
                  </div>
                  <label className="flex cursor-pointer items-center gap-2 font-semibold text-amber-950">
                    <input
                      type="checkbox"
                      checked={Boolean(convenio.constanciaSinAcuerdoConfirmada)}
                      onChange={(e) =>
                        onUpdateConvenio({
                          ...convenio,
                          constanciaSinAcuerdoConfirmada: e.target.checked,
                        })
                      }
                      className="h-3.5 w-3.5 accent-amber-600"
                    />
                    Emitir constancia cuidando confidencialidad y dejar vías abiertas (6.7)
                  </label>
                </div>
              )}

              {/* Declaraciones */}
              <div>
                <label className="mb-1 block text-xs font-bold text-[#1B1C1A]">
                  Declaraciones Generales
                </label>
                <textarea
                  rows={3}
                  value={convenio.declaraciones}
                  onChange={(e) =>
                    onUpdateConvenio({
                      ...convenio,
                      declaraciones: e.target.value,
                    })
                  }
                  placeholder={`Manifiestan ${mediationCase.avatarA.nombre} y ${mediationCase.avatarB.nombre} que acuden de forma voluntaria, libre de coacción, conforme a la LGMASC...`}
                  className="w-full rounded-lg border border-[#DFD9D4] p-2.5 text-base text-[#1B1C1A] focus:border-[#006A63] focus:outline-none sm:text-xs"
                />
              </div>

              {/* BLOQUE A: Obligaciones concretas ejecutables */}
              <div className="rounded-lg border border-[#006A63]/20 bg-[#D8F3EF]/40 p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-bold text-[#004D47]">
                      Obligaciones concretas ejecutables (5W)
                    </h3>
                    <p className="text-[10px] text-[#004D47]">
                      Qué · Quién · Cómo · Cuándo · Dónde (exigibles por Art. 98)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddClause}
                    className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#006A63] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#00524C]"
                  >
                    <Plus className="h-3 w-3" />
                    Cláusula
                  </button>
                </div>

                <div className="space-y-2.5">
                  {convenio.clausulas.map((clausula, idx) => (
                    <div
                      key={clausula.id}
                      className="rounded-lg border border-[#006A63]/20 bg-white p-2.5 text-xs"
                    >
                      <div className="mb-2 flex items-center justify-between">
                        <span className="font-bold text-[#1B1C1A]">
                          Cláusula ejecutable {idx + 1}
                        </span>
                        {convenio.clausulas.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveClause(clausula.id)}
                            className="text-[#7A655F] hover:text-red-600"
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
                          className="w-full rounded border border-[#DFD9D4] bg-white px-2.5 py-1.5 text-base sm:text-xs focus:border-[#006A63] focus:outline-none"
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
                            className="w-full rounded border border-[#DFD9D4] bg-white px-2.5 py-1.5 text-base sm:text-xs focus:border-[#006A63] focus:outline-none"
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
                            className="w-full rounded border border-[#DFD9D4] bg-white px-2.5 py-1.5 text-base sm:text-xs focus:border-[#006A63] focus:outline-none"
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
                            className="w-full rounded border border-[#DFD9D4] bg-white px-2.5 py-1.5 text-base sm:text-xs focus:border-[#006A63] focus:outline-none"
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
                            className="w-full rounded border border-[#DFD9D4] bg-white px-2.5 py-1.5 text-base sm:text-xs focus:border-[#006A63] focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Plan B de contingencia */}
                <div className="mt-3">
                  <label className="mb-1 block text-xs font-bold text-[#004D47]">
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
                    placeholder="Ej. En caso de retraso por causa justificada, se avisará con 24 h de anticipación y se reagendará en 48 h o se regresará a mediación..."
                    className="w-full rounded-lg border border-[#006A63]/20 bg-white p-2 text-base text-[#1B1C1A] sm:text-xs focus:border-[#006A63] focus:outline-none"
                  />
                </div>
              </div>

              {/* BLOQUE B: Compromisos generales / morales (6.3) */}
              <div className="rounded-lg border border-[#DFD9D4] bg-[#FBF9F6]/90 p-3">
                <label className="mb-0.5 block text-xs font-bold text-[#1B1C1A]">
                  Compromisos generales / morales (6.3)
                </label>
                <p className="mb-1.5 text-[10px] text-[#55423D]">
                  Dependen principalmente del cumplimiento voluntario (ej. respeto mutuo, cordialidad). No sustituyen obligaciones concretas.
                </p>
                <textarea
                  rows={2}
                  value={convenio.clausulasMorales ?? ""}
                  onChange={(e) =>
                    onUpdateConvenio({
                      ...convenio,
                      clausulasMorales: e.target.value,
                    })
                  }
                  placeholder="Ej. Ambas partes procurarán comunicarse con respeto y evitar descalificaciones..."
                  className="w-full rounded-lg border border-[#DFD9D4] bg-white p-2 text-base text-[#1B1C1A] sm:text-xs focus:border-slate-500 focus:outline-none"
                />
              </div>

              {/* Verificaciones legales y aceptación libre */}
              <div className="rounded-lg border border-[#DFD9D4] bg-[#FBF9F6] p-3 text-xs">
                <div className="flex items-start gap-2">
                  <Scale className="mt-0.5 h-4 w-4 shrink-0 text-[#1B1C1A]" />
                  <div className="w-full space-y-2">
                    <p className="font-bold text-[#1B1C1A]">
                      Verificaciones Jurídicas y Aceptación Libre (6.3–6.5)
                    </p>
                    <p className="leading-relaxed text-[#55423D]">
                      El convenio celebrado y suscrito conforme a la ley tiene
                      efectos de <strong>cosa juzgada (Art. 98 LGMASC)</strong>,
                      equivalente a sentencia ejecutoriada.
                    </p>
                    <label className="flex cursor-pointer items-center gap-2 font-semibold text-[#1B1C1A]">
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
                      Expliqué efectos de cosa juzgada (Art. 98 LGMASC)
                    </label>
                    <label className="flex cursor-pointer items-center gap-2 font-semibold text-[#1B1C1A]">
                      <input
                        type="checkbox"
                        checked={Boolean(
                          convenio.avisoEjecucionIncumplimientoConfirmado
                        )}
                        onChange={(e) =>
                          onUpdateConvenio({
                            ...convenio,
                            avisoEjecucionIncumplimientoConfirmado:
                              e.target.checked,
                          })
                        }
                        className="h-3.5 w-3.5 accent-emerald-600"
                      />
                      Expliqué vías de ejecución en caso de incumplimiento
                    </label>
                    <label className="flex cursor-pointer items-center gap-2 font-semibold text-[#1B1C1A]">
                      <input
                        type="checkbox"
                        checked={Boolean(convenio.confirmacionLibreA)}
                        onChange={(e) =>
                          onUpdateConvenio({
                            ...convenio,
                            confirmacionLibreA: e.target.checked,
                          })
                        }
                        className="h-3.5 w-3.5 accent-emerald-600"
                      />
                      Confirmación libre y expresa de {firstNameA} (6.4)
                    </label>
                    <label className="flex cursor-pointer items-center gap-2 font-semibold text-[#1B1C1A]">
                      <input
                        type="checkbox"
                        checked={Boolean(convenio.confirmacionLibreB)}
                        onChange={(e) =>
                          onUpdateConvenio({
                            ...convenio,
                            confirmacionLibreB: e.target.checked,
                          })
                        }
                        className="h-3.5 w-3.5 accent-emerald-600"
                      />
                      Confirmación libre y expresa de {firstNameB} (6.4)
                    </label>
                    <label className="flex cursor-pointer items-center gap-2 font-semibold text-[#1B1C1A]">
                      <input
                        type="checkbox"
                        checked={Boolean(
                          convenio.verificacionLeyTercerosConfirmada
                        )}
                        onChange={(e) =>
                          onUpdateConvenio({
                            ...convenio,
                            verificacionLeyTercerosConfirmada: e.target.checked,
                          })
                        }
                        className="h-3.5 w-3.5 accent-emerald-600"
                      />
                      Verifiqué respeto a la ley y derechos de terceros (6.5)
                    </label>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modal Expandir Pizarrón */}
      {isBoardExpanded && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B1C1A]/45 p-2 backdrop-blur-xs sm:p-4"
          onClick={() => setIsBoardExpanded(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Pizarrón completo de mediación"
        >
          <div
            className="flex max-h-[90vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-[#DFD9D4] bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#DFD9D4] bg-[#5E1700] px-5 py-3 text-white">
              <div className="flex items-center gap-2">
                <ClipboardList className="h-4 w-4 text-emerald-400" />
                <h2 className="text-sm font-bold">
                  Pizarrón Completo — {mediationCase.titulo}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsBoardExpanded(false)}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-200 hover:bg-slate-700"
              >
                <X className="h-3.5 w-3.5" />
                Cerrar (Esc)
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 sm:p-5">
              {renderRotafolioContent(true)}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
