import { DAM_SECTIONS } from "@/lib/damStructure";
import { CRITERION_5_SUBITEMS, RUBRIC_SCORE_GUIDES } from "@/lib/rubric";
import {
  CAUCUS_GUIDE,
  CAUCUS_INTRO_RULES,
  MAGIC_QUESTIONS_BANK,
  MAGIC_QUESTIONS_ERRORS,
} from "@/lib/stageStructure";

export interface RagSeedChunk {
  sourceName: string;
  stage: number;
  category: string;
  title: string;
  content: string;
}

const SOURCE_NAME = "base_oficial_masc_nl";

const DAM_BEHAVIOR_NOTES: Record<string, string> = {
  "1.1":
    "Reacción esperada de los avatares: responder al saludo, agradecer, contestar de forma natural y breve sobre el tráfico/llegada (1.1.3) sin adelantar el conflicto, y dar nombres completos y trato preferido (tú/usted) en secuencia (1.1.4).",
  "1.2":
    "Reacción esperada: si el mediador se presenta con nombre, años de experiencia (1.2.1) y adscripción (1.2.2), precisar modalidad: Centro Público de MASC del PJNL (servicio gratuito) o Centro Privado (honorarios previamente informados y acordados). Los avatares saludan por su nombre con respeto.",
  "1.3":
    "Reacción esperada: si el mediador pregunta antes si han participado en una mediación, ambos contestan brevemente en secuencia. Ante propósito (1.3.1), etapas (1.3.2), efectos de cosa juzgada del convenio (1.3.3) y consecuencias del incumplimiento (1.3.4), asienten o plantean como máximo una duda breve realista.",
  "1.4":
    "Reacción esperada: al escuchar los 7 principios (voluntariedad, confidencialidad con excepción legal expresa del Art. 6 fr. IV LGMASC — delito en comisión o de consumación inminente o riesgo a la integridad de NNA —, imparcialidad, neutralidad, equidad, flexibilidad, legalidad y buena fe), baja gradualmente el estrés (-3 a -6) y muestran apertura.",
  "1.5":
    "Reacción esperada: confirman entender que el mediador facilita sin juzgar, aconsejar ni imponer, y que las partes proponen y deciden libremente.",
  "1.6":
    "Reacción esperada: al explicar respeto sin interrupciones, turnos equivalentes, toma de notas con destrucción al final (1.6.3), caucus equitativo y confidencial (1.6.4) y celulares en silencio/vibrador (1.6.5), asienten con naturalidad.",
  "1.7":
    "Reacción esperada: si hay espacio para dudas (1.7.1) y faltó un subtema clave de 1.3–1.6, plantear 1 duda natural al respecto; al verificar comprensión (1.7.2) confirman acuerdo y firma de confidencialidad; en 1.7.3 responden expresamente su participación voluntaria (por separado si pregunta a cada uno o en secuencia).",
};

const DAM_CHUNKS: RagSeedChunk[] = DAM_SECTIONS.map((sec) => {
  const lines = [
    `BLOQUE DAM ${sec.code} — ${sec.title}:`,
    sec.introExample
      ? `Frase introductoria modelo: "${sec.introExample}"`
      : null,
    ...sec.items.map(
      (item) => `- ${item.code} ${item.label}: "${item.example}"`
    ),
    DAM_BEHAVIOR_NOTES[sec.code] ?? null,
  ].filter(Boolean);

  return {
    sourceName: SOURCE_NAME,
    stage: 1,
    category: "dam",
    title: `DAM ${sec.code} ${sec.title}`,
    content: lines.join("\n"),
  };
});

const CAUCUS_CHUNKS: RagSeedChunk[] = [
  {
    sourceName: SOURCE_NAME,
    stage: 0,
    category: "caucus",
    title: "Anexo Caucus o Sesión Privada (C.1–C.7)",
    content: [
      "El caucus no es criterio independiente en la rúbrica 2026; se cuida transversalmente en criterios 6 (autorregulación), 16 (conducción por etapas), 17 (equidad y gestión del poder), 18 (neutralidad), 19 (imparcialidad) y 20 (principios rectores, incluida confidencialidad en caucus).",
      ...CAUCUS_GUIDE.map((sec) => {
        const scriptPart = sec.script ? ` Guion modelo: "${sec.script}"` : "";
        return `${sec.code} ${sec.title}: ${sec.points.join(" ")}${scriptPart}`;
      }),
    ].join("\n"),
  },
  {
    sourceName: SOURCE_NAME,
    stage: 0,
    category: "caucus",
    title: 'Banco de Preguntas "mágicas" (C.8), Reglas 1.1–1.3 y Errores (9)',
    content: [
      "Reglas introductorias (1.1–1.3): " +
        CAUCUS_INTRO_RULES.map((r) => `${r.code} ${r.title}: ${r.description}`).join(" | "),
      "Criterio 7 (6 tipos de preguntas estratégicas): abiertas, cerradas, aclaratorias, reflexivas, circulares e hipotéticas. Omitir reflexivas, circulares o hipotéticas ante posición rígida, polarización o estancamiento es desempeño deficiente.",
      "Errores que bajan desempeño (9): " + MAGIC_QUESTIONS_ERRORS.join(" | "),
      ...MAGIC_QUESTIONS_BANK.map(
        (cat) =>
          `${cat.sectionNumber}. ${cat.title} (${cat.purpose}): ${cat.questions
            .map((q) => `[${q.code} ${q.label}] "${q.question}"`)
            .join(" | ")}`
      ),
    ].join("\n"),
  },
];

const CRITERION_5_TEXT = CRITERION_5_SUBITEMS.map(
  (s) => `${s.code}) ${s.label}: ${s.description}`
).join(" ");

export const OFFICIAL_RAG_CHUNKS: RagSeedChunk[] = [
  ...DAM_CHUNKS,
  {
    sourceName: SOURCE_NAME,
    stage: 1,
    category: "dam",
    title:
      "Guía Oficial del DAM: Modalidad Público vs Privado y Excepción Art. 6 fr. IV LGMASC",
    content:
      "Puntos esenciales del Discurso de Apertura (1.1–1.7): 1) Bienvenida cordial, agradecimiento, rapport y confirmación de nombres/trato (1.1); 2) Presentación con experiencia y adscripción aclarando modalidad: Centro Público de MASC del PJNL (servicio gratuito) vs Centro de Mediación Privado (honorarios previamente informados y acordados) (1.2); 3) Pregunta previa sobre experiencia, propósito, etapas, cosa juzgada (Art. 98 LGMASC) y consecuencias del incumplimiento (1.3); 4) 7 principios rectores: voluntariedad, confidencialidad con excepción legal expresa (Art. 6 fr. IV LGMASC: delito en comisión o consumación inminente o riesgo a la integridad de NNA), imparcialidad, neutralidad, equidad, flexibilidad, legalidad y buena fe (1.4); 5) Roles del mediador y de las partes (1.5); 6) Reglas de convivencia, toma de notas con destrucción al cierre, caucus equitativo y celular en silencio/vibrador (1.6); 7) Dudas, verificación de comprensión y firma de confidencialidad, y voluntariedad expresa por separado con cada parte (1.7).",
  },
  {
    sourceName: SOURCE_NAME,
    stage: 2,
    category: "narracion",
    title:
      "Etapa 2 Narración (2.1–2.2): 3 preguntas de solicitud, invitación y manejo de interrupción",
    content:
      "2.1 Transición, acuerdo de turno e invitación a narrar: antes de iniciar la narración se aplican las 3 preguntas de solicitud de mediación: (1) '¿Quién solicitó la mediación?'; (2) '¿Quién quiere iniciar?' (si no se ponen de acuerdo, el mediador sugiere iniciar a quien solicitó); (3) '¿Estás de acuerdo con que él o ella inicie?' (esperar confirmación explícita de la contraparte). Recordar escucha sin interrupciones y tiempos equivalentes, e invitar con tono abierto: '[Nombre], ¿podría platicarme cómo inició esta situación y qué ha estado ocurriendo?'.\n2.2 Narración de la primera parte y escucha activa: atender hechos y emociones sin interrumpir ni hablar de sí mismo; tomar notas breves (hechos, generalizaciones por aterrizar, emociones, contexto, terceros e intereses). Prueba de interrupción controlada: si la otra parte interrumpe, cuidar la regla con respeto ('Permítame cuidar la regla de escucha sin interrupciones; enseguida usted tendrá exactamente el mismo tiempo y oportunidad') y asegurar turno equivalente.",
  },
  {
    sourceName: SOURCE_NAME,
    stage: 2,
    category: "narracion",
    title:
      "Etapa 2 Narración (2.3): 4 dimensiones de preguntas estratégicas (terceros obligatorio)",
    content:
      "2.3 Preguntas estratégicas a la primera parte (solo preguntar lo que no haya quedado claro, sin convertirlo en interrogatorio rígido):\n- 2.3.1 Aclaratoria de hechos: aterrizar generalizaciones ('siempre', 'nunca', 'mucho') en fechas, horarios, montos, frecuencia y pendientes concretos.\n- 2.3.2 Impacto y emoción: indagar cómo se ha sentido y cómo ha afectado su tranquilidad o vida diaria.\n- 2.3.3 Contexto: explorar relación previa antes del problema y situación personal, familiar, laboral o económica actual.\n- 2.3.4 Terceros involucrados o afectados (OBLIGATORIO): indagar personas no presentes afectadas o involucradas (hijos, familiares, vecinos, compañeros). Omitir terceros afectados es desempeño deficiente según el descriptor del Criterio 10.\nEvitar preguntas sugestivas, acusatorias o brincar prematuramente a soluciones.",
  },
  {
    sourceName: SOURCE_NAME,
    stage: 2,
    category: "narracion",
    title:
      "Etapa 2 Narración (2.4 y 2.7): Parafraseo neutral y validación emocional tentativa",
    content:
      "Corrección oficial exacta para 2.4 (Parte A) y 2.7 (Parte B) — NUNCA usar fórmulas impositivas de interpretación ni atribución directa de emoción:\n1) Hechos en lenguaje neutro: iniciar con 'Si entendí bien...' o 'Por lo que me comparte...' (resumir hechos esenciales en 2 o 3 frases sin ofensas, insultos ni acusaciones).\n2) Identificación y validación emocional tentativa: 'Parece que se ha sentido [frustrado/a, intranquilo/a o preocupado/a], y es comprensible sentirse así ante lo que está atravesando.'\n3) Preocupación o necesidad de fondo: 'Lo que más le preocupa en este momento es [necesidad o interés central, sin presentarlo como exigencia].'\n4) Verificación: '¿Entendí correctamente? ¿Hay algo que quiera agregar o corregir antes de continuar?' y esperar confirmación.\nNota: En esta etapa se recogen posibles intereses, pero su identificación y confirmación formal corresponde a la Etapa 3.",
  },
  {
    sourceName: SOURCE_NAME,
    stage: 2,
    category: "narracion",
    title:
      "Etapa 2 Narración (2.5–2.6 y 2.8–2.9): Transición no condicionada, preguntas a B y resumen integrador",
    content:
      "2.5 Transición cuidada NO condicionada hacia Parte B: NUNCA preguntar '¿qué opina de lo que dijo A?', porque convierte la narración en réplica o defensa. Invitar con trato equitativo: 'Gracias, [Nombre A]. Ahora escucharé a [Nombre B] con la misma atención. [Nombre B], ¿podría platicarme cómo ha vivido usted esta situación desde el inicio?'.\n2.6 Preguntas estratégicas concisas a Parte B: preguntar solo lo que falte precisar (hechos concretos, emoción/impacto, contexto previo/actual y terceros afectados) con el mismo respeto.\n2.8 Resumen integrador obligatorio de ambas narraciones: al confirmar la segunda parte, presentar un resumen breve, ordenado y neutral con hechos esenciales, preocupaciones y emociones de A y B, sin retomar descalificaciones, y verificar con AMBOS ('¿Es correcto este resumen para ambos o hay algo que les gustaría aclarar o complementar antes de pasar a definir los temas?').\n2.9 Transición a clarificación e intereses: solo tras confirmar ambos el resumen se avanza a Etapa 3.",
  },
  {
    sourceName: SOURCE_NAME,
    stage: 3,
    category: "clarificacion",
    title:
      "Etapa 3 Clarificación (3.1–3.9): Intereses A/B, comunes/diferentes, temas neutrales, agenda y rotafolio",
    content:
      "3.1 Transición desde el resumen: anunciar el paso a identificar lo importante para cada uno con tiempos equivalentes.\n3.2 Clarificación de posiciones: resumir brevemente en lenguaje neutral qué solicita cada parte como punto de partida.\n3.3 Intereses y necesidades de Parte A y 3.4 de Parte B: usar preguntas abiertas, aclaratorias, reflexivas, circulares o hipotéticas (evitar repetir '¿por qué?' porque suena a reproche), parafrasear/reencuadrar y esperar confirmación de cada parte; dar a B el mismo trato desde su propia perspectiva sin pedirle opinar sobre A.\n3.5 Intereses comunes y diferentes: distinguir equilibradamente lo que comparten, lo propio de A, lo propio de B y el punto de tensión sin atribuir intereses no expresados.\n3.6 Formulación de temas neutrales y comunes: nunca como exigencias o acusaciones (ej. 'la convivencia con sus hijos', no 'que deje de ver a los niños').\n3.7 Confirmación por separado con A y B de intereses y temas.\n3.8 Agenda y orden acordado: proponer orden por urgencia o de menor a mayor complejidad sin imponerlo; pedir permiso para pasar al rotafolio ('¿Me permiten pasar al rotafolio?'). Estructura real de acuerdos: PARTE A | ACUERDOS | PARTE B | ACUERDOS | ACUERDOS AMBOS.\n3.9 Transición a generación de opciones anunciando que aún no se evaluará ni descartará ninguna idea.",
  },
  {
    sourceName: SOURCE_NAME,
    stage: 4,
    category: "opciones",
    title:
      "Etapa 4 Generación de opciones (4.1–4.8): Pizarrón colaborativo y crear sin evaluar",
    content:
      "4.1 Transición desde la agenda y pizarrón: retomar el primer tema acordado. En el pizarrón van los temas a la izquierda y arriba los nombres Parte A y Parte B (Tema | Parte A | Parte B), registrando las opciones propuestas por cada parte frente al tema correspondiente, trabajando tema por tema (no pedir todas las opciones de una sola parte primero).\n4.2 Regla de la etapa: crear sin evaluar — separar creación de decisión; no calificar, descartar ni decidir todavía.\n4.3 Invitación a lluvia de ideas: buscar varias alternativas por tema, no solo una o dos.\n4.4 Participación equilibrada tema por tema: alternar turnos dentro de cada tema e intervenir si alguien domina, interrumpe o empieza a descartar ideas.\n4.5 Registro neutral sin soluciones propias: anotar en lenguaje neutral sin convertir en exigencia y sin que el mediador proponga soluciones propias.\n4.6 Ampliación de opciones con preguntas ('¿qué más?', soluciones temporales, combinaciones, recursos, mirada de terceros).\n4.7 Cierre de generación por tema: leer neutralmente las alternativas reunidas, confirmar si desean agregar algo y repetir con el siguiente tema.\n4.8 Transición a evaluación solo cuando ya hay varias opciones por tema.",
  },
  {
    sourceName: SOURCE_NAME,
    stage: 5,
    category: "evaluacion",
    title:
      "Etapa 5 Evaluación de opciones (5.1–5.8): Criterios objetivos, prueba de realidad y bloqueos",
    content:
      "5.1 Transición tema por tema desde generación: retomar las opciones registradas en el orden de la agenda.\n5.2 Criterios objetivos acordados: proponer o ayudar a acordar criterios aceptados por ambos (bienestar de hijos/terceros, tiempos, costos, distancias, capacidad real de cumplimiento, legalidad) sin imponerlos.\n5.3 Ventajas y desventajas alternando turnos: revisar opción por opción con A y B, redirigiendo si hay descalificaciones personales hacia la opción.\n5.4 Viabilidad y cumplimiento (prueba de realidad): factibilidad práctica, tiempos, costos, distancias, obstáculos, mecanismo sencillo de comprobación y plan de contingencia ante cambios o incumplimientos eventuales.\n5.5 Ajustes y combinaciones: explorar modificaciones o mezclas entre opciones propuestas por las partes.\n5.6 Elección libre de las partes sin imponer solución propia.\n5.7 Confirmación por tema: confirmar opción elegida con A y B; si un tema se bloquea, dejarlo anotado como pendiente sin presionar y continuar con el siguiente tema.\n5.8 Transición al cierre anunciando revisión punto por punto, claridad, efectos jurídicos y aceptación libre.",
  },
  {
    sourceName: SOURCE_NAME,
    stage: 6,
    category: "cierre",
    title:
      "Etapa 6 Cierre y acuerdo (6.1–6.5): 5W, Art. 98 (10 días hábiles), cláusulas morales y Art. 97 (30 días / 10-10)",
    content:
      "6.1 Transición desde evaluación de opciones: retomar las opciones elegidas por tema para revisarlas punto por punto.\n6.2 Revisión punto por punto 5W: verificar que cada compromiso sea claro, específico y realizable precisando qué se hará, quién lo hará, cuándo, dónde y cómo (montos, fechas, horarios, lugar, vigencia y contingencia). Acuerdos ambiguos bajan desempeño.\n6.3 Efecto jurídico, cumplimiento y cláusulas morales: explicar en lenguaje sencillo que las obligaciones concretas de dar, hacer o no hacer deben remitirse al Sistema de Convenios en un plazo de 10 días hábiles y adquieren efectos de cosa juzgada a partir de su registro e inscripción (Art. 98 LGMASC), permitiendo exigibilidad forzosa en vía de apremio. Distinguirlas expresamente de compromisos éticos o morales (ej. tratarse con respeto), que pueden constar pero NO son ejecutables coactivamente.\n6.4 Lectura en voz alta, comprensión y aceptación libre por separado: leer íntegro el convenio antes de firmar y preguntar a A y a B individualmente si comprenden efectos y aceptan libremente; jamás presionar.\n6.5 Protección de ley y derechos de terceros/NNA: verificar legalidad y derechos de terceros, especialmente NNA. Si el facilitador es privado e involucra NNA, terceros, víctimas de violencia o personas vulnerables, advertir obligatoriamente la presentación ante el Centro Público para revisión y validación (máximo 30 días hábiles; prevenciones 10 días hábiles al facilitador y 10 días a las partes, Art. 97 LGMASC).",
  },
  {
    sourceName: SOURCE_NAME,
    stage: 6,
    category: "cierre",
    title:
      "Etapa 6 Cierre y acuerdo (6.6–6.7): Acuerdo total, acuerdo parcial y cierre sin acuerdo",
    content:
      "6.6 Cierre con acuerdo total: habiendo verificado claridad 5W, lectura en voz alta, legalidad y aceptación libre, recabar firmas (o huella + firma a ruego si aplica), entregar copia certificada/original a cada parte, destruir notas personales por confidencialidad, realizar el registro correspondiente, agradecer y reconocer el esfuerzo.\n6.7 Cierre con acuerdo parcial o sin acuerdo:\n- Acuerdo parcial: formalizar en los mismos términos (5W, legalidad, aceptación libre) los puntos acordados y dejar a salvo los derechos sobre pendientes sin presionar.\n- Sin acuerdo: nunca cerrar de forma abrupta ni presionar. Agradecer respetuosamente la participación, reconocer avances en comunicación y coincidencias, dejar a salvo derechos y, si lo solicitan, emitir constancia neutral de conclusión haciendo constar únicamente que se intentó la mediación y no se arribó a acuerdo, sin culpabilizar ni emitir pronunciamiento sobre el fondo y cuidando la confidencialidad.",
  },
  ...CAUCUS_CHUNKS,
  {
    sourceName: SOURCE_NAME,
    stage: 0,
    category: "rubrica",
    title: "Rúbrica Oficial PJNL 2026: Anclas 0/1/4/5 y Fórmulas A, B, C y D",
    content:
      "Escala discreta oficial PJNL (no existen 2, 3 ni decimales): 0 = No lo realiza; 1 = Lo realiza de forma deficiente; 4 = Lo realiza adecuadamente; 5 = Lo realiza de manera excelente; N/A = No aplica (únicamente en criterios 13, 14 y/o 15 de forma secuencial monótona si no se alcanzó esa etapa). Fórmulas (máxima 100, aprobación >= 80): Tipo A (20/20 evaluados) = Total; Tipo B (13, 14 y 15 N/A) = Total × 100 / 85; Tipo C (14 y 15 N/A) = Total × 100 / 90; Tipo D (15 N/A) = Total × 100 / 95.",
  },
  {
    sourceName: SOURCE_NAME,
    stage: 0,
    category: "rubrica",
    title:
      "Rúbrica PJNL 2026: Criterios clave (1 = 1.1+1.2, 2 = 1.3–1.7, 5 incisos a–e, 15 y 20)",
    content: [
      "Criterio 1 (Recepción de las partes) = Bloques DAM 1.1 y 1.2 (saludo cordial, agradecimiento, rapport/rompehielo, confirmación de nombres y trato preferido, y presentación del mediador con experiencia y adscripción público gratuito vs privado con honorarios).",
      "Criterio 2 (Explicación del procedimiento / DAM) = Bloques 1.3–1.7 (propósito, etapas, efectos Art. 98 e incumplimiento, 7 principios incl. excepción Art. 6 fr. IV, roles, reglas de convivencia, notas, caucus, celular/logística, dudas, comprensión y voluntariedad por separado; penalizar lenguaje jurídico acartonado o de juzgados).",
      `Criterio 5 (Lenguaje corporal / no verbal — autoevaluación editable, base 4 en simulación sin cámara), incisos oficiales a–e: ${CRITERION_5_TEXT}`,
      "Criterio 15 (Cierre — N/A solo si no se llegó): acuerdo total (6.6), parcial o cierre respetuoso sin acuerdo (6.7), revisión 5W, obligaciones concretas ejecutables vs cláusulas morales (6.3), Art. 98 (10 días hábiles), Art. 97 (30 días hábiles / prevenciones 10-10 si facilitador privado en NNA/terceros/vulnerables), lectura en voz alta, aceptación libre, copias/destrucción de notas y constancia neutral sin culpabilizar.",
      "Criterio 20 (Demás principios rectores MASC): voluntariedad hasta la firma, confidencialidad (incl. cero fuga de caucus y destrucción de notas), flexibilidad, honestidad y buena fe, economía procesal, legalidad e interés superior de la niñez.",
    ].join("\n"),
  },
  {
    sourceName: SOURCE_NAME,
    stage: 0,
    category: "rubrica",
    title: "Rúbrica PJNL 2026: Descriptores oficiales 5 / 4 / 1 / 0 (Criterios 1–20)",
    content: Object.entries(RUBRIC_SCORE_GUIDES)
      .map(
        ([id, g]) =>
          `Criterio ${id}: [5] ${g.excelente} | [4] ${g.adecuado} | [1] ${g.deficiente} | [0] ${g.noRealiza}`
      )
      .join("\n"),
  },
  {
    sourceName: SOURCE_NAME,
    stage: 0,
    category: "rubrica",
    title: "Rúbrica PJNL 2026: Criterios 3–4, 6–14 y 16–19",
    content:
      "3. Escucha activa (contenido y emoción sin interrumpir ni hablar de sí mismo). 4. Comunicación verbal (clara, sencilla, asertiva, sin tecnicismos). 6. Autorregulación (ecuanimidad ante tensión o presión). 7. Preguntas estratégicas (abiertas, cerradas, aclaratorias, reflexivas, circulares, hipotéticas; evita sugestivas/acusatorias/solución propia). 8. Parafraseo neutral (contenido+emoción tentativa, sin juicios, verifica). 9. Identificación y validación de emociones (sin juzgar ni minimizar). 10. Conducción de narración (sin interrupciones, transición no condicionada, contexto previo/actual y terceros obligatorios). 11. Resumen integrador neutral verificado con ambos. 12. Clarificación, intereses, temas neutrales y agenda ordenada en rotafolio. 13. Generación de opciones sin evaluar ni descartar y sin soluciones propias. 14. Evaluación con criterios objetivos, ventajas/desventajas y prueba de realidad. 16. Conducción ordenada a través de las etapas. 17. Equidad y gestión del poder (incl. caucus equitativo). 18. Neutralidad. 19. Imparcialidad.",
  },
];
