import {
  DAM_SECTIONS,
  DAM_SUBITEM_KEYS,
  createCompletedDamChecklist,
  createEmptyDamChecklist,
  getDamProgress,
  mergeDamChecklistsMonotonic,
  normalizeDamChecklist,
  type DamChecklist,
  type DamProgressSummary,
  type DamSectionDefinition,
  type DamSectionProgress,
  type DamSubitemDefinition,
  type DamSubitemKey,
} from "./damStructure";

export {
  DAM_SECTIONS,
  DAM_SUBITEM_KEYS,
  createCompletedDamChecklist,
  createEmptyDamChecklist,
  getDamProgress,
  mergeDamChecklistsMonotonic,
  normalizeDamChecklist,
};
export type {
  DamChecklist,
  DamProgressSummary,
  DamSectionDefinition,
  DamSectionProgress,
  DamSubitemDefinition,
  DamSubitemKey,
};

export type StageNumber = 1 | 2 | 3 | 4 | 5 | 6;

export interface StageSubitemDefinition<K extends string = string> {
  key: K;
  code: string;
  title: string;
  label: string;
  example: string;
  requiredForAdvance?: boolean;
}

/* ============================================================================
 * ETAPA 2: NARRACIÓN O RECOLECCIÓN DE INFORMACIÓN (2.1 - 2.9)
 * ============================================================================ */

export const NARRATION_SUBITEM_KEYS = [
  "n2_1",
  "n2_2",
  "n2_3_1",
  "n2_3_2",
  "n2_3_3",
  "n2_3_4",
  "n2_4",
  "n2_5",
  "n2_6",
  "n2_7",
  "n2_8",
  "n2_9",
] as const;

export type NarrationKey = (typeof NARRATION_SUBITEM_KEYS)[number];
export type Stage2Checklist = Record<NarrationKey, boolean>;

export const NARRATION_ITEMS: readonly StageSubitemDefinition<NarrationKey>[] = [
  {
    key: "n2_1",
    code: "2.1",
    title: "Transición, acuerdo de turno e invitación a narrar",
    label:
      "Anunciar el paso a narración, aplicar las 3 preguntas de acuerdo de turno (¿quién solicitó?, ¿quién quiere iniciar?, ¿estás de acuerdo con que inicie?), recordar escucha sin interrupciones e invitar a narrar.",
    example:
      "¿Quién solicitó la mediación? ¿Quién desea iniciar? [Nombre B], ¿está de acuerdo con que inicie [Nombre A]? Recordemos escuchar sin interrupciones y con tiempos equivalentes. [Nombre A], ¿podría platicarme cómo inició esta situación y qué ha estado ocurriendo?",
  },
  {
    key: "n2_2",
    code: "2.2",
    title: "Narración de la primera parte y escucha activa",
    label:
      "Escuchar hechos y emociones sin interrumpir ni hablar de sí mismo; tomar notas breves, confirmar ante pausas con '¿Algo más que quieras agregar?' antes de pasar a preguntas y manejar con respeto cualquier interrupción asegurando turno equivalente.",
    example:
      "Entiendo, continúe por favor. [Ante una pausa]: ¿Algo más que quiera agregar antes de hacerle algunas preguntas? [Si la otra parte interrumpe]: Permítame cuidar la regla de escucha sin interrupciones; enseguida usted tendrá exactamente el mismo tiempo y atención.",
  },
  {
    key: "n2_3_1",
    code: "2.3.1",
    title: "Pregunta aclaratoria de hechos",
    label:
      "Seguir orden lógico (abiertas → aclaratorias → emoción/contexto → cerradas al final) aterrizando 'mensajes tú' y frases totales ('siempre', 'nunca') en fechas, horarios, montos, frecuencia y ejemplos concretos.",
    example:
      "Para tener claridad: cuando menciona que esto ha pasado 'siempre' o que quedó un pendiente, ¿me puede dar un ejemplo concreto y en qué fechas, horarios o montos ocurrió?",
  },
  {
    key: "n2_3_2",
    code: "2.3.2",
    title: "Pregunta de impacto y emoción",
    label:
      "Indagar cómo se ha sentido la persona y cómo ha afectado esta situación su tranquilidad o su vida diaria (después de preguntas abiertas y aclaratorias).",
    example:
      "En lo personal, ¿cómo se ha sentido con esta situación y de qué manera le ha afectado en su vida diaria?",
  },
  {
    key: "n2_3_3",
    code: "2.3.3",
    title: "Pregunta de contexto",
    label:
      "Explorar cómo era la relación previa, la comunicación y cuál es la situación personal, familiar, laboral o económica actual.",
    example:
      "Antes de que surgiera este problema, ¿cómo era la relación y la comunicación entre ustedes? Y actualmente, ¿cómo se encuentra su situación familiar, laboral o económica?",
  },
  {
    key: "n2_3_4",
    code: "2.3.4",
    title: "Pregunta sobre terceros involucrados o afectados (obligatorio)",
    label:
      "Indagar obligatoriamente si existen personas no presentes (hijos, familiares, vecinos o compañeros) afectadas o involucradas; cerrar con preguntas cerradas solo al final si falta confirmar un dato puntual.",
    example:
      "Además de ustedes dos, ¿hay otras personas —como hijos, familiares, vecinos o compañeros— que se estén viendo afectadas o involucradas en este asunto aunque hoy no estén aquí?",
    requiredForAdvance: true,
  },
  {
    key: "n2_4",
    code: "2.4",
    title: "Parafraseo neutral y validación de la primera parte",
    label:
      "Parafrasear en lenguaje neutral ('Si entendí bien' / 'Por lo que me comparte'), nombrar emoción de forma tentativa ('Parece que se ha sentido...'), reflejar la necesidad de fondo y verificar precisión sin usar 'Por lo que yo veo' ni 'Tú te sientes...'.",
    example:
      "Gracias, [Nombre A], por compartirme esto. Si entendí bien, lo que ha estado sucediendo es que [hechos esenciales sin ofensas ni acusaciones]. Parece que se ha sentido [frustrado/a o preocupado/a], y es comprensible sentirse así ante lo que está atravesando. Lo que más le preocupa en este momento es [necesidad de fondo]. ¿Entendí correctamente? ¿Hay algo que quiera agregar o corregir antes de continuar?",
    requiredForAdvance: true,
  },
  {
    key: "n2_5",
    code: "2.5",
    title: "Transición no condicionada e invitación a la segunda parte",
    label:
      "Pedir permiso a la Primera Parte ('¿Me permites pasar con [Nombre B]?'), agradecer la escucha a la Segunda Parte y cederle la palabra para que exponga su propia versión desde el inicio; nunca preguntar '¿qué opina de lo que dijo A?'.",
    example:
      "Gracias, [Nombre A]. ¿Me permite pasar ahora con [Nombre B]? — [Nombre B], gracias por su escucha y paciencia. Ahora le escucharé con la misma atención: ¿podría platicarme cómo ha vivido usted esta situación desde el inicio?",
  },
  {
    key: "n2_6",
    code: "2.6",
    title: "Preguntas estratégicas concisas a la segunda parte",
    label:
      "Confirmar con '¿Algo más que quiera agregar?' tras el relato y formular en orden lógico (abiertas → aclaratorias → emoción/contexto → terceros → cerradas al final) solo las preguntas necesarias sin repetir lo ya precisado.",
    example:
      "¿Algo más que quiera agregar? Cuando menciona [dato general], ¿en qué fechas o cantidades específicas ocurrió desde su punto de vista? ¿Cómo se ha sentido con esto y qué otras personas percibe afectadas?",
  },
  {
    key: "n2_7",
    code: "2.7",
    title: "Parafraseo y validación de la segunda parte",
    label:
      "Aplicar la misma fórmula neutral y tentativa ('Si entendí bien...', 'Parece que esto le ha hecho sentir...', necesidad de fondo y verificación) con la segunda parte.",
    example:
      "Gracias, [Nombre B]. Si entendí bien, desde su perspectiva lo que ha ocurrido es que [hechos esenciales en lenguaje neutral]. Parece que esto le ha hecho sentir [emoción], y es comprensible que le afecte así. Lo que más le preocupa en este momento es [necesidad central]. ¿Entendí correctamente o hay algo que quiera agregar o corregir?",
    requiredForAdvance: true,
  },
  {
    key: "n2_8",
    code: "2.8",
    title: "Resumen integrador de ambas narraciones verificado",
    label:
      "Presentar un resumen breve, ordenado y neutral con hechos, preocupaciones y emociones de ambas partes, verificando con ambos antes de pasar a agenda.",
    example:
      "Muchas gracias a ambos por compartir sus historias. Para asegurarnos de tener el panorama completo, haré un breve resumen: por un lado, [Nombre A] nos comparte que [hechos, preocupación y emoción en tono neutral]; por otro lado, [Nombre B] nos explica que [hechos, preocupación y emoción en tono neutral]. ¿Es correcto este resumen para ambos o desean aclarar o complementar algo?",
    requiredForAdvance: true,
  },
  {
    key: "n2_9",
    code: "2.9",
    title: "Transición a clarificación e intereses",
    label:
      "Anunciar el cierre de la etapa narrativa y el paso a identificar intereses, necesidades, temas comunes y agenda.",
    example:
      "Con este panorama compartido, pasaremos ahora a identificar qué es lo más importante que cada uno necesita cuidar o lograr, para definir los temas y el orden de trabajo.",
  },
] as const;

/* ============================================================================
 * ETAPA 3: CLARIFICACIÓN, IDENTIFICACIÓN DE INTERESES, TEMAS Y AGENDA (3.1 - 3.9)
 * ============================================================================ */

export const CLARIFICATION_SUBITEM_KEYS = [
  "c3_1",
  "c3_2",
  "c3_3",
  "c3_4",
  "c3_5",
  "c3_6",
  "c3_7",
  "c3_8",
  "c3_9",
] as const;

export type ClarificationKey = (typeof CLARIFICATION_SUBITEM_KEYS)[number];
export type Stage3Checklist = Record<ClarificationKey, boolean>;

export const CLARIFICATION_ITEMS: readonly StageSubitemDefinition<ClarificationKey>[] =
  [
    {
      key: "c3_1",
      code: "3.1",
      title: "Transición desde el resumen",
      label:
        "Anunciar con claridad el paso a identificar lo que es importante para cada parte, aclarando tiempos y atención equivalentes.",
      example:
        "Gracias a ambos por compartir cómo han vivido esta situación. Ahora pasaremos a identificar qué es importante para cada uno, qué necesita cuidar o lograr, para convertirlo en temas comunes que podamos trabajar.",
    },
    {
      key: "c3_2",
      code: "3.2",
      title: "Clarificación de posiciones",
      label:
        "Identificar brevemente en lenguaje neutral qué solicita cada parte como punto de partida, sin debatir todavía si es justo o posible.",
      example:
        "[Nombre A], usted mencionó que solicita [petición en lenguaje neutral]. ¿Es correcto? Si hoy pudiera avanzar en un punto, ¿qué le gustaría que quedara atendido?",
    },
    {
      key: "c3_3",
      code: "3.3",
      title: "Intereses y necesidades de la Parte A",
      label:
        "Usar preguntas abiertas, aclaratorias, reflexivas, circulares o hipotéticas para bajar de la posición al interés de A, reencuadrar y confirmar.",
      example:
        "¿Qué es lo más importante para usted en este asunto y qué le preocupa que suceda si no se atiende? Si entendí bien, más allá de solicitar [posición], para usted es importante [interés], porque necesita [finalidad]. ¿Lo entendí correctamente?",
      requiredForAdvance: true,
    },
    {
      key: "c3_4",
      code: "3.4",
      title: "Intereses y necesidades de la Parte B",
      label:
        "Brindar el mismo trato a la Parte B desde su propia perspectiva (sin pedirle opinar sobre A), explorar intereses con preguntas estratégicas, reencuadrar y confirmar.",
      example:
        "Ahora, [Nombre B], quiero escucharlo con la misma atención y desde su propia perspectiva: detrás de lo que solicita, ¿qué es lo más importante que necesita cuidar o lograr? Si entendí bien, para usted es importante [interés]. ¿Lo entendí correctamente?",
      requiredForAdvance: true,
    },
    {
      key: "c3_5",
      code: "3.5",
      title: "Intereses comunes/diferentes y apertura del Rotafolio",
      label:
        "Nombrar equilibradamente intereses compartidos, intereses propios de cada parte y el punto de tensión en lenguaje neutral; abrir el Rotafolio/Pizarrón (nombres de A y B arriba y columna izquierda para los temas numerados).",
      example:
        "Observo que a ambos les importa [interés común]; para [Nombre A] es importante [interés A] y para [Nombre B] es importante [interés B]. Con su permiso, abrimos el rotafolio para organizar los temas comunes que trabajaremos.",
    },
    {
      key: "c3_6",
      code: "3.6",
      title: "Formulación neutral de temas (concepto y autorización previa)",
      label:
        "Incluir temas base (Relación y Comunicación cuando aplique) y asuntos sustantivos en lenguaje neutral, positivo y a futuro. Explicar brevemente qué abarca cada tema y pedir autorización expresa antes de anotarlo en el rotafolio.",
      example:
        "Cuando propongo 'Relación' o 'Comunicación' me refiero a cómo quieren llevar el trato respetuoso a futuro. ¿Les parece bien que lo anotemos así en el rotafolio? Los demás temas serían: [tema neutral 1], [tema neutral 2] y [tema neutral 3].",
      requiredForAdvance: true,
    },
    {
      key: "c3_7",
      code: "3.7",
      title: "Confirmación por separado de intereses y temas",
      label:
        "Verificar con cada parte, por separado, si los temas recogen lo importante o si falta, sobra o debe ajustarse alguno en lenguaje neutral.",
      example:
        "[Nombre A], ¿estos temas recogen lo que es importante para usted o desea ajustar alguno? [Nombre B], ¿recogen también lo importante para usted o falta algún tema?",
      requiredForAdvance: true,
    },
    {
      key: "c3_8",
      code: "3.8",
      title: "Agenda y orden acordado",
      label:
        "Acordar con ambas partes el orden en que trabajarán los temas (por urgencia o menor a mayor complejidad) sin imponerlo, y confirmar la agenda final.",
      example:
        "Les propongo empezar por [tema 1], continuar con [tema 2] y después [tema 3]. [Nombre A] y [Nombre B], ¿les parece adecuado este orden o prefieren atender otro tema primero?",
      requiredForAdvance: true,
    },
    {
      key: "c3_9",
      code: "3.9",
      title: "Transición a generación de opciones",
      label:
        "Pasar al primer tema acordado anunciando que se reunirán varias alternativas sin evaluarlas ni descartarlas todavía.",
      example:
        "Empezaremos con el primer tema: [tema neutral 1]. Les invito a proponer varias alternativas para atenderlo; por ahora no evaluaremos ni descartaremos ninguna idea.",
    },
  ] as const;

/* ============================================================================
 * ETAPA 4: GENERACIÓN DE OPCIONES (4.1 - 4.8)
 * ============================================================================ */

export const OPTIONS_SUBITEM_KEYS = [
  "o4_1",
  "o4_2",
  "o4_3",
  "o4_4",
  "o4_5",
  "o4_6",
  "o4_7",
  "o4_8",
] as const;

export type OptionsKey = (typeof OPTIONS_SUBITEM_KEYS)[number];
export type Stage4Checklist = Record<OptionsKey, boolean>;

export const OPTIONS_ITEMS: readonly StageSubitemDefinition<OptionsKey>[] = [
  {
    key: "o4_1",
    code: "4.1",
    title: "Transición desde la agenda y pizarrón",
    label:
      "Retomar el primer tema acordado y explicar el registro colaborativo en pizarrón/rotafolio (Tema | Parte A | Parte B) trabajando tema por tema.",
    example:
      "Ya tenemos confirmados los temas y su orden. Trabajaremos tema por tema con una lluvia de ideas. Anotaré [tema neutral 1] a la izquierda y arriba sus nombres para registrar las alternativas que propongan.",
  },
  {
    key: "o4_2",
    code: "4.2",
    title: "Regla de la etapa: crear sin evaluar ni descartar",
    label:
      "Explicar expresamente la regla de separar creación de evaluación: por ahora no se decide, descarta ni califica ninguna idea, y proponer una alternativa todavía NO implica compromiso definitivo.",
    example:
      "En esta etapa la regla es crear sin evaluar. Por ahora no vamos a decidir, descartar ni decir si una idea es buena o mala, y nada de lo que anotemos aquí los compromete todavía; primero reuniremos varias opciones y en la siguiente etapa las evaluaremos.",
    requiredForAdvance: true,
  },
  {
    key: "o4_3",
    code: "4.3",
    title: "Invitación a lluvia de ideas",
    label:
      "Invitar a proponer distintas alternativas conectadas con sus intereses para el tema actual, buscando varias opciones y no solo una o dos.",
    example:
      "[Nombre A], pensando en [tema neutral 1] y en lo que para usted es importante cuidar o lograr, ¿qué alternativas se le ocurren?",
  },
  {
    key: "o4_4",
    code: "4.4",
    title: "Participación equilibrada tema por tema",
    label:
      "Alternar turnos entre Parte A y Parte B dentro de cada tema, interviniendo si alguien domina, interrumpe o empieza a descartar ideas.",
    example:
      "Gracias, [Nombre A]. Ahora, [Nombre B], con la misma oportunidad, ¿qué alternativas se le ocurren para [tema neutral 1]? Permítame recordarles que ahorita solo creamos opciones sin descartarlas.",
    requiredForAdvance: true,
  },
  {
    key: "o4_5",
    code: "4.5",
    title: "Registro neutral sin soluciones propias ('devolver la bola')",
    label:
      "Registrar literalmente y en lenguaje neutral cada propuesta debajo de la parte correspondiente sin convertirla en exigencia y sin que el mediador proponga soluciones propias.",
    example:
      "Voy a registrar esta alternativa como [opción en lenguaje neutral]. ¿La anoté correctamente?",
    requiredForAdvance: true,
  },
  {
    key: "o4_6",
    code: "4.6",
    title: "Ampliación de opciones con preguntas ('¿qué más?')",
    label:
      "Usar preguntas abiertas, reflexivas, circulares o hipotéticas ('¿qué más se les ocurre?', soluciones temporales, combinaciones) para reunir varias opciones por tema.",
    example:
      "¿Qué más se les ocurre, aunque sea una idea inicial? ¿Cómo podría verse una alternativa temporal o combinada que cuide lo importante para ambos?",
  },
  {
    key: "o4_7",
    code: "4.7",
    title: "Cierre de generación por tema",
    label:
      "Leer en lenguaje neutral las alternativas reunidas para el tema, confirmar si desean agregar algo más y repetir con el siguiente tema de la agenda.",
    example:
      "Para [tema neutral 1] quedaron registradas estas alternativas: [lectura neutral]. ¿Hay alguna otra que deseen agregar antes de pasar al siguiente tema?",
    requiredForAdvance: true,
  },
  {
    key: "o4_8",
    code: "4.8",
    title: "Transición a evaluación de opciones",
    label:
      "Anunciar el paso a la etapa 5 una vez reunidas varias opciones por tema para revisarlas con criterios objetivos, ventajas, desventajas y viabilidad.",
    example:
      "Ya reunimos varias alternativas para los temas de la agenda. Ahora pasaremos a evaluarlas con criterios objetivos, revisando ventajas, desventajas y viabilidad para que ustedes elijan.",
  },
] as const;

/* ============================================================================
 * ETAPA 5: EVALUACIÓN DE OPCIONES (5.1 - 5.8)
 * ============================================================================ */

export const EVALUATION_SUBITEM_KEYS = [
  "e5_1",
  "e5_2",
  "e5_3",
  "e5_4",
  "e5_5",
  "e5_6",
  "e5_7",
  "e5_8",
] as const;

export type EvaluationKey = (typeof EVALUATION_SUBITEM_KEYS)[number];
export type Stage5Checklist = Record<EvaluationKey, boolean>;

export const EVALUATION_ITEMS: readonly StageSubitemDefinition<EvaluationKey>[] =
  [
    {
      key: "e5_1",
      code: "5.1",
      title: "Transición tema por tema desde generación",
      label:
        "Retomar las opciones registradas por tema en el orden de la agenda y anunciar que se revisarán para que las partes elijan.",
      example:
        "Ya generamos varias opciones. Ahora las evaluaremos tema por tema en el orden acordado, empezando por [tema neutral 1], donde quedaron registradas las siguientes alternativas: [...].",
    },
    {
      key: "e5_2",
      code: "5.2",
      title: "Criterios objetivos acordados",
      label:
        "Proponer o ayudar a acordar criterios objetivos con ambas partes (interés de hijos/terceros, tiempos, costos, distancias, capacidad real de cumplimiento, legalidad) sin imponerlos.",
      example:
        "Antes de comparar, acordemos criterios objetivos: bienestar de [hijos/terceros], tiempos, costos, distancias, capacidad real de cumplimiento y respeto a la ley. [Nombre A] y [Nombre B], ¿les parecen adecuados o agregarían alguno?",
      requiredForAdvance: true,
    },
    {
      key: "e5_3",
      code: "5.3",
      title: "Ventajas y desventajas alternando turnos",
      label:
        "Revisar opción por opción preguntando ventajas y desventajas con turnos equilibrados entre Parte A y Parte B, redirigiendo si hay ataques personales.",
      example:
        "Revisemos [opción 1]. [Nombre A], ¿qué ventajas y qué desventajas observa? Gracias. [Nombre B], ¿qué ventajas y desventajas observa usted en esta misma opción?",
      requiredForAdvance: true,
    },
    {
      key: "e5_4",
      code: "5.4",
      title: "Viabilidad, Prueba de Realidad, Plan B y Caucus/MAAN",
      label:
        "Aplicar prueba de realidad (ingresos reales, tiempos, costos, obstáculos y Plan B ante imprevistos). Si un tema se bloquea o polariza, ofrecer Caucus equitativo y confidencial para explorar intereses, empatía y MAAN.",
      example:
        "¿Esta opción puede cumplirse en la práctica con sus ingresos, tiempos y distancias? ¿Qué Plan B preverían ante un imprevisto? [Si hay bloqueo]: Propongo unas sesiones privadas equitativas para revisar con calma qué es indispensable y cuáles serían sus alternativas si hoy no hay acuerdo.",
      requiredForAdvance: true,
    },
    {
      key: "e5_5",
      code: "5.5",
      title: "Ajustes y combinaciones",
      label:
        "Explorar modificaciones o combinaciones entre opciones propuestas por las partes para mejorar su viabilidad y atender ambos intereses.",
      example:
        "Con lo que identificaron, ¿qué parte de una opción podría combinarse con otra o qué ajuste concreto la haría más viable para ambos?",
    },
    {
      key: "e5_6",
      code: "5.6",
      title: "Elección de las partes sin imponer",
      label:
        "Facilitar que ambas partes elijan libremente la alternativa que mejor responde a sus intereses y criterios sin presionar ni imponer solución propia.",
      example:
        "De las opciones evaluadas, ¿cuál consideran que atiende mejor los intereses de ambos y puede cumplirse en la práctica? ¿Qué ajuste faltaría para que ambos puedan aceptarla libremente?",
    },
    {
      key: "e5_7",
      code: "5.7",
      title: "Confirmación por tema o pendiente sin presionar",
      label:
        "Confirmar con ambas partes la opción elegida para cada tema; si un tema se bloquea, dejarlo anotado como pendiente sin presionar y continuar con la agenda.",
      example:
        "Para [tema neutral 1], la opción elegida es [opción]. ¿Es correcto para ambos? [Si se bloquea]: Dejaremos este tema como pendiente sin presionar una decisión y continuaremos con el siguiente.",
      requiredForAdvance: true,
    },
    {
      key: "e5_8",
      code: "5.8",
      title: "Puntualización operativa en rotafolio y transición al cierre",
      label:
        "Puntualizar en el rotafolio qué se hará, quién, cuánto, cómo, cuándo y dónde para cada opción elegida y anunciar el paso al cierre/redacción del convenio.",
      example:
        "Ya puntualizamos en el rotafolio qué, quién, cuánto, cómo, cuándo y dónde para los temas elegidos. Ahora pasaremos al cierre para revisar punto por punto los compromisos, sus efectos jurídicos y aceptación libre.",
    },
  ] as const;

/* ============================================================================
 * ETAPA 6: CIERRE Y ACUERDO (6.1 - 6.7)
 * ============================================================================ */

export const CLOSING_SUBITEM_KEYS = [
  "f6_1",
  "f6_2",
  "f6_3",
  "f6_4",
  "f6_5",
  "f6_6",
  "f6_7",
] as const;

export type ClosingKey = (typeof CLOSING_SUBITEM_KEYS)[number];
export type Stage6Checklist = Record<ClosingKey, boolean>;

export const CLOSING_ITEMS: readonly StageSubitemDefinition<ClosingKey>[] = [
  {
    key: "f6_1",
    code: "6.1",
    title: "Transición desde evaluación de opciones",
    label:
      "Retomar las opciones elegidas por tema y anunciar que se revisarán punto por punto antes de formalizar.",
    example:
      "Ya revisamos y evaluamos las opciones de la agenda. Ahora pasaremos al cierre para revisar punto por punto lo elegido y verificar que cada compromiso sea claro, específico y realizable.",
  },
  {
    key: "f6_2",
    code: "6.2",
    title: "Revisión punto por punto 5W (qué, quién, cuándo, dónde, cómo)",
    label:
      "Leer cada compromiso y precisar qué se hará, quién lo hará, cuándo, dónde, cómo, vigencia y plan de contingencia, eliminando ambigüedades.",
    example:
      "En el primer punto acordado, precisemos: ¿qué se hará exactamente, quién lo hará, cuándo, dónde y cómo? ¿La cantidad, horario, lugar y fecha de inicio quedaron correctos?",
  },
  {
    key: "f6_3",
    code: "6.3",
    title:
      "Efecto jurídico Art. 98 (10 días hábiles), incumplimiento y cláusulas morales",
    label:
      "Explicar que el convenio debe remitirse al Sistema de Convenios en 10 días hábiles y adquiere efectos de cosa juzgada desde su registro/inscripción (Art. 98 LGMASC) con exigibilidad en vía de apremio; distinguir obligaciones concretas ejecutables de compromisos éticos/morales no ejecutables coactivamente.",
    example:
      "Los compromisos concretos de dar, hacer o no hacer se remitirán al Sistema de Convenios en un plazo de 10 días hábiles y tendrán efectos de cosa juzgada desde su inscripción (Art. 98 LGMASC), ejecutables en vía de apremio si se incumplen. En cambio, los compromisos generales o morales (como tratarse con respeto) pueden constar, pero no son ejecutables coactivamente.",
  },
  {
    key: "f6_4",
    code: "6.4",
    title: "Lectura en voz alta, comprensión y aceptación libre por separado",
    label:
      "Dar lectura íntegra en voz alta al convenio antes de firmar y preguntar expresamente a cada parte, por separado, si comprende cada punto y sus efectos y si lo acepta libremente, sin presionar jamás.",
    example:
      "Les leeré en voz alta el convenio completo. [Nombre A], ¿comprende cada uno de los puntos acordados y sus efectos, y los acepta libremente? [Nombre B], ¿comprende cada punto y sus efectos, y los acepta libremente?",
  },
  {
    key: "f6_5",
    code: "6.5",
    title:
      "Protección de ley y derechos de terceros/NNA (+ Art. 97: 30 días y prevenciones 10/10)",
    label:
      "Verificar legalidad, existencia/validez y derechos de terceros o NNA; si es facilitador privado con NNA, terceros, víctimas de violencia o vulnerables, advertir revisión/validación ante Centro Público en máximo 30 días hábiles (prevenciones 10 días al facilitador / 10 días a las partes, Art. 97 LGMASC).",
    example:
      "Verifiquemos que estos acuerdos respetan la ley y protegen adecuadamente los derechos de [hijos o terceros afectados]. [Si aplica facilitador privado]: Conforme al Art. 97 de la LGMASC, se presentará ante el Centro Público para validación (máximo 30 días hábiles; si hay prevenciones, 10 días hábiles al facilitador y, en su defecto, 10 días a las partes).",
  },
  {
    key: "f6_6",
    code: "6.6",
    title: "Cierre con acuerdo total (firmas, copias y destrucción de notas)",
    label:
      "Recabar firmas (o huella + firma a ruego si aplica), entregar copia certificada/original a cada parte, destruir notas personales por confidencialidad, agradecer la participación y reconocer el esfuerzo realizado.",
    example:
      "Procederemos a firmar el convenio, entregarles sus copias y destruir mis notas personales en respeto a la confidencialidad, realizando el registro correspondiente. Les agradezco su disposición y reconozco el esfuerzo que realizaron.",
  },
  {
    key: "f6_7",
    code: "6.7",
    title: "Cierre con acuerdo parcial o sin acuerdo",
    label:
      "En acuerdo parcial: formalizar solo lo consensuado dejando a salvo derechos sobre pendientes. Sin acuerdo: agradecer sin presionar ni juzgar, reconocer avances, dejar a salvo derechos y emitir constancia neutral (solo que se intentó sin acuerdo, sin culpar a nadie y cuidando confidencialidad).",
    example:
      "Hoy lograron acordar [puntos] y quedan a salvo sus derechos sobre [temas pendientes]. [Si no hubo acuerdo]: Aunque hoy no llegaron a un acuerdo, les agradezco su disposición y reconozco los avances en el diálogo; se dejará constancia neutral de que se intentó la mediación sin acuerdo, sin señalar culpables y cuidando la confidencialidad.",
  },
] as const;

/* ============================================================================
 * CATÁLOGO UNIFICADO DE ETAPAS (1..6)
 * ============================================================================ */

export const ALL_STAGE_SUBITEM_KEYS = [
  ...DAM_SUBITEM_KEYS,
  ...NARRATION_SUBITEM_KEYS,
  ...CLARIFICATION_SUBITEM_KEYS,
  ...OPTIONS_SUBITEM_KEYS,
  ...EVALUATION_SUBITEM_KEYS,
  ...CLOSING_SUBITEM_KEYS,
] as const;

export type AnyStageSubitemKey = (typeof ALL_STAGE_SUBITEM_KEYS)[number];

export interface StageDefinition {
  stage: StageNumber;
  code: string;
  title: string;
  shortTitle: string;
  description: string;
  goldenRules: readonly string[];
  items: readonly StageSubitemDefinition[];
}

const STAGE_1_FLAT_ITEMS: readonly StageSubitemDefinition<DamSubitemKey>[] =
  DAM_SECTIONS.flatMap((section) =>
    section.items.map((item) => ({
      key: item.key,
      code: item.code,
      title: `${item.code} ${section.shortTitle}`,
      label: item.label,
      example: item.example,
      requiredForAdvance: item.requiredForAdvance,
    }))
  );

export const STAGE_DEFINITIONS: readonly StageDefinition[] = [
  {
    stage: 1,
    code: "1",
    title: "1. Discurso de apertura de la mediación (DAM)",
    shortTitle: "Apertura (DAM)",
    description:
      "Recepción cordial, presentación del facilitador, explicación del procedimiento, principios MASC (incl. excepción Art. 6 fr. IV), roles, reglas de convivencia y cierre con confirmación de comprensión y voluntariedad individual.",
    goldenRules: [
      "Verificar comprensión del procedimiento y reglas antes de pasar a narración.",
      "Confirmar voluntariedad por separado con cada una de las partes (1.7.3).",
      "Mencionar la excepción legal de confidencialidad (Art. 6 fr. IV LGMASC).",
    ],
    items: STAGE_1_FLAT_ITEMS,
  },
  {
    stage: 2,
    code: "2",
    title: "2. Etapa narrativa o de recolección de información",
    shortTitle: "Narración",
    description:
      "Acuerdo de turno, escucha activa de ambas partes sin interrupciones, preguntas estratégicas (hechos, emoción, contexto y terceros obligatorios), parafraseo neutral tentativo y resumen integrador verificado.",
    goldenRules: [
      "Usar 'Si entendí bien' / 'Por lo que me comparte' y emoción tentativa 'Parece que se ha sentido...'; nunca 'Por lo que yo veo' ni 'Tú te sientes...'.",
      "No preguntar a la segunda parte '¿qué opina de lo que dijo A?' para evitar réplica o defensa.",
      "Es obligatorio indagar terceros involucrados o afectados (2.3.4).",
    ],
    items: NARRATION_ITEMS,
  },
  {
    stage: 3,
    code: "3",
    title: "3. Clarificación, intereses, temas y agenda",
    shortTitle: "Clarificación y Agenda",
    description:
      "Pasar de posiciones a intereses y necesidades de ambas partes, distinguir intereses comunes y diferentes, redactar temas en lenguaje neutral, confirmarlos por separado y acordar el orden de la agenda.",
    goldenRules: [
      "Formular siempre los temas en lenguaje neutral y común, nunca como acusación o exigencia de una parte.",
      "Confirmar intereses y temas por separado con ambas partes antes de definir el orden.",
      "Acordar el orden de la agenda con ambas partes sin imponerlo.",
    ],
    items: CLARIFICATION_ITEMS,
  },
  {
    stage: 4,
    code: "4",
    title: "4. Generación de opciones",
    shortTitle: "Opciones",
    description:
      "Lluvia de ideas colaborativa tema por tema en pizarrón (Tema | Parte A | Parte B) alternando turnos, registrando en lenguaje neutral y ampliando alternativas sin evaluar, descartar ni proponer soluciones propias.",
    goldenRules: [
      "Separar creación de evaluación: si se evalúa o descarta en esta etapa, baja el desempeño.",
      "El mediador nunca propone soluciones propias.",
      "Generar varias opciones por tema trabajando tema por tema con turnos alternados.",
    ],
    items: OPTIONS_ITEMS,
  },
  {
    stage: 5,
    code: "5",
    title: "5. Evaluación de opciones",
    shortTitle: "Evaluación",
    description:
      "Acordar criterios objetivos, revisar ventajas y desventajas alternando turnos, aplicar prueba de realidad (viabilidad y contingencias), explorar ajustes/combinaciones y confirmar la elección libre por tema.",
    goldenRules: [
      "Acordar criterios objetivos con ambas partes antes de comparar opciones.",
      "Aplicar prueba de realidad: tiempos, costos, distancias, obstáculos y plan de contingencia.",
      "Si un tema se bloquea, dejarlo como pendiente sin presionar una decisión.",
    ],
    items: EVALUATION_ITEMS,
  },
  {
    stage: 6,
    code: "6",
    title: "6. Cierre y acuerdo",
    shortTitle: "Cierre y Convenio",
    description:
      "Revisión punto por punto (5W: qué, quién, cuándo, dónde, cómo), explicación de efectos jurídicos Art. 98 y distinción entre obligaciones concretas y cláusulas morales, aceptación libre por separado, legalidad/NNA (Art. 97) y cierre respetuoso con acuerdo total, parcial o sin acuerdo.",
    goldenRules: [
      "Precisar cada obligación con qué, quién, cuándo, dónde y cómo; acuerdos ambiguos bajan el desempeño.",
      "Distinguir obligaciones concretas ejecutables de compromisos generales o morales.",
      "Nunca presionar para aceptar ni cerrar de forma abrupta si no hay acuerdo.",
    ],
    items: CLOSING_ITEMS,
  },
] as const;

/* ============================================================================
 * GUÍA OFICIAL DE CAUCUS (C.1 - C.7) Y BANCO DE PREGUNTAS "MÁGICAS" (2 - 8)
 * ============================================================================ */

export const CAUCUS_INTRO_RULES = [
  {
    code: "1.1",
    title: "Definición práctica",
    description:
      "Preguntas abiertas, reflexivas, circulares o hipotéticas que ayudan a pasar de la posición al interés, bajar tensión y abrir opciones sin acusar ni sugerir la respuesta.",
  },
  {
    code: "1.2",
    title: "Momentos de uso",
    description:
      "Estancamiento, polarización, posición rígida, emoción intensa, caucus, clarificación de intereses y generación de opciones.",
  },
  {
    code: "1.3",
    title: "Regla de rúbrica",
    description:
      "Evitar preguntas sugestivas, acusatorias o con juicio. Omitir reflexivas, circulares o hipotéticas cuando una parte se aferra a su posición, hay polarización o la mediación se estanca es desempeño deficiente.",
  },
] as const;

export const MAGIC_QUESTIONS_ERRORS = [
  "Preguntas sugestivas: “¿No cree que debería aceptar?”",
  "Preguntas acusatorias: “¿Por qué siempre hace lo mismo?”",
  "Preguntas con solución propia: “¿Y si mejor le da la mitad?”",
  "Interrogar sin escuchar ni parafrasear.",
] as const;

export interface CaucusGuideSection {
  code: "C.1" | "C.2" | "C.3" | "C.4" | "C.5" | "C.6" | "C.7";
  title: string;
  points: readonly string[];
  script?: string;
}

export const CAUCUS_GUIDE: readonly CaucusGuideSection[] = [
  {
    code: "C.1",
    title: "Cuándo ofrecerlo",
    points: [
      "Tensión intensa, llanto, gritos o bloqueo emocional.",
      "Una parte domina, presiona o no deja hablar a la otra.",
      "Información sensible que no puede decirse frente a la otra parte.",
      "Estancamiento o necesidad de explorar opciones con calma.",
      "A petición expresa de cualquiera de las partes.",
    ],
  },
  {
    code: "C.2",
    title: "Cómo proponerlo sin perder imparcialidad",
    points: [
      "Explicar que se conversará por separado con ambas partes con el mismo tiempo y oportunidad.",
      "Reiterar que lo conversado en privado es confidencial y solo se compartirá en sesión conjunta con autorización expresa.",
    ],
    script:
      "Para cuidar el diálogo, propongo que conversemos unos minutos por separado con cada uno. Tendrán el mismo tiempo y oportunidad. Lo que me compartan en privado será confidencial y solo lo llevaré a la sesión conjunta si ustedes me autorizan.",
  },
  {
    code: "C.3",
    title: "Orden y tiempos equivalentes",
    points: [
      "Otorgar el mismo tiempo aproximado a ambas partes.",
      "Explicar con cortesía a quien espera dónde aguardará y asegurarle que enseguida tendrá su turno.",
    ],
  },
  {
    code: "C.4",
    title: "Desarrollo del caucus",
    points: [
      "Escucha activa y validación emocional.",
      "Clarificar intereses, preocupaciones y límites reales.",
      "Explorar opciones sin aconsejar ni imponer soluciones.",
      "Antes de cerrar, preguntar expresamente qué información autoriza compartir y en qué términos.",
    ],
  },
  {
    code: "C.5",
    title: "Confidencialidad",
    points: [
      "No revelar lo hablado en privado sin autorización expresa.",
      "No usar información confidencial para presionar a la otra parte.",
      "Cuidar y resguardar notas conforme al principio de confidencialidad.",
    ],
  },
  {
    code: "C.6",
    title: "Regreso a sesión conjunta",
    points: [
      "Agradecer la espera y disposición de ambas partes.",
      "Retomar únicamente la información autorizada, siempre en lenguaje neutral.",
      "Reordenar temas o continuar la etapa en la que se encontraban.",
    ],
  },
  {
    code: "C.7",
    title: "Errores que bajan desempeño",
    points: [
      "Dar más tiempo, confianza o trato preferencial a una parte.",
      "Convertirse en mensajero de exigencias o amenazas.",
      "Revelar información privada no autorizada (fuga de caucus).",
      "Usar el caucus para aconsejar o imponer una solución.",
    ],
  },
] as const;

export interface MagicQuestionItem {
  code: string;
  label: string;
  question: string;
}

export interface MagicQuestionCategory {
  id: string;
  sectionNumber: 2 | 3 | 4 | 5 | 6 | 7 | 8;
  title: string;
  purpose: string;
  questions: readonly MagicQuestionItem[];
}

export const MAGIC_QUESTIONS_BANK: readonly MagicQuestionCategory[] = [
  {
    id: "bajar-tension",
    sectionNumber: 2,
    title: "Para bajar tensión y comprender",
    purpose: "Desescalar emociones intensas y enfocar la necesidad inmediata.",
    questions: [
      {
        code: "2.1",
        label: "Preocupación central",
        question: "¿Qué es lo que más le preocupa de esta situación?",
      },
      {
        code: "2.2",
        label: "Necesidad de tranquilidad",
        question: "¿Qué necesitaría que pasara para sentirse más tranquilo/a?",
      },
      {
        code: "2.3",
        label: "Prioridad",
        question:
          "Si pudiera pedir una sola cosa hoy, ¿cuál sería la más importante?",
      },
    ],
  },
  {
    id: "posicion-a-interes",
    sectionNumber: 3,
    title: "Para pasar de posición a interés",
    purpose: "Descubrir la necesidad o finalidad detrás de una exigencia rígida.",
    questions: [
      {
        code: "3.1",
        label: "Interés de fondo",
        question: "Detrás de eso que pide, ¿qué busca cuidar o lograr?",
      },
      {
        code: "3.2",
        label: "Finalidad",
        question: "¿Para qué le serviría que eso se resolviera así?",
      },
      {
        code: "3.3",
        label: "Impacto en vida diaria",
        question:
          "¿Qué cambiaría en su vida diaria si este tema quedara resuelto?",
      },
    ],
  },
  {
    id: "circulares",
    sectionNumber: 4,
    title: "Preguntas circulares",
    purpose: "Ampliar la perspectiva hacia la otra parte o terceros afectados.",
    questions: [
      {
        code: "4.1",
        label: "Mirada de la otra parte",
        question:
          "Si la otra parte escuchara esto con calma, ¿qué cree que le preocuparía?",
      },
      {
        code: "4.2",
        label: "Terceros afectados",
        question:
          "¿Cómo cree que están viviendo esto sus hijos o las personas afectadas?",
      },
      {
        code: "4.3",
        label: "Puente de comunicación",
        question:
          "¿Qué cree que necesitaría escuchar la otra parte para bajar la tensión?",
      },
    ],
  },
  {
    id: "hipoteticas",
    sectionNumber: 5,
    title: "Preguntas hipotéticas",
    purpose: "Abrir escenarios futuros y alternativas temporales sin comprometer aún.",
    questions: [
      {
        code: "5.1",
        label: "Futuro resuelto",
        question:
          "Si mañana este conflicto estuviera resuelto, ¿qué sería diferente?",
      },
      {
        code: "5.2",
        label: "Solución temporal",
        question:
          "¿Qué pasaría si probaran una solución temporal por un mes y luego la revisaran?",
      },
      {
        code: "5.3",
        label: "Sin obstáculo",
        question:
          "Si no existiera este obstáculo, ¿qué opción se le ocurriría?",
      },
    ],
  },
  {
    id: "destrabar-rigidas",
    sectionNumber: 6,
    title: "Para destrabar posiciones rígidas",
    purpose: "Distinguir lo indispensable de lo flexible y explorar concesiones viables.",
    questions: [
      {
        code: "6.1",
        label: "Indispensable y ajustable",
        question:
          "¿Qué parte es indispensable para usted y qué parte podría ajustarse?",
      },
      {
        code: "6.2",
        label: "Oferta posible",
        question:
          "¿Qué estaría dispuesto/a a ofrecer para acercarse a una solución?",
      },
      {
        code: "6.3",
        label: "Propuesta aceptable para ambos",
        question:
          "¿Cuál sería una propuesta que la otra parte pudiera aceptar sin sentirse derrotada?",
      },
    ],
  },
  {
    id: "generar-opciones",
    sectionNumber: 7,
    title: "Para generar opciones",
    purpose: "Multiplicar alternativas, variaciones y uso de recursos existentes.",
    questions: [
      {
        code: "7.1",
        label: "Apertura",
        question: "¿Qué otras maneras se le ocurren de resolver este tema?",
      },
      {
        code: "7.2",
        label: "Variación",
        question:
          "¿Cómo podría modificarse esa idea para que funcione para ambos?",
      },
      {
        code: "7.3",
        label: "Recursos",
        question: "¿Con qué apoyos o recursos cuentan para llevarlo a cabo?",
      },
    ],
  },
  {
    id: "cierre-caucus",
    sectionNumber: 8,
    title: "Preguntas de cierre del caucus",
    purpose: "Definir con precisión qué se autoriza compartir y qué permanece confidencial.",
    questions: [
      {
        code: "8.1",
        label: "Autorización para compartir",
        question:
          "De lo que conversamos, ¿qué me autoriza a compartir en la sesión conjunta y cómo quiere que lo diga?",
      },
      {
        code: "8.2",
        label: "Reserva confidencial",
        question: "¿Qué prefiere que quede solo entre nosotros?",
      },
    ],
  },
] as const;

/* ============================================================================
 * CHECKLISTS POR ETAPA Y HELPERS PUROS
 * ============================================================================ */

export interface StageChecklists {
  stage1: DamChecklist;
  stage2: Stage2Checklist;
  stage3: Stage3Checklist;
  stage4: Stage4Checklist;
  stage5: Stage5Checklist;
  stage6: Stage6Checklist;
}

export interface LegacyNarrationChecklist {
  turnoInicioAcordado: boolean;
  narracionParteA: boolean;
  preguntasParteA: boolean;
  parafraseoYValidacionA: boolean;
  transicionYNarracionB: boolean;
  preguntasParafraseoB: boolean;
  resumenIntegrador: boolean;
}

function createRecordWithValue<K extends string>(
  keys: readonly K[],
  value: boolean
): Record<K, boolean> {
  const result = {} as Record<K, boolean>;
  for (const key of keys) {
    result[key] = value;
  }
  return result;
}

function normalizeRecord<K extends string>(
  keys: readonly K[],
  raw: unknown
): Record<K, boolean> {
  const result = createRecordWithValue(keys, false);
  if (!raw || typeof raw !== "object") {
    return result;
  }
  const obj = raw as Record<string, unknown>;
  for (const key of keys) {
    result[key] = Boolean(obj[key]);
  }
  return result;
}

export function createEmptyStageChecklists(): StageChecklists {
  return {
    stage1: createEmptyDamChecklist(),
    stage2: createRecordWithValue(NARRATION_SUBITEM_KEYS, false),
    stage3: createRecordWithValue(CLARIFICATION_SUBITEM_KEYS, false),
    stage4: createRecordWithValue(OPTIONS_SUBITEM_KEYS, false),
    stage5: createRecordWithValue(EVALUATION_SUBITEM_KEYS, false),
    stage6: createRecordWithValue(CLOSING_SUBITEM_KEYS, false),
  };
}

export function createCompletedChecklistsBeforeStage(
  stage: StageNumber
): StageChecklists {
  return {
    stage1: stage > 1 ? createCompletedDamChecklist() : createEmptyDamChecklist(),
    stage2: createRecordWithValue(NARRATION_SUBITEM_KEYS, stage > 2),
    stage3: createRecordWithValue(CLARIFICATION_SUBITEM_KEYS, stage > 3),
    stage4: createRecordWithValue(OPTIONS_SUBITEM_KEYS, stage > 4),
    stage5: createRecordWithValue(EVALUATION_SUBITEM_KEYS, stage > 5),
    stage6: createRecordWithValue(CLOSING_SUBITEM_KEYS, false),
  };
}

export function syncLegacyNarrationChecklist(
  stage2: Stage2Checklist
): LegacyNarrationChecklist {
  const norm = normalizeRecord(NARRATION_SUBITEM_KEYS, stage2);
  return {
    turnoInicioAcordado: norm.n2_1,
    narracionParteA: norm.n2_2,
    preguntasParteA:
      norm.n2_3_1 || norm.n2_3_2 || norm.n2_3_3 || norm.n2_3_4,
    parafraseoYValidacionA: norm.n2_4,
    transicionYNarracionB: norm.n2_5,
    preguntasParafraseoB: norm.n2_6 || norm.n2_7,
    resumenIntegrador: norm.n2_8,
  };
}

export function legacyNarrationToStage2(
  legacy?: Partial<LegacyNarrationChecklist>
): Stage2Checklist {
  const result = createRecordWithValue(NARRATION_SUBITEM_KEYS, false);
  if (!legacy || typeof legacy !== "object") {
    return result;
  }
  result.n2_1 = Boolean(legacy.turnoInicioAcordado);
  result.n2_2 = Boolean(legacy.narracionParteA);
  const hasQuestionsA = Boolean(legacy.preguntasParteA);
  result.n2_3_1 = hasQuestionsA;
  result.n2_3_2 = hasQuestionsA;
  result.n2_3_3 = hasQuestionsA;
  result.n2_3_4 = hasQuestionsA;
  result.n2_4 = Boolean(legacy.parafraseoYValidacionA);
  result.n2_5 = Boolean(legacy.transicionYNarracionB);
  const hasB = Boolean(legacy.preguntasParafraseoB);
  result.n2_6 = hasB;
  result.n2_7 = hasB;
  result.n2_8 = Boolean(legacy.resumenIntegrador);
  return result;
}

export function normalizeStageChecklists(
  raw?: unknown,
  legacyDam?: unknown,
  legacyNarration?: unknown
): StageChecklists {
  const obj =
    raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};

  const stage1 = mergeDamChecklistsMonotonic(
    normalizeDamChecklist(obj.stage1),
    normalizeDamChecklist(legacyDam)
  );

  const stage2Raw = normalizeRecord(NARRATION_SUBITEM_KEYS, obj.stage2);
  const stage2Legacy = legacyNarrationToStage2(
    legacyNarration && typeof legacyNarration === "object"
      ? (legacyNarration as Partial<LegacyNarrationChecklist>)
      : undefined
  );
  const stage2 = createRecordWithValue(NARRATION_SUBITEM_KEYS, false);
  for (const key of NARRATION_SUBITEM_KEYS) {
    stage2[key] = stage2Raw[key] || stage2Legacy[key];
  }

  return {
    stage1,
    stage2,
    stage3: normalizeRecord(CLARIFICATION_SUBITEM_KEYS, obj.stage3),
    stage4: normalizeRecord(OPTIONS_SUBITEM_KEYS, obj.stage4),
    stage5: normalizeRecord(EVALUATION_SUBITEM_KEYS, obj.stage5),
    stage6: normalizeRecord(CLOSING_SUBITEM_KEYS, obj.stage6),
  };
}

const STAGE_1_KEY_SET = new Set<string>(DAM_SUBITEM_KEYS);
const STAGE_2_KEY_SET = new Set<string>(NARRATION_SUBITEM_KEYS);
const STAGE_3_KEY_SET = new Set<string>(CLARIFICATION_SUBITEM_KEYS);
const STAGE_4_KEY_SET = new Set<string>(OPTIONS_SUBITEM_KEYS);
const STAGE_5_KEY_SET = new Set<string>(EVALUATION_SUBITEM_KEYS);
const STAGE_6_KEY_SET = new Set<string>(CLOSING_SUBITEM_KEYS);

export function mergeStageChecklistsDelta(
  prev: StageChecklists,
  delta?: string[] | null
): StageChecklists {
  const next = normalizeStageChecklists(prev);
  if (!Array.isArray(delta) || delta.length === 0) {
    return next;
  }

  for (const rawKey of delta) {
    if (typeof rawKey !== "string") continue;
    const key = rawKey.trim();
    if (STAGE_1_KEY_SET.has(key)) {
      next.stage1[key as DamSubitemKey] = true;
    } else if (STAGE_2_KEY_SET.has(key)) {
      next.stage2[key as NarrationKey] = true;
    } else if (STAGE_3_KEY_SET.has(key)) {
      next.stage3[key as ClarificationKey] = true;
    } else if (STAGE_4_KEY_SET.has(key)) {
      next.stage4[key as OptionsKey] = true;
    } else if (STAGE_5_KEY_SET.has(key)) {
      next.stage5[key as EvaluationKey] = true;
    } else if (STAGE_6_KEY_SET.has(key)) {
      next.stage6[key as ClosingKey] = true;
    }
  }

  return next;
}

export function mergeStageChecklistsMonotonic(
  prev: unknown,
  next: unknown
): StageChecklists {
  const prevNorm = normalizeStageChecklists(prev);
  const nextNorm = normalizeStageChecklists(next);
  const merged = createEmptyStageChecklists();

  for (const k of DAM_SUBITEM_KEYS) {
    merged.stage1[k] = prevNorm.stage1[k] || nextNorm.stage1[k];
  }
  for (const k of NARRATION_SUBITEM_KEYS) {
    merged.stage2[k] = prevNorm.stage2[k] || nextNorm.stage2[k];
  }
  for (const k of CLARIFICATION_SUBITEM_KEYS) {
    merged.stage3[k] = prevNorm.stage3[k] || nextNorm.stage3[k];
  }
  for (const k of OPTIONS_SUBITEM_KEYS) {
    merged.stage4[k] = prevNorm.stage4[k] || nextNorm.stage4[k];
  }
  for (const k of EVALUATION_SUBITEM_KEYS) {
    merged.stage5[k] = prevNorm.stage5[k] || nextNorm.stage5[k];
  }
  for (const k of CLOSING_SUBITEM_KEYS) {
    merged.stage6[k] = prevNorm.stage6[k] || nextNorm.stage6[k];
  }

  return merged;
}

export interface StageProgressResult {
  doneCount: number;
  totalCount: number;
  pct: number;
  isComplete: boolean;
  missingRequired: Array<{ key: string; code: string; title: string }>;
}

function getStageMap(
  stage: StageNumber,
  checklists: StageChecklists
): Record<string, boolean> {
  const norm = normalizeStageChecklists(checklists);
  switch (stage) {
    case 1:
      return norm.stage1;
    case 2:
      return norm.stage2;
    case 3:
      return norm.stage3;
    case 4:
      return norm.stage4;
    case 5:
      return norm.stage5;
    case 6:
      return norm.stage6;
  }
}

export function getStageProgress(
  stage: StageNumber,
  checklists: StageChecklists
): StageProgressResult {
  const def = STAGE_DEFINITIONS.find((s) => s.stage === stage);
  if (!def) {
    return {
      doneCount: 0,
      totalCount: 0,
      pct: 0,
      isComplete: false,
      missingRequired: [],
    };
  }

  const map = getStageMap(stage, checklists);
  let doneCount = 0;
  const missingRequired: Array<{ key: string; code: string; title: string }> =
    [];

  for (const item of def.items) {
    const done = Boolean(map[item.key]);
    if (done) {
      doneCount += 1;
    } else if (item.requiredForAdvance) {
      missingRequired.push({
        key: item.key,
        code: item.code,
        title: item.title,
      });
    }
  }

  const totalCount = def.items.length;
  const pct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  return {
    doneCount,
    totalCount,
    pct,
    isComplete: totalCount > 0 && doneCount === totalCount,
    missingRequired,
  };
}

export interface AutoAdvanceResult {
  canAdvance: boolean;
  missingRequired: string[];
  missingCodes: string[];
}

const ADVANCE_GUARD_KEYS: Record<1 | 2 | 3 | 4 | 5, readonly string[]> = {
  1: ["s1_7_1", "s1_7_2", "s1_7_3"],
  2: ["n2_3_4", "n2_4", "n2_7", "n2_8"],
  3: ["c3_3", "c3_4", "c3_6", "c3_7", "c3_8"],
  4: ["o4_2", "o4_4", "o4_5", "o4_7"],
  5: ["e5_2", "e5_3", "e5_4", "e5_7"],
};

const ITEM_CODE_BY_KEY = new Map<string, string>(
  STAGE_DEFINITIONS.flatMap((stageDef) =>
    stageDef.items.map((item) => [item.key, item.code] as const)
  )
);

export function canAutoAdvanceStage(
  currentStage: number,
  checklists: StageChecklists
): AutoAdvanceResult {
  if (
    currentStage !== 1 &&
    currentStage !== 2 &&
    currentStage !== 3 &&
    currentStage !== 4 &&
    currentStage !== 5
  ) {
    return {
      canAdvance: false,
      missingRequired: [],
      missingCodes: [],
    };
  }

  const map = getStageMap(currentStage, checklists);
  const requiredKeys = ADVANCE_GUARD_KEYS[currentStage];
  const missingRequired: string[] = [];
  const missingCodes: string[] = [];

  for (const key of requiredKeys) {
    if (!map[key]) {
      missingRequired.push(key);
      missingCodes.push(ITEM_CODE_BY_KEY.get(key) ?? key);
    }
  }

  return {
    canAdvance: missingRequired.length === 0,
    missingRequired,
    missingCodes,
  };
}

export interface NextPendingSubitem {
  key: string;
  code: string;
  title: string;
  label: string;
  example: string;
  isRequired: boolean;
}

export function getNextPendingSubitem(
  stage: number,
  checklists: StageChecklists,
  names?: { nameA: string; nameB: string }
): NextPendingSubitem | null {
  if (stage < 1 || stage > 6) return null;
  const stageNum = stage as StageNumber;
  const def = STAGE_DEFINITIONS.find((s) => s.stage === stageNum);
  if (!def) return null;

  const map = getStageMap(stageNum, checklists);
  const item = def.items.find((it) => !map[it.key]);
  if (!item) return null;

  const applyNames = (text: string): string => {
    if (!names) return text;
    return text
      .replaceAll("[Nombre A]", names.nameA)
      .replaceAll("[Nombre B]", names.nameB)
      .replaceAll("[nombre]", names.nameA);
  };

  return {
    key: item.key,
    code: item.code,
    title: item.title,
    label: applyNames(item.label),
    example: applyNames(item.example),
    isRequired: Boolean(item.requiredForAdvance),
  };
}
