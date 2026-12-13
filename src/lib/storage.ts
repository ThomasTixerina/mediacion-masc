import type {
  ConvenioState,
  MediationCase,
  MediationSessionRecord,
  RotafolioState,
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
  };
}

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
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
    return Array.isArray(parsed) ? (parsed as MediationSessionRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveSessionRecord(
  record: MediationSessionRecord
): MediationSessionRecord[] {
  const existing = loadSessions().filter((s) => s.id !== record.id);
  const updated = [record, ...existing].slice(0, 50);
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

export function deleteSessionRecord(sessionId: string): MediationSessionRecord[] {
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
    return JSON.parse(raw) as MediationSessionRecord;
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
        JSON.stringify(record)
      );
    }
  } catch {
    // Ignore storage errors
  }
}
