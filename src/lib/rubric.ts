import type {
  RubricCriterionEvaluation,
  RubricScoreValue,
} from "@/types/mediation";

export interface RubricCriterionDefinition {
  id: number;
  nombre: string;
  categoria:
    | "Etapa Introductoria"
    | "Habilidades transversales"
    | "Técnicas"
    | "Narración"
    | "Clarificación"
    | "Generación"
    | "Evaluación"
    | "Cierre"
    | "Proceso"
    | "Ejes rectores";
  descripcion: string;
  allowsNA: boolean;
  isSelfAssessed: boolean;
}

export const OFFICIAL_RUBRIC_CRITERIA: readonly RubricCriterionDefinition[] = [
  {
    id: 1,
    nombre: "Recepción de las partes",
    categoria: "Etapa Introductoria",
    descripcion:
      "Da la bienvenida cordial, genera clima de confianza, verifica nombres y roles, y muestra hospitalidad institucional.",
    allowsNA: false,
    isSelfAssessed: false,
  },
  {
    id: 2,
    nombre: "Explicación del procedimiento (DAM completo)",
    categoria: "Etapa Introductoria",
    descripcion:
      "Presenta el Discurso de Apertura en Mediación: rol imparcial del facilitador, voluntariedad, confidencialidad, reglas de respeto, posibilidad de caucus, gratuidad/tiempos y efectos jurídicos del convenio.",
    allowsNA: false,
    isSelfAssessed: false,
  },
  {
    id: 3,
    nombre: "Escucha activa",
    categoria: "Habilidades transversales",
    descripcion:
      "Atiende con foco real los relatos de ambas partes, retoma hechos y sentimientos clave sin interrumpir indebidamente ni perder el hilo.",
    allowsNA: false,
    isSelfAssessed: false,
  },
  {
    id: 4,
    nombre: "Comunicación verbal",
    categoria: "Habilidades transversales",
    descripcion:
      "Emplea lenguaje claro, accesible, respetuoso, libre de tecnicismos innecesarios y con tono constructivo y sereno.",
    allowsNA: false,
    isSelfAssessed: false,
  },
  {
    id: 5,
    nombre: "Lenguaje corporal / no verbal",
    categoria: "Habilidades transversales",
    descripcion:
      "Postura abierta, contacto visual equitativo, gestualidad serena y congruente. (Criterio de autoevaluación editable por el sustentante).",
    allowsNA: false,
    isSelfAssessed: true,
  },
  {
    id: 6,
    nombre: "Autorregulación",
    categoria: "Habilidades transversales",
    descripcion:
      "Mantiene la calma y compostura frente a interrupciones, provocaciones, presión para opinar o escaladas emocionales.",
    allowsNA: false,
    isSelfAssessed: false,
  },
  {
    id: 7,
    nombre: "Preguntas estratégicas",
    categoria: "Técnicas",
    descripcion:
      "Formula eficazmente preguntas abiertas, cerradas, aclaratorias, reflexivas, circulares e hipotéticas para pasar de posiciones a intereses.",
    allowsNA: false,
    isSelfAssessed: false,
  },
  {
    id: 8,
    nombre: "Parafraseo",
    categoria: "Técnicas",
    descripcion:
      "Reformula con lenguaje neutral integrando contenido y emoción, sin juicios de valor ni culpabilización, cerrando con verificación.",
    allowsNA: false,
    isSelfAssessed: false,
  },
  {
    id: 9,
    nombre: "Identificación y validación de emociones",
    categoria: "Técnicas",
    descripcion:
      "Reconoce, nombra y legitima las emociones de ambas partes sin tomar partido ni minimizar su vivencia.",
    allowsNA: false,
    isSelfAssessed: false,
  },
  {
    id: 10,
    nombre: "Conducción de la narración e historia general del conflicto",
    categoria: "Narración",
    descripcion:
      "Facilita que cada parte exponga su perspectiva con orden, profundizando en hechos relevantes y necesidades subyacentes.",
    allowsNA: false,
    isSelfAssessed: false,
  },
  {
    id: 11,
    nombre: "Resumen al concluir ambas narraciones",
    categoria: "Narración",
    descripcion:
      "Sintetiza de forma equilibrada ambas narraciones destacando puntos de coincidencia, diferencias y preocupaciones compartidas.",
    allowsNA: false,
    isSelfAssessed: false,
  },
  {
    id: 12,
    nombre: "Clarificación, identificación de intereses, temas y agenda en rotafolio",
    categoria: "Clarificación",
    descripcion:
      "Traduce posiciones en intereses y construye una agenda con temas redactados de forma neutral y ordenados de menor a mayor complejidad.",
    allowsNA: false,
    isSelfAssessed: false,
  },
  {
    id: 13,
    nombre: "Generación de opciones",
    categoria: "Generación",
    descripcion:
      "Promueve lluvia de ideas creativa desde las partes sin evaluar ni descartar prematuramente y sin imponer soluciones propias.",
    allowsNA: true,
    isSelfAssessed: false,
  },
  {
    id: 14,
    nombre: "Evaluación de opciones",
    categoria: "Evaluación",
    descripcion:
      "Aplica criterios objetivos y pruebas de realidad (factibilidad económica, tiempos, contingencias) para depurar las opciones.",
    allowsNA: true,
    isSelfAssessed: false,
  },
  {
    id: 15,
    nombre: "Cierre y borrador de convenio",
    categoria: "Cierre",
    descripcion:
      "Asegura un convenio claro, específico, realizable (qué, quién, cómo, cuándo, dónde), plan B y explicación de efectos jurídicos (Art. 98 LGMASC).",
    allowsNA: true,
    isSelfAssessed: false,
  },
  {
    id: 16,
    nombre: "Conducción de la sesión a través de las etapas",
    categoria: "Proceso",
    descripcion:
      "Administra el tiempo y conduce transiciones ordenadas entre las etapas del proceso sin apresurar soluciones ni estancarse.",
    allowsNA: false,
    isSelfAssessed: false,
  },
  {
    id: 17,
    nombre: "Equidad y gestión del poder",
    categoria: "Ejes rectores",
    descripcion:
      "Garantiza participación equilibrada, controla interrupciones, compensa asimetrías y utiliza caucus cuando resulta pertinente.",
    allowsNA: false,
    isSelfAssessed: false,
  },
  {
    id: 18,
    nombre: "Neutralidad",
    categoria: "Ejes rectores",
    descripcion:
      "No emite opiniones, juicios morales ni asesoría jurídica sobre el fondo; permite que las partes decidan el contenido de sus acuerdos.",
    allowsNA: false,
    isSelfAssessed: false,
  },
  {
    id: 19,
    nombre: "Imparcialidad",
    categoria: "Ejes rectores",
    descripcion:
      "Brinda trato igualitario, libre de sesgos, preferencias o alianzas hacia cualquiera de las personas intervinientes.",
    allowsNA: false,
    isSelfAssessed: false,
  },
  {
    id: 20,
    nombre: "Conducción conforme a los demás principios rectores de los MASC",
    categoria: "Ejes rectores",
    descripcion:
      "Respeta voluntariedad, confidencialidad, flexibilidad, honestidad, economía procesal e interés superior de la niñez (LGMASC).",
    allowsNA: false,
    isSelfAssessed: false,
  },
] as const;

export const ALLOWED_NUMERIC_SCORES = [0, 1, 4, 5] as const;

export const SCORE_LABELS: Record<string, string> = {
  "0": "No lo realiza (0)",
  "1": "Deficiente (1)",
  "4": "Adecuado (4)",
  "5": "Excelente (5)",
  "N/A": "No aplica (N/A)",
};

export type FormulaType = "Tipo A" | "Tipo B" | "Tipo C" | "Tipo D" | "Proporcional";

export interface RubricCalculationResult {
  totalPuntos: number;
  maxPuntosPosibles: number;
  formulaType: FormulaType;
  formulaDescription: string;
  finalScore: number;
  approved: boolean;
  evaluatedCount: number;
  naCount: number;
}

/**
 * Pure official calculation for the 20-criterion LGMASC Practical Evaluation Rubric.
 * - Tipo A: 20 criterios evaluados -> finalScore = totalPuntos (máx. 100)
 * - Tipo B: Criterios 13, 14 y 15 son "N/A" -> finalScore = (totalPuntos * 100) / 85
 * - Tipo C: Criterios 14 y 15 son "N/A" -> finalScore = (totalPuntos * 100) / 90
 * - Tipo D: Criterio 15 es "N/A" -> finalScore = (totalPuntos * 100) / 95
 * Calificación aprobatoria: finalScore >= 80.
 */
export function calculateRubricScore(
  criterios: Pick<RubricCriterionEvaluation, "id" | "score">[]
): RubricCalculationResult {
  const byId = new Map<number, RubricScoreValue>();
  for (const item of criterios) {
    byId.set(item.id, item.score);
  }

  let totalPuntos = 0;
  let evaluatedCount = 0;
  let naCount = 0;

  for (const def of OFFICIAL_RUBRIC_CRITERIA) {
    const rawScore = byId.get(def.id);
    // Only criteria 13, 14, 15 are legally allowed to be "N/A"
    if (rawScore === "N/A" && def.allowsNA) {
      naCount += 1;
      continue;
    }
    const numeric =
      rawScore === 0 || rawScore === 1 || rawScore === 4 || rawScore === 5
        ? rawScore
        : def.isSelfAssessed
          ? 4
          : 0;
    totalPuntos += numeric;
    evaluatedCount += 1;
  }

  const is13NA = byId.get(13) === "N/A";
  const is14NA = byId.get(14) === "N/A";
  const is15NA = byId.get(15) === "N/A";

  let formulaType: FormulaType;
  let maxPuntosPosibles: number;
  let formulaDescription: string;
  let rawFinalScore: number;

  if (!is13NA && !is14NA && !is15NA) {
    formulaType = "Tipo A";
    maxPuntosPosibles = 100;
    rawFinalScore = totalPuntos;
    formulaDescription =
      "Tipo A (20/20 criterios evaluados): Calificación = Total de puntos (base 100)";
  } else if (is13NA && is14NA && is15NA) {
    formulaType = "Tipo B";
    maxPuntosPosibles = 85;
    rawFinalScore = (totalPuntos * 100) / 85;
    formulaDescription =
      "Tipo B (Criterios 13, 14 y 15 N/A): Calificación = (Total × 100) / 85";
  } else if (!is13NA && is14NA && is15NA) {
    formulaType = "Tipo C";
    maxPuntosPosibles = 90;
    rawFinalScore = (totalPuntos * 100) / 90;
    formulaDescription =
      "Tipo C (Criterios 14 y 15 N/A): Calificación = (Total × 100) / 90";
  } else if (!is13NA && !is14NA && is15NA) {
    formulaType = "Tipo D";
    maxPuntosPosibles = 95;
    rawFinalScore = (totalPuntos * 100) / 95;
    formulaDescription =
      "Tipo D (Criterio 15 N/A): Calificación = (Total × 100) / 95";
  } else {
    formulaType = "Proporcional";
    maxPuntosPosibles = evaluatedCount * 5;
    rawFinalScore =
      maxPuntosPosibles > 0 ? (totalPuntos * 100) / maxPuntosPosibles : 0;
    formulaDescription = `Cálculo proporcional (${evaluatedCount} criterios evaluados): (Total × 100) / ${maxPuntosPosibles}`;
  }

  const finalScore = Math.round(rawFinalScore * 100) / 100;

  return {
    totalPuntos,
    maxPuntosPosibles,
    formulaType,
    formulaDescription,
    finalScore,
    approved: finalScore >= 80,
    evaluatedCount,
    naCount,
  };
}

export function sanitizeRubricCriteria(
  criterios: RubricCriterionEvaluation[]
): RubricCriterionEvaluation[] {
  const byId = new Map<number, RubricCriterionEvaluation>();
  for (const item of criterios) {
    byId.set(item.id, item);
  }

  return OFFICIAL_RUBRIC_CRITERIA.map((def) => {
    const existing = byId.get(def.id);
    if (!existing) {
      return {
        id: def.id,
        score: def.isSelfAssessed ? 4 : 0,
        observacion: def.isSelfAssessed
          ? "Autoevaluación pendiente de confirmar por la persona facilitadora."
          : "Sin evidencia registrada durante la sesión.",
        evidencia: "",
      };
    }

    let score: RubricScoreValue = existing.score;
    if (score === "N/A" && !def.allowsNA) {
      score = def.isSelfAssessed ? 4 : 0;
    }
    if (def.isSelfAssessed && score === "N/A") {
      score = 4;
    }

    return {
      id: def.id,
      score,
      observacion: existing.observacion,
      evidencia: existing.evidencia ?? "",
    };
  });
}
