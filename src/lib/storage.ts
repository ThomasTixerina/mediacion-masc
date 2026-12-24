import {
  normalizeStageChecklists,
  syncLegacyNarrationChecklist,
} from "@/lib/stageStructure";
import {
  DEFAULT_CAUCUS_MEMORY,
  DEFAULT_STAGE_ALERTS,
  type AcuerdoColumnaRow,
  type AgendaItem,
  type CaucusMemory,
  type CaucusPartyMemory,
  type ConvenioClause,
  type ConvenioState,
  type InitialStage,
  type InstitutionMode,
  type InteresItem,
  type MediationCase,
  type MediationSessionRecord,
  type OptionMatrixRow,
  type RotafolioState,
  type StageAlerts,
  type StageTimestamps,
  type TipoCierre,
} from "@/types/mediation";

const STORAGE_KEYS = {
  SESSIONS: "lgmasc_sim_sessions_v1",
  CUSTOM_CASES: "lgmasc_sim_custom_cases_v1",
  ACTIVE_SESSION: "lgmasc_sim_active_session_v1",
} as const;

export function createEmptyRotafolio(): RotafolioState {
  return {
    agendaItems: [],
    optionMatrix: [],
    intereses: [],
    acuerdosColumnas: [],
  };
}

export function createEmptyConvenio(): ConvenioState {
  return {
    declaraciones: "",
    clausulas: [
      {
        id: "clausula-1",
        que: "",
        quien: "",
        como: "",
        cuando: "",
        donde: "",
      },
    ],
    planContingencia: "",
    avisoCosaJuzgadaConfirmado: false,
    alertaValidacionNNAConfirmada: false,
    tipoCierre: "pendiente",
    clausulasMorales: "",
    temasPendientes: "",
    motivoSinAcuerdo: "",
    avisoEjecucionIncumplimientoConfirmado: false,
    confirmacionLibreA: false,
    confirmacionLibreB: false,
    verificacionLeyTercerosConfirmada: false,
    constanciaSinAcuerdoConfirmada: false,
  };
}

export function normalizeRotafolio(raw: unknown): RotafolioState {
  const empty = createEmptyRotafolio();
  if (!raw || typeof raw !== "object") {
    return empty;
  }
  const obj = raw as Record<string, unknown>;

  const agendaItems: AgendaItem[] = Array.isArray(obj.agendaItems)
    ? obj.agendaItems
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
        .map((item, idx) => {
          const complejidad =
            item.complejidad === "baja" ||
            item.complejidad === "media" ||
            item.complejidad === "alta"
              ? item.complejidad
              : "media";
          const estado =
            item.estado === "pendiente" ||
            item.estado === "en_curso" ||
            item.estado === "acordado" ||
            item.estado === "sin_acuerdo"
              ? item.estado
              : undefined;
          return {
            id: typeof item.id === "string" ? item.id : `agenda-${idx + 1}`,
            tema: typeof item.tema === "string" ? item.tema : "",
            complejidad,
            orden: typeof item.orden === "number" ? item.orden : idx + 1,
            ...(typeof item.validadoA === "boolean"
              ? { validadoA: item.validadoA }
              : {}),
            ...(typeof item.validadoB === "boolean"
              ? { validadoB: item.validadoB }
              : {}),
            ...(estado ? { estado } : {}),
          };
        })
    : [];

  const optionMatrix: OptionMatrixRow[] = Array.isArray(obj.optionMatrix)
    ? obj.optionMatrix
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
        .map((item, idx) => {
          const propuestaPor =
            item.propuestaPor === "avatarA" ||
            item.propuestaPor === "avatarB" ||
            item.propuestaPor === "ambos"
              ? item.propuestaPor
              : undefined;
          const estatus =
            item.estatus === "lluvia" ||
            item.estatus === "en_evaluacion" ||
            item.estatus === "acordada" ||
            item.estatus === "descartada"
              ? item.estatus
              : undefined;
          return {
            id: typeof item.id === "string" ? item.id : `opcion-${idx + 1}`,
            tema: typeof item.tema === "string" ? item.tema : "",
            opcion: typeof item.opcion === "string" ? item.opcion : "",
            posturaA: typeof item.posturaA === "string" ? item.posturaA : "",
            posturaB: typeof item.posturaB === "string" ? item.posturaB : "",
            viabilidad:
              typeof item.viabilidad === "string" ? item.viabilidad : "",
            ...(typeof item.temaId === "string" ? { temaId: item.temaId } : {}),
            ...(propuestaPor ? { propuestaPor } : {}),
            ...(typeof item.criterioObjetivo === "string"
              ? { criterioObjetivo: item.criterioObjetivo }
              : {}),
            ...(typeof item.ventajasDesventajas === "string"
              ? { ventajasDesventajas: item.ventajasDesventajas }
              : {}),
            ...(estatus ? { estatus } : {}),
          };
        })
    : [];

  const intereses: InteresItem[] = Array.isArray(obj.intereses)
    ? obj.intereses
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
        .map((item, idx) => ({
          id: typeof item.id === "string" ? item.id : `interes-${idx + 1}`,
          parte:
            item.parte === "avatarA" ||
            item.parte === "avatarB" ||
            item.parte === "comun"
              ? item.parte
              : "comun",
          texto: typeof item.texto === "string" ? item.texto : "",
          validado: Boolean(item.validado),
        }))
    : [];

  const acuerdosColumnas: AcuerdoColumnaRow[] = Array.isArray(
    obj.acuerdosColumnas
  )
    ? obj.acuerdosColumnas
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
        .map((item, idx) => ({
          id: typeof item.id === "string" ? item.id : `acuerdo-col-${idx + 1}`,
          tema: typeof item.tema === "string" ? item.tema : "",
          compromisoA:
            typeof item.compromisoA === "string" ? item.compromisoA : "",
          compromisoB:
            typeof item.compromisoB === "string" ? item.compromisoB : "",
          acuerdoAmbos:
            typeof item.acuerdoAmbos === "string" ? item.acuerdoAmbos : "",
        }))
    : [];

  return {
    agendaItems,
    optionMatrix,
    intereses,
    acuerdosColumnas,
  };
}

export function normalizeConvenio(raw: unknown): ConvenioState {
  const empty = createEmptyConvenio();
  if (!raw || typeof raw !== "object") {
    return empty;
  }
  const obj = raw as Record<string, unknown>;

  const clausulas: ConvenioClause[] =
    Array.isArray(obj.clausulas) && obj.clausulas.length > 0
      ? obj.clausulas
          .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
          .map((item, idx) => ({
            id: typeof item.id === "string" ? item.id : `clausula-${idx + 1}`,
            que: typeof item.que === "string" ? item.que : "",
            quien: typeof item.quien === "string" ? item.quien : "",
            como: typeof item.como === "string" ? item.como : "",
            cuando: typeof item.cuando === "string" ? item.cuando : "",
            donde: typeof item.donde === "string" ? item.donde : "",
          }))
      : empty.clausulas;

  const tipoCierre: TipoCierre =
    obj.tipoCierre === "pendiente" ||
    obj.tipoCierre === "acuerdo_total" ||
    obj.tipoCierre === "acuerdo_parcial" ||
    obj.tipoCierre === "sin_acuerdo"
      ? obj.tipoCierre
      : "pendiente";

  return {
    declaraciones:
      typeof obj.declaraciones === "string" ? obj.declaraciones : "",
    clausulas,
    planContingencia:
      typeof obj.planContingencia === "string" ? obj.planContingencia : "",
    avisoCosaJuzgadaConfirmado: Boolean(obj.avisoCosaJuzgadaConfirmado),
    alertaValidacionNNAConfirmada: Boolean(obj.alertaValidacionNNAConfirmada),
    tipoCierre,
    clausulasMorales:
      typeof obj.clausulasMorales === "string" ? obj.clausulasMorales : "",
    temasPendientes:
      typeof obj.temasPendientes === "string" ? obj.temasPendientes : "",
    motivoSinAcuerdo:
      typeof obj.motivoSinAcuerdo === "string" ? obj.motivoSinAcuerdo : "",
    avisoEjecucionIncumplimientoConfirmado: Boolean(
      obj.avisoEjecucionIncumplimientoConfirmado
    ),
    confirmacionLibreA: Boolean(obj.confirmacionLibreA),
    confirmacionLibreB: Boolean(obj.confirmacionLibreB),
    verificacionLeyTercerosConfirmada: Boolean(
      obj.verificacionLeyTercerosConfirmada
    ),
    constanciaSinAcuerdoConfirmada: Boolean(
      obj.constanciaSinAcuerdoConfirmada
    ),
  };
}

function normalizeStageAlerts(raw: unknown): StageAlerts {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_STAGE_ALERTS };
  }
  const obj = raw as Record<string, unknown>;
  return {
    interrupcionOcurrida: Boolean(obj.interrupcionOcurrida),
    interrupcionIgnorada: Boolean(obj.interrupcionIgnorada),
    transicionCondicionadaDetectada: Boolean(
      obj.transicionCondicionadaDetectada
    ),
    temaCulpabilizadorDetectado: Boolean(obj.temaCulpabilizadorDetectado),
    omisionConsignaLluvia: Boolean(obj.omisionConsignaLluvia),
    mediadorPropusoSolucion: Boolean(obj.mediadorPropusoSolucion),
    presionIndebidaCierre: Boolean(obj.presionIndebidaCierre),
    posibleFugaCaucus: Boolean(obj.posibleFugaCaucus),
  };
}

function normalizeCaucusPartyMemory(raw: unknown): CaucusPartyMemory {
  if (!raw || typeof raw !== "object") {
    return {
      ocurrido: false,
      turnos: 0,
      resumenPrivado: [],
      autorizadoCompartir: [],
    };
  }
  const obj = raw as Record<string, unknown>;
  return {
    ocurrido: Boolean(obj.ocurrido),
    turnos:
      typeof obj.turnos === "number" && Number.isFinite(obj.turnos) && obj.turnos >= 0
        ? Math.floor(obj.turnos)
        : 0,
    resumenPrivado: Array.isArray(obj.resumenPrivado)
      ? obj.resumenPrivado.filter((s): s is string => typeof s === "string")
      : [],
    autorizadoCompartir: Array.isArray(obj.autorizadoCompartir)
      ? obj.autorizadoCompartir.filter((s): s is string => typeof s === "string")
      : [],
  };
}

function normalizeCaucusMemory(raw: unknown): CaucusMemory {
  if (!raw || typeof raw !== "object") {
    return {
      avatarA: { ...DEFAULT_CAUCUS_MEMORY.avatarA, resumenPrivado: [], autorizadoCompartir: [] },
      avatarB: { ...DEFAULT_CAUCUS_MEMORY.avatarB, resumenPrivado: [], autorizadoCompartir: [] },
    };
  }
  const obj = raw as Record<string, unknown>;
  return {
    avatarA: normalizeCaucusPartyMemory(obj.avatarA),
    avatarB: normalizeCaucusPartyMemory(obj.avatarB),
  };
}

function normalizeInitialStage(raw: unknown): InitialStage {
  if (
    raw === 1 ||
    raw === 2 ||
    raw === 3 ||
    raw === 4 ||
    raw === 5 ||
    raw === 6
  ) {
    return raw;
  }
  return 1;
}

function normalizeStageTimestamps(
  raw: unknown,
  initialStage: InitialStage,
  fallbackIso: string
): StageTimestamps {
  const result: StageTimestamps = {};
  if (raw && typeof raw === "object") {
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      if (typeof v === "string" && v.length > 0) {
        result[k] = v;
      }
    }
  }
  const initialKey = String(initialStage);
  if (!result[initialKey]) {
    result[initialKey] = fallbackIso;
  }
  return result;
}

export function normalizeSessionRecord(raw: unknown): MediationSessionRecord {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Partial<MediationSessionRecord> &
    Record<string, unknown>;
  const nowIso = new Date().toISOString();
  const createdAt = typeof obj.createdAt === "string" ? obj.createdAt : nowIso;
  const updatedAt = typeof obj.updatedAt === "string" ? obj.updatedAt : createdAt;

  const stageChecklists = normalizeStageChecklists(
    obj.stageChecklists,
    obj.damChecklist,
    obj.narrationChecklist
  );
  const initialStage = normalizeInitialStage(obj.initialStage);
  const institutionMode: InstitutionMode =
    obj.institutionMode === "privado" ? "privado" : "publico";
  const firstSpeaker =
    obj.firstSpeaker === "avatarA" || obj.firstSpeaker === "avatarB"
      ? obj.firstSpeaker
      : null;

  return {
    ...(obj as MediationSessionRecord),
    id: typeof obj.id === "string" ? obj.id : `session-${Date.now()}`,
    createdAt,
    updatedAt,
    elapsedSeconds:
      typeof obj.elapsedSeconds === "number" && obj.elapsedSeconds >= 0
        ? obj.elapsedSeconds
        : 0,
    currentStage:
      typeof obj.currentStage === "number" &&
      obj.currentStage >= 1 &&
      obj.currentStage <= 6
        ? Math.floor(obj.currentStage)
        : initialStage,
    tutorMode: Boolean(obj.tutorMode),
    institutionMode,
    noAgreementScenario: Boolean(obj.noAgreementScenario),
    initialStage,
    firstSpeaker,
    stageChecklists,
    damChecklist: stageChecklists.stage1,
    narrationChecklist: syncLegacyNarrationChecklist(stageChecklists.stage2),
    stageAlerts: normalizeStageAlerts(obj.stageAlerts),
    caucusMemory: normalizeCaucusMemory(obj.caucusMemory),
    sessionRollingSummary:
      typeof obj.sessionRollingSummary === "string"
        ? obj.sessionRollingSummary
        : null,
    triggeredGauntletIds: Array.isArray(obj.triggeredGauntletIds)
      ? obj.triggeredGauntletIds.filter(
          (id): id is string => typeof id === "string" && id.trim().length > 0
        )
      : [],
    stageTimestamps: normalizeStageTimestamps(
      obj.stageTimestamps,
      initialStage,
      createdAt
    ),
    messages: Array.isArray(obj.messages) ? obj.messages : [],
    rotafolio: normalizeRotafolio(obj.rotafolio),
    convenio: normalizeConvenio(obj.convenio),
    evaluation: obj.evaluation ?? null,
  };
}

function isBrowser(): boolean {
  return (
    typeof window !== "undefined" && typeof window.localStorage !== "undefined"
  );
}

export function loadCustomCases(): MediationCase[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.CUSTOM_CASES);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as MediationCase[]) : [];
  } catch {
    return [];
  }
}

export function saveCustomCase(newCase: MediationCase): MediationCase[] {
  const existing = loadCustomCases().filter((c) => c.id !== newCase.id);
  const updated = [newCase, ...existing].slice(0, 15);
  if (isBrowser()) {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.CUSTOM_CASES,
        JSON.stringify(updated)
      );
    } catch {
      // Ignore storage quota errors in MVP
    }
  }
  return updated;
}

export function deleteCustomCase(caseId: string): MediationCase[] {
  const updated = loadCustomCases().filter((c) => c.id !== caseId);
  if (isBrowser()) {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.CUSTOM_CASES,
        JSON.stringify(updated)
      );
    } catch {
      // Ignore storage errors
    }
  }
  return updated;
}

export function loadSessions(): MediationSessionRecord[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.SESSIONS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => Boolean(item && typeof item === "object"))
      .map((item) => normalizeSessionRecord(item));
  } catch {
    return [];
  }
}

export function saveSessionRecord(
  record: MediationSessionRecord
): MediationSessionRecord[] {
  const normalized = normalizeSessionRecord(record);
  const existing = loadSessions().filter((s) => s.id !== normalized.id);
  const updated = [normalized, ...existing].slice(0, 50);
  if (isBrowser()) {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.SESSIONS,
        JSON.stringify(updated)
      );
    } catch {
      // Ignore quota errors
    }
  }
  return updated;
}

export function deleteSessionRecord(
  sessionId: string
): MediationSessionRecord[] {
  const updated = loadSessions().filter((s) => s.id !== sessionId);
  if (isBrowser()) {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.SESSIONS,
        JSON.stringify(updated)
      );
    } catch {
      // Ignore storage errors
    }
  }
  return updated;
}

export function clearAllSessionRecords(): MediationSessionRecord[] {
  if (isBrowser()) {
    try {
      window.localStorage.removeItem(STORAGE_KEYS.SESSIONS);
    } catch {
      // Ignore storage errors
    }
  }
  return [];
}

export function loadActiveSession(): MediationSessionRecord | null {
  if (!isBrowser()) return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.ACTIVE_SESSION);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    return normalizeSessionRecord(parsed);
  } catch {
    return null;
  }
}

export function saveActiveSession(record: MediationSessionRecord | null): void {
  if (!isBrowser()) return;
  try {
    if (!record) {
      window.localStorage.removeItem(STORAGE_KEYS.ACTIVE_SESSION);
    } else {
      window.localStorage.setItem(
        STORAGE_KEYS.ACTIVE_SESSION,
        JSON.stringify(normalizeSessionRecord(record))
      );
    }
  } catch {
    // Ignore storage errors
  }
}
