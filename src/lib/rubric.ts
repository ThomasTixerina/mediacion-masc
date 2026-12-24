import type {
  InitialStage,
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

export interface Criterion5Subitem {
  code: "a" | "b" | "c" | "d" | "e";
  label: string;
  description: string;
}

export const CRITERION_5_SUBITEMS: readonly Criterion5Subitem[] = [
  {
    code: "a",
    label: "Postura abierta hacia ambos",
    description:
      "Mantiene una postura corporal abierta, receptiva y orientada equilibradamente hacia ambas partes, sin dar la espalda ni inclinarse preferencialmente.",
  },
  {
    code: "b",
    label: "Contacto visual equitativo",
    description:
      "Distribuye el contacto visual con respeto y equilibrio entre ambas personas a lo largo de toda la sesión.",
  },
  {
    code: "c",
    label: "Asiente y muestra atención",
    description:
      "Emite señales sobrias de escucha activa (asentimiento moderado, mirada atenta) sin interrumpir ni validar posturas contra la otra parte.",
  },
  {
    code: "d",
    label: "Expresión serena sin desaprobación, sorpresa o burla",
    description:
      "Conserva una expresión facial serena y neutral, evitando gestos de desaprobación, sorpresa, impaciencia o burla.",
  },
  {
    code: "e",
    label: "Sin distractores",
    description:
      "Evita distractores durante la conducción (uso del celular, gestos repetitivos o pérdida de foco en quien habla).",
  },
] as const;

export interface RubricScoreGuide {
  excelente: string;
  adecuado: string;
  deficiente: string;
  noRealiza: string;
}

export const RUBRIC_SCORE_GUIDES: Record<number, RubricScoreGuide> = {
  1: {
    excelente:
      "Cumple todos los indicadores (recepción amable, agradecimiento, presentación, nombres/trato y rapport) con calidez, lenguaje natural y contacto visual alternado desde el inicio.",
    adecuado:
      "Cumple los indicadores esenciales de recepción, presentación y nombres, aunque con tono algo rígido o rapport breve.",
    deficiente:
      "Saluda de forma fría, omite agradecer, no pregunta cómo prefieren que se les llame, no se presenta o entra directo al conflicto sin generar rapport.",
    noRealiza:
      "Omite la recepción y arranca directamente con preguntas del conflicto.",
  },
  2: {
    excelente:
      "Cubre propósito, etapas, principios MASC, efectos jurídicos/incumplimiento, roles, reglas, notas, caucus, logística, dudas, verificación de comprensión y voluntariedad expresa por separado con lenguaje claro y cotidiano (evitando tono jurídico acartonado o de juzgados).",
    adecuado:
      "Cubre los elementos principales, aunque con ligera rigidez/tecnicismos o dejando implícito algún subpunto menor (por ejemplo, logística o notas) sin afectar la claridad general.",
    deficiente:
      "Omite elementos críticos (efectos jurídicos/incumplimiento, confidencialidad, reglas o verificación expresa de voluntariedad), usa lenguaje muy técnico/cuadrado o no resuelve dudas antes de iniciar.",
    noRealiza:
      "No explica el procedimiento ni los principios antes de pedir la narración.",
  },
  3: {
    excelente:
      "Escucha plenamente contenido y emociones sin interrumpir ni hablar de sí mismo; confirma '¿algo más?' ante pausas y demuestra comprensión genuina.",
    adecuado:
      "Atiende los relatos y retoma puntos principales con señales adecuadas, aunque con algún corte menor en pausas.",
    deficiente:
      "Interrumpe con frecuencia, pierde detalles clave o habla de sí mismo/experiencias propias.",
    noRealiza: "No muestra escucha activa ni atiende los relatos de las partes.",
  },
  4: {
    excelente:
      "Lenguaje claro, sencillo, asertivo y sin tecnicismos; tono y volumen de voz serenos y adaptados al momento.",
    adecuado:
      "Se expresa con claridad y respeto, usando esporádicamente algún término técnico explicable.",
    deficiente:
      "Emplea tecnicismos acartonados, lenguaje de litigio o tono brusco/inadecuado.",
    noRealiza: "Comunicación confusa, agresiva o incomprensible.",
  },
  5: {
    excelente:
      "Cumple consistentemente los incisos a–e: postura abierta, contacto visual equitativo, atención, expresión serena (incluso ante ideas exageradas) y sin distractores.",
    adecuado:
      "Cumple la mayoría de los incisos a–e con leves descuidos momentáneos (autoevaluación editable).",
    deficiente:
      "Muestra gestos de desaprobación/sorpresa/burla, postura cerrada, poco contacto visual o distractores frecuentes.",
    noRealiza: "No aplica cuidado no verbal ni atención corporal.",
  },
  6: {
    excelente:
      "Conserva calma, flexibilidad y ecuanimidad impecables ante interrupciones, ataques, arrepentimientos o presiones intensas.",
    adecuado:
      "Mantiene compostura en la mayoría de los momentos tensos, con vacilación leve y pasajera.",
    deficiente:
      "Se pone a la defensiva, muestra impaciencia, frustración o pierde el control emocional ante tensiones.",
    noRealiza: "Pierde la autorregulación o responde con confrontación.",
  },
  7: {
    excelente:
      "Respeta orden lógico (abiertas → aclaratorias → emoción/contexto → cerradas al final), ancla en 'migajas', desmonta frases totales ('siempre/nunca'), usa reflexivas/circulares/hipotéticas ante bloqueo o posición rígida y evita tono de interrogatorio.",
    adecuado:
      "Formula preguntas pertinentes y mayormente abiertas/aclaratorias, aunque con alguna cerrada prematura o menor profundidad en contexto/terceros.",
    deficiente:
      "Abusa de preguntas cerradas o interrogatorio jurídico, pregunta de forma sugestiva/acusatoria, deja pasar generalizaciones, omite reflexivas/circulares/hipotéticas ante bloqueo o pregunta en desorden.",
    noRealiza:
      "No formula preguntas de exploración o da por hechos los relatos sin indagar.",
  },
  8: {
    excelente:
      "Traduce con precisión a lenguaje neutral ('mesa limpia' con 'Si entendí bien'), une sentimiento tentativo + hecho, no quita ni agrega de su cosecha y siempre verifica ('¿Es correcto?').",
    adecuado:
      "Parafrasea en términos neutrales rescatando la idea principal, aunque omite algún matiz emocional o verifica de forma implícita.",
    deficiente:
      "Repite textualmente insultos/acusaciones, agrega interpretaciones o soluciones propias, usa 'Por lo que yo veo'/'Tú te sientes', se extiende demasiado o nunca verifica.",
    noRealiza: "Omite el parafraseo y pasa directo de un relato a otro.",
  },
  9: {
    excelente:
      "Indaga cómo se sienten y les afecta; calibra emoción verbal y no verbal, distingue sentimiento detrás del enojo, la nombra fielmente de forma tentativa y la valida manteniendo neutralidad.",
    adecuado:
      "Identifica y valida las emociones principales de ambas partes, aunque con menor profundidad en emociones subyacentes.",
    deficiente:
      "Minimiza emociones ('no es para tanto'), las ignora centrándose solo en cifras/fechas, juzga la reacción o inventa emociones no expresadas.",
    noRealiza: "Ignora por completo el plano emocional durante la sesión.",
  },
  10: {
    excelente:
      "Conduce por bloques ordenados (Bloque A → Bloque B), no interrumpe en pausas (pregunta '¿algo más?'), pide permiso para cambiar de turno, usa transición no condicionada hacia B y logra película completa (hechos, relación, situación actual y terceros afectados) con tiempos equitativos.",
    adecuado:
      "Conduce ambos relatos de forma ordenada y equitativa, aunque con transición algo mecánica o menor exploración de contexto/terceros.",
    deficiente:
      "Interrumpe a quien narra, permite interrupciones cruzadas continuas, condiciona a Parte B ('¿qué opinas de lo que dijo A?'), omite terceros afectados o da tiempos desproporcionados.",
    noRealiza:
      "Pierde el control de la etapa y deja que la narración sea discusión libre sin estructura.",
  },
  11: {
    excelente:
      "Integra síntesis breve, ordenada y neutral de hechos, preocupaciones y emociones de A y B, destaca coincidencias iniciales, verifica con ambos y abre espacio para aclarar o complementar antes de Etapa 3.",
    adecuado:
      "Resume ambos relatos de forma neutral y ordenada, aunque con ligera extensión o verificación rápida hacia una sola parte.",
    deficiente:
      "Omite a una parte, incluye juicios no neutrales, confunde resumen con propuestas de acuerdo o no da oportunidad de aclarar/complementar.",
    noRealiza: "Pasa a identificación de temas/agenda sin hacer resumen.",
  },
  12: {
    excelente:
      "Baja del 'iceberg' revelando intereses/necesidades de A y B; aplica reencuadre neutral; abre rotafolio en el momento exacto; explica cada tema y pide autorización antes de anotarlo; redacta sin culpas (incl. relación/comunicación); ordena de lo simple a lo complejo y valida la agenda completa con ambos.",
    adecuado:
      "Identifica intereses y construye agenda neutral validada, aunque profundiza poco en necesidades emocionales, olvida explicar algún tema antes de anotarlo o prioriza mecánicamente.",
    deficiente:
      "Se queda en posiciones sin indagar el 'para qué'; anota temas cargados o culpabilizantes; escribe la agenda sin pedir permiso ni explicar alcance; o inicia por el punto más explosivo creando un embudo.",
    noRealiza:
      "Salta directo de la narración a exigir propuestas/dinero sin intereses ni agenda.",
  },
  13: {
    excelente:
      "Separa creación de evaluación; explica reglas de lluvia de ideas (sin juzgar ni descartar, y sin que sea compromiso aún); trabaja tema por tema en rotafolio anotando fielmente propuestas de A y B; estimula múltiples opciones con preguntas hipotéticas/creativas y contiene críticas prematuras.",
    adecuado:
      "Invita a generar opciones mediante lluvia de ideas por tema y pide no evaluarlas aún, aunque se conforma con 1–2 opciones o estimula poco la creatividad.",
    deficiente:
      "Permite evaluar/descartar ideas al instante; propone soluciones propias en vez de devolver la responsabilidad; no usa el rotafolio o salta directo a negociar cifras finales.",
    noRealiza:
      "Omite la generación de opciones y pasa directo al cierre o imposición.",
  },
  14: {
    excelente:
      "Evalúa tema por tema con criterios objetivos aceptados por ambos; analiza ventajas, desventajas y combinación de opciones; ejecuta prueba de realidad rigurosa (ingresos, tiempos, obstáculos); promueve Plan B; usa caucus equitativo y confidencial si hay bloqueo y puntualiza qué, quién, cómo, cuándo y dónde.",
    adecuado:
      "Compara ventajas y desventajas con algún criterio objetivo eligiendo opciones viables, aunque con prueba de realidad superficial, sin Plan B o con detalles operativos imprecisos.",
    deficiente:
      "Permite aceptar una opción inviable sin prueba de realidad; impone su criterio de justicia; permite ataques personales; rompe equidad/confidencialidad en caucus o negocia sin criterios objetivos.",
    noRealiza:
      "Salta de lluvia de ideas directo a redactar el convenio sin evaluar viabilidad ni criterios.",
  },
  15: {
    excelente:
      "Verifica precisión operativa (qué, quién, cuánto, cómo, cuándo, dónde); distingue obligaciones ejecutables de compromisos morales; cuida legalidad (NNA/terceros); explica cosa juzgada desde registro/inscripción (Art. 98, envío en 10 días hábiles), validación 30 días/prevenciones 10-10 si aplica (Art. 97) e incumplimiento; lee en voz alta; confirma aceptación libre; gestiona copias/destrucción de notas; o cierra parcialmente / sin acuerdo agradeciendo, salvando derechos y sin juzgar.",
    adecuado:
      "Verifica claridad, comprensión, efectos jurídicos y consentimiento libre (o agradece respetuosamente si no hay acuerdo), omitiendo algún detalle menor de registro/validación, lectura previa o fecha.",
    deficiente:
      "Deja cláusulas vagas ('luego se arreglan'); no explica efectos jurídicos/incumplimiento; presiona para firmar; confunde compromisos morales con ejecutables; valida acuerdos ilegales o que afectan NNA/terceros; o reprocha si no hubo acuerdo.",
    noRealiza:
      "Termina abruptamente sin verificar acuerdos, efectos ni agradecer participación.",
  },
  16: {
    excelente:
      "Conduce eficaz y ordenadamente todas las etapas (introducción, narración, clarificación/agenda, opciones, evaluación y cierre) controlando tiempos y frenando saltos prematuros.",
    adecuado:
      "Sigue la secuencia general de etapas con transiciones comprensibles, aunque con leves desajustes de ritmo.",
    deficiente:
      "Brinca etapas, regresa desordenadamente o deja que las partes apresuren soluciones/cierre sin agotar el paso previo.",
    noRealiza: "No sigue ninguna estructura de etapas durante la sesión.",
  },
  17: {
    excelente:
      "Garantiza participación, tiempos y oportunidades equivalentes; contiene interrupciones, compensa desequilibrios de poder y ofrece caucus equitativo si aplica.",
    adecuado:
      "Mantiene equilibrio razonable entre las partes, aunque una hable ligeramente más o intervenga tarde ante una interrupción.",
    deficiente:
      "Permite dominio constante de una parte, ignora interrupciones o desigualdad de poder, o da más tiempo/atención a una parte en caucus.",
    noRealiza: "No gestiona la equidad ni el poder en ningún momento.",
  },
  18: {
    excelente:
      "Neutralidad absoluta durante toda la sesión: cero juicios, consejos, diagnósticos ni propuestas o soluciones propias.",
    adecuado:
      "Mantiene neutralidad general con un ligero matiz sugerente que corrige oportunamente.",
    deficiente:
      "Opina sobre el fondo, aconseja legalmente, diagnostica o propone sus propias soluciones/cifras.",
    noRealiza: "Impone soluciones o actúa como juez/abogado de una postura.",
  },
  19: {
    excelente:
      "Trato idéntico, respetuoso y libre de sesgos, favoritismos o alianzas en palabras, tiempos y gestión de caucus o cierre sin acuerdo.",
    adecuado:
      "Mantiene trato equilibrado y respetuoso con ambas partes sin favoritismo evidente.",
    deficiente:
      "Muestra preferencia verbal o de trato hacia una parte, o señala culpables en un cierre sin acuerdo.",
    noRealiza: "Toma partido abiertamente a favor de una de las partes.",
  },
  20: {
    excelente:
      "Cumple íntegramente los demás principios rectores MASC: voluntariedad hasta la firma, confidencialidad estricta (incl. cero fuga de caucus y destrucción de notas), flexibilidad, buena fe/honestidad, economía procesal, legalidad e interés superior de NNA.",
    adecuado:
      "Respeta los principios rectores generales con alguna omisión formal menor sin vulnerar derechos.",
    deficiente:
      "Presiona la voluntariedad, revela información privada de caucus sin autorización, permite cláusulas que vulneran ley/NNA/terceros o incumple deberes de confidencialidad.",
    noRealiza:
      "Contraviene gravemente los principios rectores de los MASC.",
  },
};

export const OFFICIAL_RUBRIC_CRITERIA: readonly RubricCriterionDefinition[] = [
  {
    id: 1,
    nombre: "Recepción de las partes",
    categoria: "Etapa Introductoria",
    descripcion:
      "Recibe a las partes con amabilidad, agradece su asistencia, se presenta, confirma sus nombres y cómo prefieren que se les llame, y establece rapport desde el inicio. (Cubre bloques 1.1 y 1.2).",
    allowsNA: false,
    isSelfAssessed: false,
  },
  {
    id: 2,
    nombre: "Explicación del procedimiento",
    categoria: "Etapa Introductoria",
    descripcion:
      "Explica de forma sencilla y clara: el propósito, las etapas de la mediación, los principios rectores de los MASC (Art. 6 LGMASC, incl. excepción fr. IV de confidencialidad), los efectos jurídicos del probable convenio (Art. 98) y las consecuencias de su incumplimiento. Aclara cuál es su propio papel y el de las partes. Establece las reglas de convivencia (incl. notas, caucus, celular/logística) y resuelve las dudas. Verifica que las partes comprendieron y que participan de manera voluntaria. (Cubre bloques 1.3 a 1.7).",
    allowsNA: false,
    isSelfAssessed: false,
  },
  {
    id: 3,
    nombre: "Escucha activa",
    categoria: "Habilidades transversales",
    descripcion:
      "Atiende con interés y atención plena tanto al contenido como a las emociones de lo que expresan las partes, procura comprender el mensaje desde el punto de vista de quien habla y le demuestra, con señales verbales y no verbales, que lo está escuchando; evita interrumpir o hablar de sí misma.",
    allowsNA: false,
    isSelfAssessed: false,
  },
  {
    id: 4,
    nombre: "Comunicación verbal",
    categoria: "Habilidades transversales",
    descripcion:
      "Se expresa de forma clara, sencilla y asertiva, sin tecnicismos, y ajusta su tono y volumen de voz a la situación.",
    allowsNA: false,
    isSelfAssessed: false,
  },
  {
    id: 5,
    nombre: "Lenguaje corporal / no verbal",
    categoria: "Habilidades transversales",
    descripcion:
      "Su comunicación no verbal es congruente con lo que dice y favorece que las partes se expresen. Se observa que: a) mantiene una postura orientada hacia ambas partes, sin cruzar los brazos ni darle la espalda a ninguna; b) mantiene contacto visual con quien está hablando; c) asiente o hace gestos que muestran atención mientras hablan; d) conserva una expresión facial serena, sin gestos de desaprobación, sorpresa o burla, y e) evita distractores, como ver el reloj o el celular o jugar con objetos. (Autoevaluación editable).",
    allowsNA: false,
    isSelfAssessed: true,
  },
  {
    id: 6,
    nombre: "Autorregulación",
    categoria: "Habilidades transversales",
    descripcion:
      "Se adapta con flexibilidad a las actitudes y reacciones de las partes y se autorregula emocionalmente, de modo que actúa con tranquilidad y ecuanimidad ante emociones intensas o momentos de tensión.",
    allowsNA: false,
    isSelfAssessed: false,
  },
  {
    id: 7,
    nombre: "Preguntas",
    categoria: "Técnicas",
    descripcion:
      "Formula preguntas lógicas, organizadas y pertinentes a lo largo de todo el proceso (abiertas, cerradas, aclaratorias, reflexivas, circulares o hipotéticas); evita preguntas sugestivas, acusatorias o que reflejen juicios o soluciones propias.",
    allowsNA: false,
    isSelfAssessed: false,
  },
  {
    id: 8,
    nombre: "Parafraseo",
    categoria: "Técnicas",
    descripcion:
      "Expresa de forma breve y con sus propias palabras lo esencial del mensaje de quien habla para verificar que lo comprendió y que la persona se sienta escuchada. Se observa que: a) lo formula en términos neutrales, sin repetir insultos, ataques ni descalificaciones; b) retoma el contenido y, en su caso, la emoción del mensaje; c) no agrega interpretaciones, juicios ni información que la parte no expresó; d) lo utiliza en momentos oportunos, y e) verifica con la parte, de forma verbal o atendiendo a su reacción, que lo dicho sea correcto.",
    allowsNA: false,
    isSelfAssessed: false,
  },
  {
    id: 9,
    nombre: "Identificación y validación de emociones",
    categoria: "Técnicas",
    descripcion:
      "Indaga los aspectos emocionales y los reconoce: pregunta a las partes cómo se sienten o cómo les ha afectado la situación, identifica las emociones que expresan de forma verbal o no verbal y las reconoce como comprensibles, sin juzgarlas ni minimizarlas.",
    allowsNA: false,
    isSelfAssessed: false,
  },
  {
    id: 10,
    nombre: "Conducción de la narración e historia general del conflicto",
    categoria: "Narración",
    descripcion:
      "Conduce la narración: permite que cada una cuente su historia desde su punto de vista sin interrupciones; propicia que quien narra después exponga su propia versión y no una contestación o defensa de lo que dijo quien habló primero; indaga sobre el contexto de las partes (si existe una relación previa entre ellas y, en su caso, cómo era; su situación personal, familiar, laboral o económica actual), sobre los terceros involucrados o afectados por el conflicto que no están presentes en la mediación y hasta obtener una visión amplia de él.",
    allowsNA: false,
    isSelfAssessed: false,
  },
  {
    id: 11,
    nombre: "Resumen",
    categoria: "Narración",
    descripcion:
      "Al concluir ambas narraciones, resume de manera breve, ordenada y en términos neutrales lo expresado por cada parte, incluyendo sus preocupaciones y emociones; verifica con ellas que sea correcto y les da la oportunidad de aclarar o complementar lo dicho.",
    allowsNA: false,
    isSelfAssessed: false,
  },
  {
    id: 12,
    nombre: "Identificación de intereses, temas y agenda",
    categoria: "Clarificación",
    descripcion:
      "Identifica los intereses y necesidades detrás de las posiciones y, a partir de ellos, formula los temas que se trabajarán, en términos neutrales y comunes; confirma con las partes los intereses y temas identificados, y acuerda con ellas el orden en que se abordarán.",
    allowsNA: false,
    isSelfAssessed: false,
  },
  {
    id: 13,
    nombre: "Generación de opciones",
    categoria: "Generación",
    descripcion:
      "Fomenta que las partes generen opciones respecto a los temas de interés para ellas: las invita a proponer el mayor número posible de alternativas para cada tema, por ejemplo mediante una lluvia de ideas, y les pide que no las evalúen ni las descarten en ese momento, para separar la creación de opciones de la decisión.",
    allowsNA: true,
    isSelfAssessed: false,
  },
  {
    id: 14,
    nombre: "Evaluación de opciones",
    categoria: "Evaluación",
    descripcion:
      "Ayuda a las partes a evaluar las opciones generadas con criterios objetivos que ambas acepten, analizando sus ventajas y desventajas para elegir las más viables.",
    allowsNA: true,
    isSelfAssessed: false,
  },
  {
    id: 15,
    nombre: "Cierre",
    categoria: "Cierre",
    descripcion:
      "Si se alcanza un acuerdo, verifica que sea claro, específico y realizable (qué, quién, cómo, cuándo, dónde; obligaciones concretas vs cláusulas morales), y que las partes comprendan su contenido y efecto jurídico (Art. 98 LGMASC, envío en 10 días hábiles; Art. 97 validación 30 días hábiles si facilitador privado en NNA/terceros/vulnerables), y lo acepten libremente. Si no se alcanza, agradece a las partes su participación sin presionar ni culpabilizar.",
    allowsNA: true,
    isSelfAssessed: false,
  },
  {
    id: 16,
    nombre: "Conducción de la sesión a través de las etapas",
    categoria: "Proceso",
    descripcion:
      "Conduce la sesión eficazmente por las etapas de la mediación (introducción, narración, clarificación, identificación de intereses, temas y agenda, generación y evaluación de opciones y cierre), aunque no las anuncie.",
    allowsNA: false,
    isSelfAssessed: false,
  },
  {
    id: 17,
    nombre: "Equidad y gestión del poder",
    categoria: "Ejes rectores",
    descripcion:
      "Propicia la igualdad y el equilibrio entre las partes: les da tiempo y oportunidades de participación equivalentes e interviene cuando detecta desequilibrios de poder.",
    allowsNA: false,
    isSelfAssessed: false,
  },
  {
    id: 18,
    nombre: "Neutralidad",
    categoria: "Ejes rectores",
    descripcion:
      "Conserva una actitud neutral durante toda la sesión: evita emitir juicios, aconsejar o diagnosticar, y no impone sus propias conclusiones o soluciones.",
    allowsNA: false,
    isSelfAssessed: false,
  },
  {
    id: 19,
    nombre: "Imparcialidad",
    categoria: "Ejes rectores",
    descripcion:
      "Se mantiene libre de favoritismos y preferencias personales hacia cualquiera de las partes: les da el mismo trato respetuoso y cordial y no concede ventajas indebidas a ninguna, ni con palabras, ni con gestos, ni con alianzas.",
    allowsNA: false,
    isSelfAssessed: false,
  },
  {
    id: 20,
    nombre: "Conducción a los principios rectores de los MASC",
    categoria: "Ejes rectores",
    descripcion:
      "Conduce el proceso conforme a los demás principios rectores de los MASC (no evaluados en los criterios de evaluación anteriores de la presente rúbrica): voluntariedad hasta la firma, confidencialidad (incl. no fuga de caucus y destrucción de notas), flexibilidad, buena fe/honestidad, economía procesal, legalidad e interés superior de la niñez.",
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

export type FormulaType =
  | "Tipo A"
  | "Tipo B"
  | "Tipo C"
  | "Tipo D"
  | "Proporcional";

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

  const sanitized = OFFICIAL_RUBRIC_CRITERIA.map((def) => {
    const existing = byId.get(def.id);
    if (!existing) {
      return {
        id: def.id,
        score: (def.isSelfAssessed ? 4 : 0) as RubricScoreValue,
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

  // Enforce sequential N/A monotonicity on criteria 13-15 so formulas always map to Tipo A, B, C, or D
  const c13 = sanitized.find((c) => c.id === 13);
  const c14 = sanitized.find((c) => c.id === 14);
  const c15 = sanitized.find((c) => c.id === 15);

  if (c13?.score === "N/A") {
    if (c14) c14.score = "N/A";
    if (c15) c15.score = "N/A";
  } else if (c14?.score === "N/A") {
    if (c15) c15.score = "N/A";
  }

  return sanitized;
}

export function getSkippedCriteriaForInitialStage(
  initialStage: InitialStage
): number[] {
  switch (initialStage) {
    case 1:
      return [];
    case 2:
      return [1, 2];
    case 3:
      return [1, 2, 10, 11];
    case 4:
      return [1, 2, 10, 11, 12];
    case 5:
      return [1, 2, 10, 11, 12, 13];
    case 6:
      return [1, 2, 10, 11, 12, 13, 14];
  }
}
