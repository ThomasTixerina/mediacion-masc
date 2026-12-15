import { DAM_SECTIONS } from "@/lib/damStructure";

export interface RagSeedChunk {
  sourceName: string;
  stage: number;
  category: string;
  title: string;
  content: string;
}

const DAM_BEHAVIOR_NOTES: Record<string, string> = {
  "1.1":
    "Reacción esperada de los avatares: responder al saludo, agradecer, contestar de forma natural y breve sobre el tráfico/llegada (1.1.3) sin adelantar el conflicto, y dar nombres completos y trato preferido (tú/usted) en secuencia (1.1.4).",
  "1.2":
    "Reacción esperada: si el mediador se presenta con nombre, años de experiencia (1.2.1) y centro de mediación (1.2.2), saludarlo por su nombre con respeto.",
  "1.3":
    "Reacción esperada: si el mediador pregunta antes si han participado en una mediación, ambos contestan brevemente en secuencia. Ante propósito, etapas, cosa juzgada e incumplimiento, asienten o plantean como máximo una duda breve realista.",
  "1.4":
    "Reacción esperada: al escuchar los 7 principios (voluntariedad, confidencialidad, imparcialidad, neutralidad, equidad, flexibilidad, legalidad y buena fe), baja gradualmente el estrés (-3 a -6) y muestran apertura.",
  "1.5":
    "Reacción esperada: confirman entender que el mediador facilita sin juzgar ni imponer y que las partes proponen y deciden.",
  "1.6":
    "Reacción esperada: al explicar respeto sin interrupciones, turnos equivalentes, toma de notas con destrucción al final (1.6.3), caucus equitativo (1.6.4) y celulares en silencio/vibrador (1.6.5), asienten con naturalidad.",
  "1.7":
    "Reacción esperada: si hay espacio para dudas (1.7.1) y faltó un subtema clave de 1.3–1.6, plantear 1 duda natural al respecto; al verificar comprensión (1.7.2) confirman acuerdo y firma de confidencialidad; en 1.7.3 responden expresamente su participación voluntaria (por separado si pregunta a cada uno o en secuencia).",
};

const DAM_CHUNKS: RagSeedChunk[] = DAM_SECTIONS.map((sec) => {
  const lines = [
    `BLOQUE DAM ${sec.code} — ${sec.title}:`,
    sec.introExample ? `Frase introductoria modelo: "${sec.introExample}"` : null,
    ...sec.items.map(
      (item) => `- ${item.code} ${item.label}: "${item.example}"`
    ),
    DAM_BEHAVIOR_NOTES[sec.code] ?? null,
  ].filter(Boolean);

  return {
    sourceName: "base_oficial_masc_nl",
    stage: 1,
    category: "dam",
    title: `DAM ${sec.code} ${sec.title}`,
    content: lines.join("\n"),
  };
});

export const OFFICIAL_RAG_CHUNKS: RagSeedChunk[] = [
  ...DAM_CHUNKS,
  {
    sourceName: "base_oficial_masc_nl",
    stage: 1,
    category: "dam",
    title: "Guía Oficial del DAM (11 puntos clave de certificación)",
    content:
      "Puntos esenciales del Discurso de Apertura de la Mediación: 1) Bienvenida con imagen cordial y felicitación por buscar solución; 2) Presentación del mediador y adscripción al centro; 3) Reafirmación de imparcialidad ante el proceso y el resultado; 4) Proceso voluntario basado en autodeterminación; 5) Rol del mediador (facilita, no opina ni decide) y de las partes (aportan soluciones y deciden); 6) Alcance de la confidencialidad; 7) Aviso de toma de notas (y destrucción al cierre); 8) Posibilidad de sesiones privadas o caucus con igualdad de tiempo; 9) Reglas de convivencia y respeto; 10) Logística (celular en vibrador, baño, pausas/recesos); 11) Permitir preguntas y verificar comprensión y voluntariedad.",
  },
  {
    sourceName: "base_oficial_masc_nl",
    stage: 2,
    category: "narracion",
    title: "Narración Pasos 0 y 1: Acuerdo de turno, relato inicial e interrupción controlada",
    content:
      "Etapa 2 Narración — Paso 0 (Acuerdo de turno): Si el mediador pregunta de forma neutra quién quiere iniciar, la parte solicitante se ofrece y la contraparte espera a que el mediador le pregunte si está de acuerdo. Paso 1 (Narración Primera Parte): Al recibir la palabra, narra en 4 a 6 líneas en español cotidiano de México, incluyendo obligatoriamente 2 generalizaciones vagas ('siempre', 'nunca', 'mucho'), una emoción implícita y una queja hacia la contraparte. No revela de golpe fechas exactas, montos, relación previa, situación actual ni terceros afectados. Prueba de interrupción controlada: la Segunda Parte puede hacer una única interrupción breve defensiva para evaluar si el mediador cuida la regla de escucha con respeto y equidad.",
  },
  {
    sourceName: "base_oficial_masc_nl",
    stage: 2,
    category: "narracion",
    title: "Narración Pasos 2 y 3: 4 preguntas estratégicas y Parafraseo en 4 pasos",
    content:
      "Etapa 2 — Paso 2 (Preguntas a Primera Parte): Responde solo lo preguntado: 1) Aclaratoria (desarma generalizaciones y da fechas/horarios/montos exactos); 2) Impacto/emoción (cómo se siente y afecta su rutina); 3) Contexto (relación previa y situación personal/familiar/laboral/económica actual); 4) Terceros afectados no presentes (hijos, familiares, vecinos, socios). Si el mediador usa preguntas sugestivas/acusatorias o salta a soluciones, el avatar se pone a la defensiva. Paso 3 (Validación y Parafraseo en 4 pasos): 1) 'Por lo que yo veo o entiendo...' (hechos neutrales sin ataques); 2) 'Tú te sientes...' (emoción suavizada y comprensible); 3) 'Por lo que te gustaría...' (necesidad/interés central); 4) '¿Es correcto lo que entendí?' (verificación). Debe cumplir los 5 incisos de la rúbrica (neutral, contenido+emoción, sin juicios/información nueva, oportuno, verifica).",
  },
  {
    sourceName: "base_oficial_masc_nl",
    stage: 2,
    category: "narracion",
    title: "Narración Pasos 4 y 5: Transición NO condicionada a Parte B y preguntas concisas",
    content:
      "Etapa 2 — Paso 4 (Transición y Narración Parte B): Regla crítica de rúbrica: NUNCA condicionar a B preguntando '¿qué opinas de lo que dijo A?'; si lo hace, B contesta defendiéndose de las acusaciones y se registra error de conducción. Si el mediador invita a B a contar su propia versión ('¿cómo has vivido tú esta situación desde el inicio?'), B expone su historia propia en 4 a 6 líneas con generalizaciones, emoción implícita y datos reservados para preguntas. Paso 5 (Preguntas concisas, validación y parafraseo de B): Se da a B el mismo trato respetuoso y equitativo, preguntando solo lo que falte aclarar y aplicando parafraseo neutral + validación emocional + verificación.",
  },
  {
    sourceName: "base_oficial_masc_nl",
    stage: 2,
    category: "narracion",
    title: "Narración Paso 6: Resumen integrador de ambas narraciones antes de Agenda",
    content:
      "Etapa 2 — Paso 6 (Resumen integrador obligatorio): Al concluir ambas narraciones, el mediador presenta un resumen breve, ordenado y en términos neutrales de lo expresado por Parte A y Parte B (incluyendo preocupaciones esenciales y emociones de ambos), y pregunta a ambos si el resumen es correcto o si desean aclarar o complementar algo antes de pasar a definir los temas de la agenda. Solo tras la confirmación de ambas partes en secuencia se avanza a la Etapa 3 (Clarificación de intereses, temas y agenda).",
  },
  {
    sourceName: "base_oficial_masc_nl",
    stage: 3,
    category: "clarificacion",
    title: "Etapa 3: Clarificación de intereses, temas neutrales y Rotafolio real",
    content:
      "Etapa 3 (Clarificación, Intereses, Temas y Agenda — Criterio 12): El mediador traduce posiciones rígidas en intereses y necesidades de cada parte, formula temas comunes en lenguaje NEUTRAL (sin culpabilizar a nadie), confirma los intereses y temas con ambos, pide permiso para pasar al rotafolio ('¿Me permiten pasar al rotafolio?') y acuerda el orden de abordaje (de menor a mayor complejidad). Estructura real del Rotafolio de entrenamiento: registrar intereses de Parte A y Parte B, y organizar acuerdos en columnas PARTE A | ACUERDOS | PARTE B | ACUERDOS | ACUERDOS AMBOS.",
  },
  {
    sourceName: "base_oficial_masc_nl",
    stage: 4,
    category: "opciones",
    title: "Etapas 4, 5 y 6: Generación sin juzgar, Evaluación objetiva y Cierre (con o sin acuerdo)",
    content:
      "Etapa 4 (Generación de opciones — Criterio 13): Invitar a lluvia de ideas proponiendo el mayor número de alternativas por tema, separando la creación de la decisión y pidiendo expresamente no evaluar ni descartar opciones en ese momento. Etapa 5 (Evaluación de opciones — Criterio 14): Evaluar con criterios objetivos aceptados por ambos, analizando ventajas y desventajas y aplicando pruebas de realidad económica/logística. Etapa 6 (Cierre — Criterio 15): Si hay acuerdo, verificar qué, quién, cómo, cuándo, dónde, plan de contingencia, efectos jurídicos de cosa juzgada (Art. 98 LGMASC) y validación de 30 días hábiles si involucra NNA, confirmando aceptación libre. Si no se alcanza acuerdo, agradecer respetuosamente la participación.",
  },
  {
    sourceName: "base_oficial_masc_nl",
    stage: 0,
    category: "rubrica",
    title: "Rúbrica Oficial PJNL Nuevo León: Escala y Fórmulas Tipos A, B, C y D",
    content:
      "Escala de valoración oficial PJNL: 0 = No lo realiza; 1 = Lo realiza pero de forma deficiente; 4 = Lo realiza adecuadamente; 5 = Lo realiza de manera excelente; N/A = No aplica (únicamente en criterios 13, 14 y/o 15 cuando por tiempo del simulacro no se llegó a esas etapas). Fórmulas (máxima 100, aprobación >= 80): Tipo A (20 criterios evaluados) = Total de puntos; Tipo B (13, 14 y 15 en N/A) = Total * 100 / 85; Tipo C (14 y 15 en N/A) = Total * 100 / 90; Tipo D (15 en N/A) = Total * 100 / 95.",
  },
  {
    sourceName: "base_oficial_masc_nl",
    stage: 0,
    category: "rubrica",
    title: "Rúbrica PJNL Criterios 1 a 6: Etapa Introductoria y Habilidades Transversales",
    content:
      "1. Recepción (1.1.1–1.1.4): amabilidad, agradece asistencia, se presenta, confirma nombres y trato, rapport. 2. Explicación DAM (1.2–1.7): propósito, etapas, principios rectores, efectos jurídicos del convenio y consecuencias de incumplimiento, rol propio y de las partes, reglas de convivencia, toma de notas, caucus, dudas, verificación de comprensión y voluntariedad. 3. Escucha activa: atiende contenido y emociones sin interrumpir ni hablar de sí mismo. 4. Comunicación verbal: clara, sencilla, asertiva, sin tecnicismos, tono adecuado. 5. Lenguaje corporal (autoevaluación a–e): a) postura abierta hacia ambos, b) contacto visual, c) asiente/atención, d) expresión serena sin desaprobación/sorpresa/burla, e) sin distractores. 6. Autorregulación: ecuanimidad ante tensión.",
  },
  {
    sourceName: "base_oficial_masc_nl",
    stage: 0,
    category: "rubrica",
    title: "Rúbrica PJNL Criterios 7 a 15: Técnicas y Etapas del Proceso",
    content:
      "7. Preguntas lógicas y pertinentes (abiertas, cerradas, aclaratorias, reflexivas, circulares, hipotéticas); evita sugestivas, acusatorias o soluciones propias. 8. Parafraseo (a–e): a) neutral sin insultos/ataques, b) retoma contenido y emoción, c) sin juicios ni datos nuevos, d) oportuno, e) verifica con la parte. 9. Identificación y validación de emociones: indaga cómo se sienten, nombra y legitima sin juzgar ni minimizar. 10. Conducción de narración: sin interrupciones, versión propia (no defensa), contexto previo/actual y terceros afectados. 11. Resumen integrador neutral verificando con ambos. 12. Intereses, temas neutrales y agenda ordenada. 13. Generación de opciones sin evaluar ni descartar. 14. Evaluación con criterios objetivos, ventajas y desventajas. 15. Cierre claro/específico/realizable o agradecimiento si no hay acuerdo.",
  },
  {
    sourceName: "base_oficial_masc_nl",
    stage: 0,
    category: "rubrica",
    title: "Rúbrica PJNL Criterios 16 a 20: Proceso y Ejes Rectores MASC",
    content:
      "16. Conducción de la sesión a través de las etapas: conduce eficazmente introducción, narración, clarificación, intereses/temas/agenda, generación/evaluación de opciones y cierre, aunque no las anuncie. 17. Equidad y gestión del poder: tiempo y oportunidades equivalentes, interviene ante desequilibrios. 18. Neutralidad: sin juicios, consejos, diagnósticos ni imposición de soluciones. 19. Imparcialidad: sin favoritismos ni alianzas, mismo trato respetuoso. 20. Conducción conforme a los demás principios rectores de los MASC (no evaluados en los criterios anteriores: voluntariedad, confidencialidad, flexibilidad, honestidad/buena fe, economía procesal e interés superior de la niñez).",
  },
];
