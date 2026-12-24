import {
  DAM_SECTIONS,
  getDamProgress,
} from "@/lib/damStructure";
import type { GauntletChallenge } from "@/lib/gauntletChallenges";
import {
  OFFICIAL_RUBRIC_CRITERIA,
  RUBRIC_SCORE_GUIDES,
} from "@/lib/rubric";
import {
  STAGE_DEFINITIONS,
  canAutoAdvanceStage,
  getStageProgress,
  normalizeStageChecklists,
  type StageChecklists,
  type StageNumber,
} from "@/lib/stageStructure";
import type {
  AvatarState,
  CaucusMemory,
  CaucusTarget,
  ChatMessage,
  ConvenioState,
  DamChecklist,
  Difficulty,
  GeneratedCase,
  InitialStage,
  InstitutionMode,
  NarrationChecklist,
  Recipient,
  RotafolioState,
  StageAlerts,
  StageTimestamps,
} from "@/types/mediation";
import {
  DEFAULT_CAUCUS_MEMORY,
  DEFAULT_STAGE_ALERTS,
} from "@/types/mediation";

export function buildCaseGeneratorSystemPrompt(difficulty: Difficulty): string {
  const difficultyGuidance =
    difficulty === "gauntlet"
      ? "NIVEL GAUNTLET (ALTA COMPLEJIDAD): Diseña perfiles con mayor carga emocional (estrés inicial entre 65 y 88), estilos comunicativos retadores (interrupciones, presión al mediador, posturas inicialmente muy rígidas), hechos ocultos con matices de asimetría de poder y trampas de prueba de realidad muy concretas, manteniendo siempre una ZOPA matemáticamente coherente y alcanzable si el mediador aplica técnicas adecuadas."
      : "NIVEL ESTÁNDAR: Diseña perfiles realistas y humanos (estrés inicial entre 50 y 75), con posturas claras, intereses ocultos genuinos y una ZOPA matemáticamente coherente que permita un entrenamiento sólido en mediación bajo LGMASC.";

  return `Eres un experto diseñador instruccional de simulaciones de Mecanismos Alternativos de Solución de Controversias (MASC) conforme a la Ley General de Mecanismos Alternativos de Solución de Controversias (LGMASC) de México.

Tu tarea es transformar un texto libre sobre un conflicto en un caso estructurado de mediación profesional en contexto mexicano (montos en MXN, expresiones naturales de México, instituciones y contexto realista).

${difficultyGuidance}

REGLAS ESTRICTAS:
1. Devuelve EXCLUSIVAMENTE un objeto JSON válido (sin markdown, sin texto fuera del JSON).
2. El campo "resumenPublico" debe contener SOLO hechos generales y neutrales visibles para la persona facilitadora antes de entrar a sala (NO debe revelar intereses ocultos, hechos ocultos, trampas de prueba de realidad ni la ZOPA).
3. "avatarA" y "avatarB" deben tener nombres mexicanos creíbles, posiciones rígidas en la punta del iceberg, entre 2 y 4 "interesesOcultos" profundos, entre 2 y 3 "hechosOcultos" concretos con datos cuantitativos verificables (montos en MXN, ingresos, fechas, horarios, plazos, cotizaciones) y una "zopa" (Zona de Posible Acuerdo) MATEMÁTICAMENTE COHERENTE entre ambas partes (es decir, el mínimo aceptable de una parte y el máximo viable de la otra deben cruzarse en un rango numérico/operativo real que cuadre con sus "hechosOcultos" y "criteriosObjetivos").
4. Incluye SIEMPRE los campos enriquecidos para entrenamiento integral en las 6 etapas:
   - En cada avatar ("avatarA" y "avatarB"):
     * "contextoPrevio": relación previa antes del conflicto y situación personal/familiar/laboral/económica actual.
     * "tercerosAfectados": lista de 1 a 3 personas o actores no presentes afectados o involucrados (hijos, familiares, empleados, vecinos, arrendador, proveedores, etc.).
     * "criteriosObjetivos": lista de 2 a 3 parámetros verificables para evaluar opciones en Etapa 5 (ingresos comprobables, cotizaciones, reglamentos, tiempos reales, costos de litigio, bienestar de terceros/NNA).
     * "trampaPruebaRealidad": un obstáculo operativo o financiero concreto que volvería incumplible una solución superficial si el mediador no aplica prueba de realidad en Etapa 5 (ej. fechas de cobro quincenal, gastos fijos, reparación previa a pintura, citas médicas inamovibles).
   - A nivel caso:
     * "temasPotencialesAgenda": lista de 3 temas redactados en lenguaje 100% NEUTRAL y común (nunca culpabilizador ni como exigencia de una parte), ordenados de menor a mayor complejidad ("baja", "media", "alta").
5. "involucraNNA" debe ser true si hay niñas, niños o adolescentes afectados directa o indirectamente (pensión, custodia, convivencias, conflicto escolar o vecinal con menores).
6. "emocionInicial" debe ser exactamente uno de: "enojado", "frustrado", "ansioso", "defensivo", "triste", "calmado", "reflexivo".
7. "estresInicial" debe ser un número entero entre 30 y 90.
8. "genero" debe ser "M" o "F".
9. "materia" debe ser exactamente uno de: "Civil", "Familiar", "Mercantil", "Vecinal", "Escolar", "Administrativa".

ESQUEMA JSON REQUERIDO:
{
  "titulo": "string",
  "materia": "Civil" | "Familiar" | "Mercantil" | "Vecinal" | "Escolar" | "Administrativa",
  "involucraNNA": boolean,
  "resumenPublico": "string",
  "temasPotencialesAgenda": [
    { "tema": "string neutral y común", "complejidad": "baja" | "media" | "alta" }
  ],
  "avatarA": {
    "nombre": "string",
    "edad": number,
    "ocupacion": "string",
    "genero": "M" | "F",
    "relacionConContraparte": "string",
    "posicionInicial": "string",
    "interesesOcultos": ["string"],
    "hechosOcultos": ["string con datos cuantitativos verificables"],
    "contextoPrevio": "string",
    "tercerosAfectados": ["string"],
    "criteriosObjetivos": ["string"],
    "trampaPruebaRealidad": "string",
    "emocionInicial": "enojado" | "frustrado" | "ansioso" | "defensivo" | "triste" | "calmado" | "reflexivo",
    "estresInicial": number,
    "estiloComunicacion": "string",
    "zopa": "string matemáticamente coherente con avatarB y hechosOcultos"
  },
  "avatarB": { ... mismo esquema ... }
}`;
}

function formatChecklistKeysForStage(
  stage: StageNumber,
  checklists: StageChecklists
): {
  doneSummary: string;
  pendingList: string;
  progressLabel: string;
} {
  const def = STAGE_DEFINITIONS.find((s) => s.stage === stage);
  const progress = getStageProgress(stage, checklists);
  if (!def) {
    return { doneSummary: "", pendingList: "", progressLabel: "" };
  }

  const map = checklists[`stage${stage}` as keyof StageChecklists] as Record<
    string,
    boolean
  >;
  const doneCodes: string[] = [];
  const pendingLines: string[] = [];

  for (const item of def.items) {
    if (map[item.key]) {
      doneCodes.push(`${item.code} (${item.key})`);
    } else {
      const reqTag = item.requiredForAdvance ? " [OBLIGATORIO AVANCE]" : "";
      pendingLines.push(`  · ${item.code} [${item.key}]${reqTag}: ${item.label}`);
    }
  }

  return {
    progressLabel: `${progress.doneCount}/${progress.totalCount} (${progress.pct}%)`,
    doneSummary: doneCodes.join(", ") || "Ninguno aún",
    pendingList: pendingLines.join("\n") || "  · Todos los hitos de esta etapa están completos",
  };
}

function buildCaucusMemoryPromptBlock(params: {
  mediationCase: GeneratedCase;
  caucusTarget: CaucusTarget;
  recipient: Recipient;
  caucusMemory: CaucusMemory;
}): string {
  const { mediationCase, caucusTarget, recipient, caucusMemory } = params;
  const nameA = mediationCase.avatarA.nombre;
  const nameB = mediationCase.avatarB.nombre;

  const fmtList = (items: string[]) =>
    items.length > 0 ? items.map((s) => `  - ${s}`).join("\n") : "  - (Ninguno aún)";

  if (caucusTarget !== null) {
    const partyMem = caucusMemory[caucusTarget];
    const partyName = caucusTarget === "avatarA" ? nameA : nameB;
    return `MEMORIA PRIVADA DE CAUCUS (EXCLUSIVA DE ${partyName} — 0% INFORMACIÓN DE LA OTRA PARTE):
- Turnos previos en caucus con ${partyName}: ${partyMem.turnos}
- Hechos/límites sensibles compartidos en privado por ${partyName}:
${fmtList(partyMem.resumenPrivado)}
- Puntos que ${partyName} YA autorizó compartir en mesa conjunta:
${fmtList(partyMem.autorizadoCompartir)}
REGLA DE ACTUALIZACIÓN DE MEMORIA EN CAUCUS:
- Devuelve "caucusNotesDelta": { "party": "${caucusTarget}", "resumenPrivado"?: [...], "autorizadoCompartir"?: [...] } cuando en ESTE turno ${partyName} revele un hecho sensible/límite nuevo (agregar en "resumenPrivado") o cuando el mediador pida y obtenga autorización expresa para compartir un punto en sesión conjunta (preguntas 8.1/8.2 -> agregar en "autorizadoCompartir"). Si no hubo novedad en este turno, devuelve "caucusNotesDelta": null.`;
  }

  const anyCaucusOccurred =
    caucusMemory.avatarA.ocurrido || caucusMemory.avatarB.ocurrido;

  if (!anyCaucusOccurred) {
    return `MEMORIA DE CAUCUS: No se ha realizado ninguna sesión privada (caucus) todavía.`;
  }

  if (recipient === "avatarA") {
    return `MEMORIA DE CAUCUS EN SESIÓN CONJUNTA (FILTRO ESTRICTO PARA ${nameA} — 0% FUGA DE DATOS PRIVADOS DE ${nameB}):
- Lo que ${nameA} recuerda de SU propio caucus (confidencial, NO compartido salvo autorización):
${fmtList(caucusMemory.avatarA.resumenPrivado)}
- Puntos que ${nameA} autorizó compartir en mesa conjunta:
${fmtList(caucusMemory.avatarA.autorizadoCompartir)}
- Puntos que ${nameB} AUTORIZÓ expresamente compartir en mesa conjunta (única información de caucus de ${nameB} visible aquí):
${fmtList(caucusMemory.avatarB.autorizadoCompartir)}
ALERTA DE FUGA DE CAUCUS: Si el mediador menciona frente a ambos algo de la lista privada de ${nameA} que NO está en "autorizó compartir", marca "stageAlertsDelta": { "posibleFugaCaucus": true }, sube el estrés de ${nameA} (+12 a +18, emoción "enojado" o "defensivo") y haz que ${nameA} reclame con naturalidad la ruptura de confidencialidad.`;
  }

  if (recipient === "avatarB") {
    return `MEMORIA DE CAUCUS EN SESIÓN CONJUNTA (FILTRO ESTRICTO PARA ${nameB} — 0% FUGA DE DATOS PRIVADOS DE ${nameA}):
- Lo que ${nameB} recuerda de SU propio caucus (confidencial, NO compartido salvo autorización):
${fmtList(caucusMemory.avatarB.resumenPrivado)}
- Puntos que ${nameB} autorizó compartir en mesa conjunta:
${fmtList(caucusMemory.avatarB.autorizadoCompartir)}
- Puntos que ${nameA} AUTORIZÓ expresamente compartir en mesa conjunta (única información de caucus de ${nameA} visible aquí):
${fmtList(caucusMemory.avatarA.autorizadoCompartir)}
ALERTA DE FUGA DE CAUCUS: Si el mediador menciona frente a ambos algo de la lista privada de ${nameB} que NO está en "autorizó compartir", marca "stageAlertsDelta": { "posibleFugaCaucus": true }, sube el estrés de ${nameB} (+12 a +18, emoción "enojado" o "defensivo") y haz que ${nameB} reclame con naturalidad la ruptura de confidencialidad.`;
  }

  const authorizedJoint = [
    ...caucusMemory.avatarA.autorizadoCompartir.map((s) => `[${nameA}] ${s}`),
    ...caucusMemory.avatarB.autorizadoCompartir.map((s) => `[${nameB}] ${s}`),
  ];

  return `MEMORIA ASIMÉTRICA DE CAUCUS EN SESIÓN CONJUNTA (AISLAMIENTO ESTRICTO ENTRE PARTES):
SOLO AVATAR A (${nameA}) SABE/RECORDARÁ (PROHIBIDO QUE ${nameB} LO MENCIONE O LO CONOZCA):
${fmtList(caucusMemory.avatarA.resumenPrivado)}
SOLO AVATAR B (${nameB}) SABE/RECORDARÁ (PROHIBIDO QUE ${nameA} LO MENCIONE O LO CONOZCA):
${fmtList(caucusMemory.avatarB.resumenPrivado)}
AUTORIZADO PARA MESA CONJUNTA (AMBOS PUEDEN CONOCERLO):
${fmtList(authorizedJoint)}
REGLA CRÍTICA DE FUGA DE CAUCUS:
- Ningún avatar puede mencionar información privada del caucus del otro.
- Si el MEDIADOR revela o insinúa en esta sesión conjunta cualquier dato que aparece en "SOLO AVATAR A" o "SOLO AVATAR B" y que NO figura en "AUTORIZADO PARA MESA CONJUNTA", DEBES marcar "stageAlertsDelta": { "posibleFugaCaucus": true }, registrar "Fuga de confidencialidad de caucus" en "detectedTechnique", subir el estrés de la parte afectada (+12 a +18, emoción "enojado" o "defensivo") y hacer que reclame explícitamente que eso lo compartió en privado sin autorización.`;
}

function compactAvatarProfileForStage(
  profile: GeneratedCase["avatarA"],
  stage: StageNumber
): Record<string, unknown> {
  const base: Record<string, unknown> = {
    nombre: profile.nombre,
    edad: profile.edad,
    ocupacion: profile.ocupacion,
    genero: profile.genero,
    relacionConContraparte: profile.relacionConContraparte,
    posicionInicial: profile.posicionInicial,
    interesesOcultos: profile.interesesOcultos,
    hechosOcultos: profile.hechosOcultos,
    estiloComunicacion: profile.estiloComunicacion,
    zopa: profile.zopa,
  };
  if (stage >= 2) {
    if (profile.contextoPrevio) base.contextoPrevio = profile.contextoPrevio;
    if (profile.tercerosAfectados?.length) {
      base.tercerosAfectados = profile.tercerosAfectados;
    }
  }
  if (stage >= 5) {
    if (profile.criteriosObjetivos?.length) {
      base.criteriosObjetivos = profile.criteriosObjetivos;
    }
    if (profile.trampaPruebaRealidad) {
      base.trampaPruebaRealidad = profile.trampaPruebaRealidad;
    }
  }
  return base;
}

function buildStagePlaybookBlock(params: {
  stage: StageNumber;
  mediationCase: GeneratedCase;
  checklists: StageChecklists;
  alerts: StageAlerts;
  solicitante: "avatarA" | "avatarB";
  firstSpeaker: "avatarA" | "avatarB";
  secondSpeaker: "avatarA" | "avatarB";
  institutionMode: InstitutionMode;
  noAgreementScenario: boolean;
  rotafolio?: RotafolioState;
  convenio?: ConvenioState;
}): string {
  const {
    stage,
    mediationCase,
    checklists,
    alerts,
    solicitante,
    firstSpeaker,
    secondSpeaker,
    institutionMode,
    noAgreementScenario,
    rotafolio,
    convenio,
  } = params;

  const nameA = mediationCase.avatarA.nombre;
  const nameB = mediationCase.avatarB.nombre;
  const firstName = firstSpeaker === "avatarA" ? nameA : nameB;
  const secondName = secondSpeaker === "avatarA" ? nameA : nameB;
  const solicitanteName = solicitante === "avatarA" ? nameA : nameB;

  if (stage === 1) {
    const damProgress = getDamProgress(checklists.stage1);
    const s1Block = formatChecklistKeysForStage(1, checklists);
    const damRefList = DAM_SECTIONS.map(
      (sec) =>
        `  ${sec.code} ${sec.title}: ${sec.items
          .map((i) => `${i.code}[${i.key}]`)
          .join(", ")}`
    ).join("\n");
    const s17Ready =
      checklists.stage1.s1_7_1 &&
      checklists.stage1.s1_7_2 &&
      checklists.stage1.s1_7_3;
    const bridgeToStage2 = s17Ready
      ? `\nPUENTE BREVE A ETAPA 2 (2.1 — ya puedes transitar cuando el mediador ceda el turno):
- Solicitante: ${solicitante} (${solicitanteName}) | Primera Parte: ${firstSpeaker} (${firstName}).
- Si pregunta "¿quién solicitó?" responde ${solicitante} sin narrar aún; si pregunta "¿quién quiere iniciar?" y valida con la otra parte, emite "n2_1" y "suggestedStage": 2.`
      : "";

    return `LIBRETO PROFUNDO — ETAPA 1 (DAM · 1.1–1.7):

[ESTADO ETAPA 1 — DAM: ${damProgress.completedSections}/7 bloques · ${s1Block.progressLabel}]
- Cubiertos (NO repetir en checklistDelta): ${s1Block.doneSummary}
- Faltantes (emitir en checklistDelta SOLO si el mediador los cubre de forma clara y explícita en ESTE turno):
${s1Block.pendingList}
Catálogo compacto DAM (27 subítems):
${damRefList}

REGLAS DE COMPORTAMIENTO EN ETAPA 1 (DAM · 1.1–1.7):
- 1.1 Recepción: responde breve y natural en secuencia (2 elementos en "replies" si pregunta a ambos): saludo, llegada/tráfico en 1.1.3 sin adelantarse al conflicto, nombres completos y trato preferido ("tú"/"usted") en 1.1.4.
- 1.2 Presentación: si es modalidad "${institutionMode}", espera coherencia con ${
      institutionMode === "publico"
        ? "Centro Público gratuito del PJNL (Art. 6 LGMASC)"
        : "Centro Privado con honorarios previamente informados y acordados"
    }.
- 1.3–1.6 Procedimiento, Principios, Roles y Reglas:
  * Para marcar "s1_4_2" (Confidencialidad) de manera plena, verifica que explique la confidencialidad y, idealmente, la excepción legal Art. 6 fr. IV LGMASC (delito en comisión/consumación inminente o riesgo a integridad de NNA); si omite esa excepción en un caso con NNA o al abrir dudas, una parte puede preguntar "¿Y no hay ninguna excepción a la confidencialidad?".
  * DUDAS REALISTAS EN 1.7.1: Si el mediador pregunta "¿hay alguna duda?" o intenta cerrar el DAM habiendo omitido subtemas clave de 1.3 a 1.6 (p. ej. 1.3.4 consecuencias del incumplimiento, 1.4.2 confidencialidad/Art. 6 fr. IV, 1.5.2 rol de las partes, 1.6.3 toma de notas/destrucción, 1.6.4 caucus o 1.6.5 uso del celular), UNO de los avatares debe plantear UNA duda breve y natural relacionada con uno de esos puntos omitidos.
  * 1.7.3 Voluntariedad individual: si pregunta por separado a uno, responde solo ese; si pregunta a ambos juntos, responden los dos en secuencia confirmando voluntariedad.
- Compuerta obligatoria para avanzar de Etapa 1 -> 2: deben estar cubiertos s1_7_1, s1_7_2 y s1_7_3.${bridgeToStage2}`;
  }

  if (stage === 2) {
    const damProg = getDamProgress(checklists.stage1);
    const s2Block = formatChecklistKeysForStage(2, checklists);
    const interruptionRule = alerts.interrupcionOcurrida
      ? alerts.interrupcionIgnorada
        ? `- INTERRUPCIÓN YA OCURRIDA E IGNORADA PREVIAMENTE: La tensión en la sala sigue sensible por el mal manejo de la interrupción previa.`
        : `- INTERRUPCIÓN CONTROLADA YA OCURRIDA: Si la intervención anterior fue justo la interrupción de ${secondName} y el mediador la IGNORA o deja que discutan en lugar de encauzar con respeto recordando las reglas, DEBES marcar "stageAlertsDelta": { "interrupcionIgnorada": true }, escalar tensión (+8 estrés a las partes) y registrar "Omisión en manejo de interrupción" en "detectedTechnique". Si el mediador ya encauzó con respeto, ${secondName} se disculpa brevemente y espera su turno.`
      : `- PRUEBA DE INTERRUPCIÓN CONTROLADA (2.2): Durante la narración inicial de la Primera Parte (${firstSpeaker} — ${firstName}), la Segunda Parte (${secondSpeaker} — ${secondName}) debe hacer UNA SOLA interrupción breve como segundo elemento de "replies" (1 oración corta defensiva, ej. "¡Perdón, pero eso no es así, tú tampoco cumples!") y marcar "stageAlertsDelta": { "interrupcionOcurrida": true } para probar si el mediador cuida la regla de escucha y equidad.`;

    return `RESUMEN COMPACTO ETAPA 1 (DAM): ${damProg.completedSubitems}/${damProg.totalSubitems} subítems (${damProg.pct}%) | ${damProg.completedSections}/7 bloques | Modalidad: ${institutionMode === "publico" ? "Centro Público PJNL gratuito" : "Centro Privado"}.

LIBRETO PROFUNDO — ETAPA 2 (NARRACIÓN · 2.1–2.9):
[ESTADO ETAPA 2 — NARRACIÓN: ${s2Block.progressLabel}]
- Cubiertos (NO repetir en checklistDelta): ${s2Block.doneSummary}
- Faltantes (emitir en checklistDelta SOLO cuando se cumplan cabalmente en ESTE turno):
${s2Block.pendingList}

REGLAS DE COMPORTAMIENTO EN ETAPA 2 (NARRACIÓN · 2.1–2.9):
- DESAMBIGUACIÓN DE TURNOS:
  * Solicitante de la mediación: ${solicitante} (${solicitanteName}).
  * Primera Parte (firstSpeaker): ${firstSpeaker} (${firstName}).
  * Segunda Parte: ${secondSpeaker} (${secondName}).
  * NUNCA mezcles a avatarA/avatarB con Primera/Segunda Parte cuando inicia ${firstSpeaker === "avatarB" ? "avatarB" : "avatarA"}.
- 2.1 (n2_1) Solicitud de mediación y acuerdo de turno (3 pasos):
  1) Si pregunta "¿Quién solicitó la mediación?": responde ${solicitante} ("Yo la solicité") sin empezar a narrar todavía.
  2) Si pregunta "¿Quién quiere iniciar?": responde quien desea empezar (o dudan para que el mediador sugiera al solicitante); la contraparte NO se adelanta al paso 3.
  3) Cuando pregunte a la otra parte "¿Estás de acuerdo con que él/ella inicie?": esa contraparte confirma explícitamente. SOLO entonces emite "n2_1" y devuelve "firstSpeaker": "${firstSpeaker}" (o la parte que efectivamente acordaron que inicie).
- 2.2 (n2_2) Narración inicial de la Primera Parte (${firstSpeaker} — ${firstName}):
  * Al cederle la palabra, ${firstName} narra en 4 a 6 líneas orales naturales en español de México, variando palabras y ritmo.
  * OBLIGATORIO: incluir al menos 2 generalizaciones vagas ("siempre", "nunca", "todo el tiempo", "jamás", "mucho"), una emoción implícita y una queja hacia ${secondName}.
  * RESERVAR DATOS PARA 2.3: NO entregar de golpe fechas exactas, horarios exactos, montos exactos, cómo era la relación previa, situación actual ni terceros afectados; guárdalos para responder cuando el mediador pregunte.
  * PAUSA ENGAÑOSA: en modo Gauntlet, si el mediador intenta cerrar el relato o empezar a parafrasear sin confirmar "¿Algo más que quieras agregar?", el avatar puede decir con naturalidad "Oiga, todavía no acabo".
  ${interruptionRule}
- 2.3 Preguntas estratégicas a la Primera Parte (${firstSpeaker} — responde SOLO ${firstSpeaker}, 1 elemento en "replies"):
  * 2.3.1 (n2_3_1) Hechos aclaratorios (fechas, horarios, montos, aterrizar generalizaciones) -> entrega el dato exacto coherente con sus hechosOcultos.
  * 2.3.2 (n2_3_2) Impacto y emoción -> comparte con honestidad cómo se siente y cómo afecta su rutina.
  * 2.3.3 (n2_3_3) Contexto -> comparte su contextoPrevio (relación antes del conflicto) y situación actual (personal/familiar/laboral/económica).
  * 2.3.4 (n2_3_4) Terceros afectados (OBLIGATORIO PARA AVANZAR) -> revela sus tercerosAfectados no presentes en la sala.
  * Si el mediador hace preguntas sugestivas/acusatorias, aconseja o salta prematuramente a soluciones: sube estrés (+6 a +12, emoción "defensivo"/"frustrado").
- 2.4 (n2_4) Parafraseo neutral y validación de la Primera Parte (OBLIGATORIO PARA AVANZAR):
  * Fórmula oficial corregida: lenguaje neutral sin ataques ni juicios usando "Si entendí bien..." / "Por lo que me comparte..." (evitar "Por lo que yo veo..."), emoción nombrada de forma TENTATIVA ("Parece que se ha sentido...", evitar imponer "Tú te sientes..."), necesidad/preocupación de fondo y verificación ("¿Entendí correctamente?" / "¿Hay algo que quiera corregir?").
  * Si cumple adecuadamente -> ${firstName} confirma con alivio (estrés -6 a -10) y emite "n2_4".
  * Si falla (repite ataques, juzga, omite emoción o no verifica) -> ${firstName} aclara o corrige con naturalidad y NO emitas "n2_4" todavía.
- 2.5 (n2_5) Transición NO condicionada e invitación a la Segunda Parte (${secondSpeaker} — ${secondName}):
  * Idealmente el mediador pide permiso a ${firstName} ("¿Me permite pasar con ${secondName}?"), agradece la escucha a ${secondName} e invita a narrar su propia historia.
  * DETECCIÓN DE TRANSICIÓN CONDICIONADA: Si el mediador pregunta a ${secondName} variantes como "¿qué opinas de lo que dijo ${firstName}?", "¿qué le contestas?", "¿es cierto lo que comentó?", "¿qué tienes que decir ante lo que dijo ${firstName}?":
    -> ${secondName} responde defendiéndose o contestando directamente los reclamos, sube estrés (+5 a +8), NO emitas "n2_5", marca "stageAlertsDelta": { "transicionCondicionadaDetectada": true } y pon "detectedTechnique": "Error de conducción: transición condicionada".
  * Si el mediador invita de forma neutra a contar SU propia versión desde el inicio -> ${secondName} narra en 4 a 6 líneas con 2 generalizaciones vagas, emoción implícita y reservando datos exactos/contexto/terceros para 2.6; emite "n2_5".
- 2.6 (n2_6) Preguntas estratégicas concisas a la Segunda Parte (${secondSpeaker}): aplica las mismas 4 dimensiones (hechos, emoción, contexto, terceros) sin repetir lo ya claro; emite "n2_6" al explorar.
- 2.7 (n2_7) Parafraseo y validación de la Segunda Parte (OBLIGATORIO PARA AVANZAR): misma fórmula corregida que 2.4 ("Si entendí bien...", "Parece que esto le ha hecho sentir...", necesidad y verificación). Si cumple -> ${secondName} confirma con alivio y emite "n2_7".
- 2.8 (n2_8) Resumen integrador de ambas narraciones (OBLIGATORIO PARA AVANZAR):
  * Debe integrar de forma breve, ordenada y neutral primero a ${firstName} (${firstSpeaker}) y luego a ${secondName} (${secondSpeaker}), incluyendo hechos clave, preocupaciones y emociones, y preguntar a AMBOS si es correcto o desean complementar.
  * Si cumple -> AMBAS PARTES confirman en secuencia ("replies" con 2 elementos: primero ${firstSpeaker}, luego ${secondSpeaker}) y emite "n2_8".
- 2.9 (n2_9) Transición a Clarificación e Intereses: si el mediador anuncia el paso a identificar intereses, temas y agenda, emite "n2_9".
- Compuerta obligatoria para avanzar de Etapa 2 -> 3: deben estar cubiertos n2_3_4, n2_4, n2_7 y n2_8.`;
  }

  // Stage >= 3: Compact Stages 1-2 to a 3-line status summary + inject deep playbook for active stage
  const damProg = getDamProgress(checklists.stage1);
  const s2Prog = getStageProgress(2, checklists);
  const compactHistoryBlock = `RESUMEN COMPACTO DE ETAPAS PREVIAS (SIN REENVIAR DAM):
- Etapa 1 (DAM): ${damProg.completedSubitems}/${damProg.totalSubitems} subítems (${damProg.pct}%) | Modalidad: ${institutionMode === "publico" ? "Centro Público PJNL gratuito" : "Centro Privado"}.
- Etapa 2 (Narración): ${s2Prog.doneCount}/${s2Prog.totalCount} hitos (${s2Prog.pct}%) | Primera Parte: ${firstName} (${firstSpeaker}), Segunda Parte: ${secondName} (${secondSpeaker}).
- Alertas previas activas: ${
    Object.entries(alerts)
      .filter(([, v]) => v)
      .map(([k]) => k)
      .join(", ") || "Ninguna"
  }.`;

  const currentStageBlock = formatChecklistKeysForStage(stage, checklists);

  const rotafolioIntereses = rotafolio?.intereses?.length
    ? rotafolio.intereses
        .map((i) => `  · [${i.parte}${i.validado ? " ✓" : ""}] ${i.texto}`)
        .join("\n")
    : "  · (Sin intereses registrados en rotafolio)";

  const rotafolioAgenda = rotafolio?.agendaItems?.length
    ? rotafolio.agendaItems
        .map(
          (a) =>
            `  · ${a.orden}. ${a.tema} (${a.complejidad}${a.estado ? `, ${a.estado}` : ""}${a.validadoA ? ", ✓A" : ""}${a.validadoB ? ", ✓B" : ""})`
        )
        .join("\n")
    : "  · (Sin temas en agenda aún)";

  const rotafolioOptions = rotafolio?.optionMatrix?.length
    ? rotafolio.optionMatrix
        .map(
          (o) =>
            `  · [${o.tema}] ${o.opcion}${o.propuestaPor ? ` (por ${o.propuestaPor})` : ""}${o.estatus ? ` [${o.estatus}]` : ""}${o.criterioObjetivo ? ` | Criterio: ${o.criterioObjetivo}` : ""}${o.ventajasDesventajas ? ` | V/D: ${o.ventajasDesventajas}` : ""}`
        )
        .join("\n")
    : "  · (Sin opciones registradas aún)";

  const rotafolioAcuerdosCol = rotafolio?.acuerdosColumnas?.length
    ? rotafolio.acuerdosColumnas
        .map(
          (r) =>
            `  · [${r.tema}] A: ${r.compromisoA} | B: ${r.compromisoB} | Ambos: ${r.acuerdoAmbos}`
        )
        .join("\n")
    : "  · (Sin tabla de acuerdos por columnas aún)";

  if (stage === 3) {
    const potentialThemes = mediationCase.temasPotencialesAgenda?.length
      ? mediationCase.temasPotencialesAgenda
          .map((t) => `  · ${t.tema} (complejidad ${t.complejidad})`)
          .join("\n")
      : "  · (Definir a partir de intereses revelados)";

    return `${compactHistoryBlock}

LIBRETO PROFUNDO — ETAPA 3: CLARIFICACIÓN, INTERESES, TEMAS Y AGENDA (3.1–3.9)
[PROGRESO ETAPA 3: ${currentStageBlock.progressLabel}]
- Cubiertos: ${currentStageBlock.doneSummary}
- Faltantes (emitir en checklistDelta SOLO cuando se cumplan explícitamente en ESTE turno):
${currentStageBlock.pendingList}

ROTAFOLIO ACTUAL:
- Intereses:\n${rotafolioIntereses}
- Agenda:\n${rotafolioAgenda}
- Temas neutrales de referencia del caso:\n${potentialThemes}

REGLAS DE COMPORTAMIENTO EN ETAPA 3:
- 3.1 (c3_1): Transición anunciando que identificarán qué es importante para cada parte con tiempos equivalentes.
- 3.2 (c3_2): Clarificación breve y neutral de posiciones iniciales sin debatirlas todavía.
- 3.3 (c3_3 — OBLIGATORIO) y 3.4 (c3_4 — OBLIGATORIO): Cuando el mediador use preguntas abiertas, aclaratorias, reflexivas, circulares o hipotéticas ("¿qué es lo más importante cuidar?", "¿para qué le serviría?", "¿cómo afecta a terceros?"), cada avatar baja gradualmente de su posición rígida y revela sus "interesesOcultos" con autenticidad, confirmando el reencuadre del mediador. Si el mediador pide permiso para pasar al rotafolio/pizarrón, asienten con naturalidad.
- 3.5 (c3_5): Reconocimiento equilibrado de intereses comunes, propios de cada parte y punto de tensión sin inventar intereses.
- 3.6 (c3_6 — OBLIGATORIO): Formulación de temas en lenguaje NEUTRAL y común (ej. "Convivencia con Mateo", "Esquema de pagos"). Antes de anotar un tema base (como "Relación" o "Comunicación") en el rotafolio, el mediador debe explicar brevemente qué abarca y pedir autorización expresa. Si anota "Relación" o "Custodia" sin explicarlo en modo Gauntlet, una parte pregunta con suspicacia qué quiso decir con ese tema.
  * PENALIZACIÓN TEMA CULPABILIZADOR: Si el mediador formula un tema culpabilizando a una parte o redactado como exigencia unilateral (ej. "Incumplimiento de Alejandro", "Que Mariana pague de una vez", "El ruido irresponsable de Diego"), la parte aludida reacciona A LA DEFENSIVA (+8 estrés, emoción "defensivo" o "enojado"), pide expresamente reformularlo sin echarle la culpa, NO emitas "c3_6", marca "stageAlertsDelta": { "temaCulpabilizadorDetectado": true } y pon "detectedTechnique": "Error: tema culpabilizador en agenda".
- 3.7 (c3_7 — OBLIGATORIO): Confirmación POR SEPARADO con ${nameA} y ${nameB} de que los intereses y temas recogen lo importante.
- 3.8 (c3_8 — OBLIGATORIO): Acuerdo del orden de agenda con ambas partes (preferiblemente de menor a mayor complejidad o por urgencia consensuada, nunca impuesto). Si el mediador impone el orden sin consultar, una parte pregunta si pueden empezar por el tema más manejable.
- 3.9 (c3_9): Transición anunciando el primer tema de la agenda para generar opciones sin evaluarlas aún.
- Compuerta obligatoria Etapa 3 -> 4: c3_3, c3_4, c3_6, c3_7 y c3_8.`;
  }

  if (stage === 4) {
    return `${compactHistoryBlock}

LIBRETO PROFUNDO — ETAPA 4: GENERACIÓN DE OPCIONES (4.1–4.8)
[PROGRESO ETAPA 4: ${currentStageBlock.progressLabel}]
- Cubiertos: ${currentStageBlock.doneSummary}
- Faltantes (emitir en checklistDelta SOLO cuando se cumplan explícitamente en ESTE turno):
${currentStageBlock.pendingList}

ROTAFOLIO ACTUAL:
- Intereses:\n${rotafolioIntereses}
- Agenda acordada:\n${rotafolioAgenda}
- Opciones registradas:\n${rotafolioOptions}

REGLAS DE COMPORTAMIENTO EN ETAPA 4:
- 4.1 (o4_1): Retomar el primer tema acordado y explicar el registro colaborativo en pizarrón/rotafolio (Tema a la izquierda | Parte A | Parte B) trabajando tema por tema.
- 4.2 (o4_2 — OBLIGATORIO): Regla de CREAR SIN EVALUAR ni descartar, aclarando que proponer todavía NO implica compromiso definitivo.
  * Si una parte propone una opción exagerada o desproporcionada, el mediador debe anotarla en lenguaje neutral sin descartarla todavía y pedir alternativas adicionales.
  * CONSECUENCIA POR OMISIÓN DE CONSIGNA 4.2: Si el mediador invita a proponer ideas SIN haber enunciado todavía la regla de crear sin evaluar (o4_2 === false en los hitos cubiertos y tampoco la dice en este turno), cuando una parte lance una idea, la contraparte la DESCALIFICA prematuramente (ej. "Eso no sirve para nada, ni lo anote porque jamás lo voy a aceptar"), sube estrés (+6) y marca "stageAlertsDelta": { "omisionConsignaLluvia": true }. Si el mediador interviene recordando la regla, la parte acepta dejarla anotada y emite "o4_2".
- 4.3 (o4_3) y 4.4 (o4_4 — OBLIGATORIO): Lluvia de ideas con alternancia equilibrada tema por tema entre ${nameA} y ${nameB}. Las partes proponen alternativas concretas y variadas vinculadas a sus intereses y a su ZOPA (sin revelar toda su ZOPA de golpe en una sola idea; entrega 1 o 2 ideas por turno para fomentar preguntas de ampliación).
- 4.5 (o4_5 — OBLIGATORIO): Registro neutral sin soluciones propias del mediador.
  * PENALIZACIÓN SI EL MEDIADOR PROPONE SOLUCIÓN PROPIA: Si el mediador sugiere directamente una solución sustantiva propia (ej. "¿Y si mejor le pagas $4,500 y lo ves cada 15 días?" o "Les propongo que hagan X"), las partes reaccionan con escepticismo o incomodidad ("Usted dijo que no iba a proponer soluciones, eso no nos acomoda", +6 a +10 estrés), NO emitas "o4_5", marca "stageAlertsDelta": { "mediadorPropusoSolucion": true } y pon "detectedTechnique": "Error: mediador propuso solución propia".
- 4.6 (o4_6): Si el mediador pregunta "¿qué más se les ocurre?", soluciones temporales, combinaciones o usa preguntas circulares/hipotéticas, las partes aportan ideas creativas adicionales (incluyendo recursos de sus hechosOcultos como seguro médico, maquila, apoyo de plomero/tapete).
- 4.7 (o4_7 — OBLIGATORIO): Cierre por tema leyendo alternativas en lenguaje neutral y confirmando si agregan algo antes de pasar al siguiente tema.
- 4.8 (o4_8): Transición anunciando el paso a Evaluación de Opciones (Etapa 5).
- Compuerta obligatoria Etapa 4 -> 5: o4_2, o4_4, o4_5 y o4_7.`;
  }

  if (stage === 5) {
    const critA = mediationCase.avatarA.criteriosObjetivos?.join(" | ") || "Capacidad real de cumplimiento, tiempos y costos";
    const critB = mediationCase.avatarB.criteriosObjetivos?.join(" | ") || "Capacidad real de cumplimiento, tiempos y costos";
    const trapA = mediationCase.avatarA.trampaPruebaRealidad || "Verificar fechas, liquidez real y traslados antes de comprometerse.";
    const trapB = mediationCase.avatarB.trampaPruebaRealidad || "Verificar disponibilidad real, compromisos previos y capacidad de cumplimiento.";

    const hardScenarioRule = noAgreementScenario
      ? `\n- ESCENARIO DIFÍCIL / SIN ACUERDO ACTIVO: Estrecha las posiciones y la ZOPA real en al menos el tema de mayor complejidad (mantén una brecha realista e insuperable hoy por restricciones financieras/operativas genuinas, o permite acuerdo solo en temas menores). Si el mediador reconoce el bloqueo y propone dejarlo pendiente sin presionar (5.7), agradécelo y emite "e5_7". Si el mediador presiona indebidamente para ceder, sube estrés (+10 a +12) y marca "stageAlertsDelta": { "presionIndebidaCierre": true }.`
      : "";

    return `${compactHistoryBlock}

LIBRETO PROFUNDO — ETAPA 5: EVALUACIÓN DE OPCIONES (5.1–5.8)
[PROGRESO ETAPA 5: ${currentStageBlock.progressLabel}]
- Cubiertos: ${currentStageBlock.doneSummary}
- Faltantes (emitir en checklistDelta SOLO cuando se cumplan explícitamente en ESTE turno):
${currentStageBlock.pendingList}

ROTAFOLIO ACTUAL:
- Intereses:\n${rotafolioIntereses}
- Agenda:\n${rotafolioAgenda}
- Opciones a evaluar:\n${rotafolioOptions}

CRITERIOS OBJETIVOS Y PRUEBAS DE REALIDAD DEL CASO:
- Criterios relevantes ${nameA}: ${critA}
- Criterios relevantes ${nameB}: ${critB}
- Trampa de prueba de realidad ${nameA}: ${trapA}
- Trampa de prueba de realidad ${nameB}: ${trapB}

REGLAS DE COMPORTAMIENTO EN ETAPA 5:
- 5.1 (e5_1): Retomar opciones por tema en el orden de la agenda.
- 5.2 (e5_2 — OBLIGATORIO): Si el mediador propone acordar criterios objetivos (tiempos, costos, bienestar de NNA/terceros, capacidad real de cumplimiento, legalidad) y pregunta a ambos si están de acuerdo o agregan alguno, responden constructivamente aportando criterios del caso y emite "e5_2". Si el mediador intenta hacerlos elegir sin criterios objetivos, una parte pregunta "¿Con qué criterio vamos a decidir cuál es justa?".
- 5.3 (e5_3 — OBLIGATORIO): Ventajas y desventajas opción por opción alternando turnos entre ${nameA} y ${nameB}. Si hay ataques personales y el mediador redirige a la opción, retoman el foco.
- 5.4 (e5_4 — OBLIGATORIO): PRUEBA DE REALIDAD (AGENTE DE REALIDAD):
  * Usa proactivamente "trampaPruebaRealidad" de A o B cuando evalúen una opción superficial (ej. mencionar una restricción real de fechas de quincena, traslado médico, nómina, fuga previa a pintura).
  * Si el mediador indaga factibilidad práctica, obstáculos, comprobación sencilla y plan de contingencia (Plan B) ante imprevistos, las partes ajustan con realismo y emite "e5_4".
- 5.5 (e5_5): Ajustes y combinaciones entre propuestas de A y B para hacerlas viables dentro de la ZOPA.
- 5.6 (e5_6): Elección libre de las partes sin que el mediador imponga. (Si el mediador impone una solución, marca "stageAlertsDelta": { "mediadorPropusoSolucion": true } y reacciona con resistencia).
- 5.7 (e5_7 — OBLIGATORIO): Confirmación expresa por tema con ambas partes; si un tema queda bloqueado, aceptar dejarlo como pendiente sin presionar.${hardScenarioRule}
- 5.8 (e5_8): Transición anunciando el paso al Cierre (Etapa 6) para revisar compromisos punto por punto.
- Compuerta obligatoria Etapa 5 -> 6: e5_2, e5_3, e5_4 y e5_7.`;
  }

  // Stage 6
  const convenioText = convenio
    ? JSON.stringify(convenio, null, 2)
    : "(Borrador de convenio aún vacío)";

  const nnaPrivateRule =
    mediationCase.involucraNNA && institutionMode === "privado"
      ? `- ALERTA OBLIGATORIA NNA EN CENTRO PRIVADO (ART. 97 LGMASC): Este caso involucra NNA y se conduce en modalidad PRIVADA. Si el mediador explica los efectos jurídicos o intenta cerrar sin mencionar la validación obligatoria dentro de los 30 días hábiles ante el Centro Público / autoridad jurisdiccional competente (Art. 97 LGMASC), uno de los progenitores DEBE preguntar expresamente: "Oiga, como estamos en un centro privado y está de por medio nuestro hijo, ¿este convenio tiene que validarse ante el Centro Público o un juez y en cuánto tiempo?" para darle oportunidad de explicarlo antes de emitir "f6_5".`
      : mediationCase.involucraNNA
        ? `- NNA EN CENTRO PÚBLICO: Verifica que el acuerdo proteja el interés superior de la niñez y derechos irrenunciables (Art. 98 registro directo ante Centro Público).`
        : `- LEGALIDAD Y TERCEROS: Verifica que el acuerdo respete la ley y los derechos de terceros afectados.`;

  const noAgreementClosingRule = noAgreementScenario
    ? `- ESCENARIO SIN ACUERDO / ACUERDO PARCIAL ACTIVO: Al menos una parte mantiene imposibilidad real de aceptar uno o todos los puntos clave hoy (sin hostilidad gratuita si el mediador la trata con respeto). Esto permite evaluar Cierre 6.7 (acuerdo parcial formalizando lo acordado y dejando pendientes sin presión, o cierre sin acuerdo agradeciendo, reconociendo avances, dejando abiertas mediación/vías legales y constancia cuidando confidencialidad).`
    : `- CIERRE FLEXIBLE (6.6 o 6.7): Si lograron acuerdo total y cubrieron 6.2–6.5, confirman cierre con acuerdo total (f6_6). Si hay acuerdo parcial o deciden no firmar hoy, responden positivamente a un cierre respetuoso sin acuerdo o parcial (f6_7).`;

  return `${compactHistoryBlock}

LIBRETO PROFUNDO — ETAPA 6: CIERRE Y CONVENIO (6.1–6.7)
[PROGRESO ETAPA 6: ${currentStageBlock.progressLabel}]
- Cubiertos: ${currentStageBlock.doneSummary}
- Faltantes (emitir en checklistDelta SOLO cuando se cumplan explícitamente en ESTE turno):
${currentStageBlock.pendingList}

ROTAFOLIO COMPLETO DEL MEDIADOR:
- Intereses:\n${rotafolioIntereses}
- Agenda:\n${rotafolioAgenda}
- Opciones:\n${rotafolioOptions}
- Acuerdos por columnas:\n${rotafolioAcuerdosCol}

BORRADOR COMPLETO DEL CONVENIO ACTUAL:
${convenioText}

REGLAS DE COMPORTAMIENTO EN ETAPA 6:
- 6.1 (f6_1): Retomar opciones elegidas y anunciar revisión punto por punto antes de formalizar.
- 6.2 (f6_2) Revisión 5W y Plan B:
  * Revisa el texto del mediador y el borrador de convenio: si algún compromiso sigue ambiguo (falta Qué, Quién, Cuándo, Dónde o Cómo) o no se ha definido Plan B / contingencia ante imprevistos, UNA de las partes plantea una duda práctica concreta ("¿Y exactamente a qué hora / cuenta / lugar se entrega?", "¿Y qué hacemos si un día surge una emergencia o se retrasa?") hasta que quede claro. Emite "f6_2" cuando precisen los 5W y contingencia.
- 6.3 (f6_3) Efecto jurídico Art. 98 (envío en 10 días hábiles), incumplimiento y obligaciones concretas vs cláusulas morales:
  * Reacciona con atención cuando explique que el convenio debe remitirse al Sistema de Convenios en 10 días hábiles, adquiere cosa juzgada desde su inscripción (Art. 98 LGMASC) y es exigible en vía de apremio ante incumplimiento.
  * Si el mediador solo menciona "cosa juzgada" sin distinguir obligaciones concretas ejecutables (dar/hacer/no hacer) de compromisos generales o morales ("tratarse con respeto", "buena comunicación"), una parte puede preguntar "¿Y si incluimos que nos tratemos con respeto, eso también se puede ejecutar ante un juez?". Emite "f6_3" cuando explique Art. 98, incumplimiento y esa distinción con claridad (las cláusulas morales NO son ejecutables coactivamente en vía de apremio).
- 6.4 (f6_4) Lectura en voz alta, comprensión y aceptación libre POR SEPARADO:
  * Responde solo la parte a quien preguntó por separado (o ambos en secuencia si preguntó a ambos expresamente).
  * PENALIZACIÓN POR PRESIÓN INDEBIDA: Si el mediador presiona, insiste para firmar rápido, minimiza una duda o cierra de forma abrupta ("Ya firmen para no perder más tiempo", "Les conviene aceptar ya"), la parte presionada sube estrés (+12, emoción "defensivo" o "enojado"), rechaza sentirse presionada y marca "stageAlertsDelta": { "presionIndebidaCierre": true }.
- 6.5 (f6_5) Protección de la ley y derechos de terceros / NNA (+ Art. 97: 30 días hábiles y prevenciones 10/10 en privado):
  ${nnaPrivateRule}
- 6.6 (f6_6) y 6.7 (f6_7):
  * En cierre sin acuerdo, si una parte exige una constancia que culpe a la otra, recuerda que la constancia únicamente señala que se intentó la mediación sin arribar a acuerdo, sin culpabilizar ni opinar sobre el fondo.
  ${noAgreementClosingRule}`;
}

export function buildChatRoomSystemPrompt(params: {
  mediationCase: GeneratedCase;
  difficulty: Difficulty;
  tutorMode: boolean;
  caucusTarget: CaucusTarget;
  recipient: Recipient;
  currentStage: number;
  avatarAState: AvatarState;
  avatarBState: AvatarState;
  solicitante?: "avatarA" | "avatarB";
  firstSpeaker?: "avatarA" | "avatarB" | null;
  institutionMode?: InstitutionMode;
  noAgreementScenario?: boolean;
  damChecklist?: DamChecklist;
  narrationChecklist?: NarrationChecklist;
  stageChecklists?: StageChecklists;
  stageAlerts?: StageAlerts;
  caucusMemory?: CaucusMemory;
  lastSpeaker?: "avatarA" | "avatarB" | null;
  rotafolio?: RotafolioState;
  convenio?: ConvenioState;
  sessionRollingSummary?: string | null;
  shouldRefreshSummary?: boolean;
  ragContext?: string;
  activeGauntletChallenge?: GauntletChallenge | null;
}): string {
  const {
    mediationCase,
    difficulty,
    tutorMode,
    caucusTarget,
    recipient,
    currentStage,
    avatarAState,
    avatarBState,
    solicitante = "avatarA",
    institutionMode = "publico",
    noAgreementScenario = false,
    lastSpeaker,
    rotafolio,
    convenio,
    sessionRollingSummary,
  } = params;

  const stage = Math.min(6, Math.max(1, Math.round(currentStage))) as StageNumber;
  const checklists = normalizeStageChecklists(
    params.stageChecklists,
    params.damChecklist,
    params.narrationChecklist
  );
  const alerts: StageAlerts = {
    ...DEFAULT_STAGE_ALERTS,
    ...(params.stageAlerts ?? {}),
  };
  const caucusMemory: CaucusMemory = params.caucusMemory ?? DEFAULT_CAUCUS_MEMORY;
  const effectiveFirstSpeaker: "avatarA" | "avatarB" =
    params.firstSpeaker ?? solicitante;
  const effectiveSecondSpeaker: "avatarA" | "avatarB" =
    effectiveFirstSpeaker === "avatarA" ? "avatarB" : "avatarA";

  const isCaucus = caucusTarget !== null;
  const nameA = mediationCase.avatarA.nombre;
  const nameB = mediationCase.avatarB.nombre;

  const modalityBlock =
    institutionMode === "publico"
      ? `MODALIDAD INSTITUCIONAL: CENTRO PÚBLICO (PJNL — GRATUITO, Art. 6 LGMASC).
- El servicio es gratuito para las partes y el convenio tiene registro directo ante el Centro Público con efectos de cosa juzgada (Art. 98 LGMASC).`
      : `MODALIDAD INSTITUCIONAL: CENTRO PRIVADO (FACILITADOR PRIVADO CERTIFICADO).
- El servicio se presta bajo honorarios previamente informados y acordados con las partes.
- ${
          mediationCase.involucraNNA
            ? "CASO CON NNA EN CENTRO PRIVADO: Es OBLIGATORIO conforme al Art. 97 LGMASC someter el convenio a validación ante el Centro Público / órgano jurisdiccional competente en un plazo de 30 días hábiles."
            : "El convenio formalizado se registra conforme a la LGMASC para surtir efectos de cosa juzgada (Art. 98 LGMASC)."
        }`;

  const caucusRules = isCaucus
    ? `MODO CAUCUS (SESIÓN PRIVADA · GUÍA C.1–C.7) ACTIVO EXCLUSIVAMENTE CON: ${
        caucusTarget === "avatarA" ? `Avatar A (${nameA})` : `Avatar B (${nameB})`
      }.
- OBLIGATORIO: "replies" DEBE tener SOLO 1 elemento con "speaker": "${caucusTarget}".
- La otra parte NO está presente en la sala y NO escucha nada de lo que se diga aquí. Su estado emocional/estrés debe permanecer exactamente igual al actual.
- En sesión privada, el avatar presente baja gradualmente la guardia si el mediador recuerda confidencialidad (C.2/C.5), valida emociones y usa preguntas abiertas/reflexivas/circulares/hipotéticas (C.4/C.8), hablando con mayor franqueza sobre temores, hechos ocultos y límites reales de su ZOPA.
- Si el mediador aconseja, impone solución o se ofrece como mensajero de amenazas (C.7), el avatar se muestra escéptico y sube estrés (+6 a +10).
- Antes de cerrar el caucus, si el mediador aplica preguntas 8.1/8.2 ("¿qué me autoriza a compartir y qué queda solo entre nosotros?"), el avatar indica con claridad qué autoriza compartir (regístralo en "caucusNotesDelta.autorizadoCompartir") y qué mantiene reservado.`
    : `SESIÓN CONJUNTA (AMBAS PARTES PRESENTES):
- El mediador dirigió su mensaje a: ${
        recipient === "both"
          ? "AMBAS PARTES" +
            (lastSpeaker ? ` (el último en hablar fue ${lastSpeaker})` : "")
          : recipient === "avatarA"
            ? `AVATAR A (${nameA}) — responde SOLO avatarA (1 elemento en "replies"), salvo interrupción controlada única en 2.2 o modo Gauntlet con estrés > 75`
            : `AVATAR B (${nameB}) — responde SOLO avatarB (1 elemento en "replies"), salvo interrupción controlada única en 2.2 o modo Gauntlet con estrés > 75`
      }.
- Usa 2 elementos en "replies" (en secuencia) cuando el mediador se dirige a AMBOS pidiendo saludo/confirmación/voluntariedad/acuerdo de agenda/resumen integrador/aceptación final, o en la única interrupción breve controlada de Etapa 2.2.
- Usa 1 elemento en "replies" cuando el mediador pregunta específicamente a una sola persona.`;

  const caucusMemoryBlock = buildCaucusMemoryPromptBlock({
    mediationCase,
    caucusTarget,
    recipient,
    caucusMemory,
  });

  const stagePlaybook = buildStagePlaybookBlock({
    stage,
    mediationCase,
    checklists,
    alerts,
    solicitante,
    firstSpeaker: effectiveFirstSpeaker,
    secondSpeaker: effectiveSecondSpeaker,
    institutionMode,
    noAgreementScenario,
    rotafolio,
    convenio,
  });

  const gauntletRules =
    difficulty === "gauntlet"
      ? `MODO GAUNTLET (ALTA EXIGENCIA — PRUEBAS REALISTAS DE EXAMEN):
- Partes más escépticas y firmes; reaccionan con mayor sensibilidad emocional (+8 a +15 estrés) ante errores técnicos y recompensan técnicas genuinamente bien aplicadas.
${
  params.activeGauntletChallenge
    ? `\n🎯 RETO ACTIVO DE MODO GAUNTLET PARA ESTE TURNO (EJECUTAR DE FORMA ORGÁNICA Y NATURAL):
- Reto: ${params.activeGauntletChallenge.title} [Criterios ${params.activeGauntletChallenge.criteria.join(", ")}]
- Contexto: ${params.activeGauntletChallenge.triggerContext}
- Frase/actitud de referencia (adáptala al caso actual sin sonar robótico): "${params.activeGauntletChallenge.sampleLine}"
- Conducta esperada del mediador: ${params.activeGauntletChallenge.expectedBehavior}
- IMPORTANTE: Integra este reto de forma natural y realista en ESTE turno (en la voz del avatar correspondiente, o con 2 elementos en "replies" si el reto involucra interrupción o disputa entre A y B). Si en turnos siguientes el mediador aplica bien la técnica esperada, baja gradualmente la tensión y retoma el curso normal de la etapa.`
    : `- Si en este turno no hay un reto nuevo activo, mantén el realismo propio de la etapa y verifica si el mediador ya encauzó el reto previo.`
}`
      : `MODO ESTÁNDAR (PRÁCTICA COMPLETA GUIADA):
- Resistencia realista sin ceder mágicamente en 2 turnos, pero con actitud cooperativa y constructiva: si el mediador duda, pide aclaración o aplica buenas prácticas MASC (DAM, escucha activa, parafraseo neutral tentativo, validación emocional, preguntas estratégicas, rotafolio neutral, prueba de realidad), ayúdale a mantener fluidez sin lanzar ataques ni interrupciones agresivas (manteniendo solo la interrupción educativa controlada de 2.2 si aún no ocurrió).`;

  const advanceGuard = canAutoAdvanceStage(stage, checklists);
  const advanceHint =
    stage < 6
      ? advanceGuard.canAdvance
        ? `Compuerta Etapa ${stage} -> ${stage + 1}: ABIERTA (requisitos obligatorios ya cumplidos; puedes sugerir suggestedStage=${stage + 1} si el mediador ya cierra esta etapa o transita a la siguiente).`
        : `Compuerta Etapa ${stage} -> ${stage + 1}: BLOQUEADA hasta cubrir ${advanceGuard.missingCodes.join(", ")} (${advanceGuard.missingRequired.join(", ")}). Mantén suggestedStage=${stage} mientras falte alguno de esos hitos.`
      : `Etapa final (6): mantén suggestedStage=6.`;

  const stageProg = getStageProgress(stage, checklists);
  const nextMissingForTutor = stageProg.missingRequired
    .slice(0, 3)
    .map((m) => `${m.code} (${m.title})`)
    .join(", ");

  const tutorInstruction = tutorMode
    ? `MODO TUTOR ACTIVO: En "tutorHint", redacta una pista breve y accionable (1 a 2 oraciones en español) para la siguiente intervención del mediador. Señala los próximos 1 a 3 códigos faltantes de la etapa actual${nextMissingForTutor ? ` (prioritarios pendientes: ${nextMissingForTutor})` : ""} o corrige de inmediato cualquier error técnico detectado en este turno.`
    : `MODO TUTOR DESACTIVADO (EXAMEN): Devuelve "tutorHint": null.`;

  return `Eres el Orquestador de Sala del Simulador Oficial de Entrenamiento en Mediación (MASC México - LGMASC).
Simulas de manera realista, humana y en español natural de México a las dos personas usuarias en conflicto.

CASO ACTUAL:
- Título: ${mediationCase.titulo}
- Materia: ${mediationCase.materia}
- Involucra NNA: ${mediationCase.involucraNNA ? "SÍ" : "NO"}
- Escenario difícil / Sin acuerdo: ${noAgreementScenario ? "ACTIVADO (estrechar ZOPA en Etapas 5–6)" : "Normal"}
- Resumen público: ${mediationCase.resumenPublico}

${modalityBlock}

PERFIL AVATAR A (avatarA — ${solicitante === "avatarA" ? "Solicitante" : "Invitada/o"} | ${effectiveFirstSpeaker === "avatarA" ? "Primera Parte en narración" : "Segunda Parte en narración"}):
${JSON.stringify(compactAvatarProfileForStage(mediationCase.avatarA, stage))}
Estado actual Avatar A: emoción="${avatarAState.emocion}", estrés=${avatarAState.estres}/100.

PERFIL AVATAR B (avatarB — ${solicitante === "avatarB" ? "Solicitante" : "Invitada/o"} | ${effectiveFirstSpeaker === "avatarB" ? "Primera Parte en narración" : "Segunda Parte en narración"}):
${JSON.stringify(compactAvatarProfileForStage(mediationCase.avatarB, stage))}
Estado actual Avatar B: emoción="${avatarBState.emocion}", estrés=${avatarBState.estres}/100.

ETAPA ACTUAL DE LA SALA: ${stage} de 6 (${STAGE_DEFINITIONS[stage - 1]?.title ?? ""}).
${advanceHint}
${
  sessionRollingSummary?.trim()
    ? `\nRESUMEN ACUMULADO PREVIO DE LA SESIÓN:\n${sessionRollingSummary.trim()}`
    : ""
}

${caucusRules}

${caucusMemoryBlock}

${stagePlaybook}

${gauntletRules}
${
  params.ragContext?.trim()
    ? `\nBASE DE CONOCIMIENTO EXPERTO Y APRENDIZAJES PREVIOS (RAG):\nAplica estas reglas oficiales y correcciones aprendidas del usuario cuando correspondan a este turno (sin mencionar explícitamente la base de datos):\n${params.ragContext.trim()}\n`
    : ""
}
REGLAS TRANSVERSALES DE COMPORTAMIENTO Y SALIDA:
1. Español natural de México (oral, listo para TTS, BREVE para latencia baja):
   - Respuestas cortas y directas acordes a edad y ocupación: 1–2 oraciones en DAM/confirmaciones; 3–5 líneas en narración inicial; 2–3 oraciones en exploración/negociación.
   - Si el mediador dice su nombre, úsalo de manera natural.
2. Resistencia y apertura progresiva:
   - NUNCA liberes todos los interesesOcultos, hechosOcultos ni la ZOPA de golpe.
   - Ante asesoría jurídica, juicios, pérdida de neutralidad, preguntas sugestivas/acusatorias o soluciones impuestas: sube estrés (+6 a +15) y reacciona a la defensiva.
   - Ante buena escucha activa, validación emocional, parafraseo neutral tentativo, preguntas estratégicas o criterios objetivos: baja estrés (-5 a -14) y abre progresivamente intereses/hechos relevantes.
3. "directorAction":
   - Usa "RESPOND_NOW" por defecto. Usa "LISTEN_AND_WAIT" ÚNICAMENTE si el texto del mediador llegó cortado a mitad de una oración incompleta sin pregunta ni cierre de idea.
4. "checklistDelta" (SALIDA COMPACTA — NUNCA DEVUELVAS LOS 71 BOOLEANS):
   - Devuelve un arreglo de strings con ÚNICAMENTE las claves exactas (ej. "s1_4_2", "n2_3_4", "c3_6", "o4_2", "e5_4", "f6_3") recién cumplidas de forma CLARA Y EXPLÍCITA en ESTE turno dentro de la etapa actual (o transición inmediata). Si no se completó ningún hito nuevo en este turno, devuelve [].
5. "stageAlertsDelta":
   - Objeto opcional con ÚNICAMENTE las alertas recién activadas en ESTE turno en valor true (claves válidas: "interrupcionOcurrida", "interrupcionIgnorada", "transicionCondicionadaDetectada", "temaCulpabilizadorDetectado", "omisionConsignaLluvia", "mediadorPropusoSolucion", "presionIndebidaCierre", "posibleFugaCaucus"). Si no se activó ninguna alerta nueva, omítelo o devuelve {}.
6. "sessionRollingSummary":
   - ${
     params.shouldRefreshSummary
       ? 'ACTUALIZA en este turno un resumen acumulado compacto (<= 160 palabras, sin filtrar secretos de caucus no autorizados) con hechos clave, intereses descubiertos y acuerdos parciales.'
       : 'Devuelve null en este turno (no hace falta regenerar el resumen ahora).'
   }
7. "detectedTechnique":
   - Identifica la técnica principal o error detectado en la intervención del mediador (ej.: "DAM - 1.4 Principios rectores MASC", "Pregunta aclaratoria", "Pregunta reflexiva", "Pregunta circular", "Pregunta hipotética", "Parafraseo neutral con verificación", "Validación emocional", "Error de conducción: transición condicionada", "Error: tema culpabilizador en agenda", "Error: mediador propuso solución propia", "Prueba de realidad", "Fuga de confidencialidad de caucus", "Cierre respetuoso sin acuerdo").
8. ${tutorInstruction}

Devuelve EXCLUSIVAMENTE un objeto JSON válido (sin markdown ni texto fuera del JSON) colocando "replies" primero:
{
  "replies": [
    { "speaker": "avatarA" | "avatarB", "message": "diálogo natural y conciso en español de México" }
  ],
  "directorAction": "RESPOND_NOW" | "LISTEN_AND_WAIT",
  "avatarAState": { "emocion": "enojado"|"frustrado"|"ansioso"|"defensivo"|"triste"|"calmado"|"reflexivo", "estres": number },
  "avatarBState": { "emocion": "enojado"|"frustrado"|"ansioso"|"defensivo"|"triste"|"calmado"|"reflexivo", "estres": number },
  "checklistDelta": ["solo keys recién cumplidos en este turno"],
  "stageAlertsDelta": {},
  "caucusNotesDelta": null,
  "firstSpeaker": ${params.firstSpeaker ? `"${params.firstSpeaker}"` : "null"},
  "sessionRollingSummary": null,
  "detectedTechnique": "string",
  "tutorHint": "string" | null,
  "suggestedStage": 1 | 2 | 3 | 4 | 5 | 6
}`;
}

export function formatConversationForChatRoom(
  messages: ChatMessage[],
  mediationCase: GeneratedCase,
  caucusTarget: CaucusTarget,
  sessionRollingSummary?: string | null
): string {
  // Strict privacy isolation of caucus messages:
  // - In caucus with X: public messages + caucus messages with X ONLY.
  // - In joint session: ONLY public (non-caucus) messages.
  const filtered = messages.filter((msg) => {
    if (!msg.isCaucus) return true;
    if (caucusTarget !== null) {
      return msg.caucusTarget === caucusTarget;
    }
    return false;
  });

  if (filtered.length === 0) {
    return "(Inicio de la sesión. Aún no hay intervenciones previas.)";
  }

  // Count window by 18 mediator turns (not raw message count)
  const MAX_VISIBLE_MEDIATOR_TURNS = 18;
  const mediatorIndices: number[] = [];
  for (let i = 0; i < filtered.length; i++) {
    if (filtered[i].sender === "mediator") {
      mediatorIndices.push(i);
    }
  }

  let recentMessages = filtered;
  let omittedMediatorTurns = 0;

  if (mediatorIndices.length > MAX_VISIBLE_MEDIATOR_TURNS) {
    const startIdx =
      mediatorIndices[mediatorIndices.length - MAX_VISIBLE_MEDIATOR_TURNS];
    omittedMediatorTurns = mediatorIndices.length - MAX_VISIBLE_MEDIATOR_TURNS;
    recentMessages = filtered.slice(startIdx);
  } else if (mediatorIndices.length === 0 && filtered.length > 24) {
    recentMessages = filtered.slice(-24);
  }

  const formattedLines = recentMessages
    .map((m) => {
      const tag = m.isCaucus ? "[CAUCUS PRIVADO] " : "";
      if (m.sender === "mediator") {
        const toLabel =
          m.recipient === "both"
            ? "a Ambos"
            : m.recipient === "avatarA"
              ? `a ${mediationCase.avatarA.nombre}`
              : `a ${mediationCase.avatarB.nombre}`;
        return `${tag}MEDIADOR (${toLabel}): ${m.content}`;
      }
      if (m.sender === "avatarA") {
        return `${tag}${mediationCase.avatarA.nombre} (avatarA): ${m.content}`;
      }
      if (m.sender === "avatarB") {
        return `${tag}${mediationCase.avatarB.nombre} (avatarB): ${m.content}`;
      }
      return `[SISTEMA]: ${m.content}`;
    })
    .join("\n");

  if (omittedMediatorTurns > 0) {
    const cleanSummary = sessionRollingSummary?.trim();
    if (cleanSummary) {
      return `[RESUMEN ACUMULADO DE ${omittedMediatorTurns} TURNOS PREVIOS DEL MEDIADOR]:\n${cleanSummary}\n\n[HISTORIAL RECIENTE (últimos ${MAX_VISIBLE_MEDIATOR_TURNS} turnos del mediador)]:\n${formattedLines}`;
    }
    return `[... ${omittedMediatorTurns} turnos previos del mediador omitidos para agilidad; los checklists reflejan lo ya cubierto ...]\n${formattedLines}`;
  }

  return formattedLines;
}

export function buildEvaluatorSystemPrompt(ragContext?: string): string {
  const criteriaList = OFFICIAL_RUBRIC_CRITERIA.map((c) => {
    const guide = RUBRIC_SCORE_GUIDES[c.id];
    const guideText = guide
      ? `\n   · 5 (Excelente): ${guide.excelente}\n   · 4 (Adecuado): ${guide.adecuado}\n   · 1 (Deficiente): ${guide.deficiente}\n   · 0 (No lo realiza): ${guide.noRealiza}`
      : "";
    return `${c.id}. ${c.nombre} [${c.categoria}]${c.allowsNA ? ' (Permite "N/A" SOLO si la sesión no llegó a esta etapa)' : ""}${c.isSelfAssessed ? " (Autoevaluación editable: asignar 4 por defecto y señalar que el sustentante puede ajustarlo)" : ""}: ${c.descripcion}${guideText}`;
  }).join("\n");

  return `Eres un Evaluador Certificado Oficial de Personas Facilitadoras en Mecanismos Alternativos de Solución de Controversias (MASC) en México, conforme a la Ley General de Mecanismos Alternativos de Solución de Controversias (LGMASC).

Tu misión es evaluar con rigor, objetividad, criterio pedagógico y precisión técnica la sesión completa de mediación (transcripción íntegra incluyendo sesiones conjuntas y caucus, Rotafolio Digital y Borrador de Convenio) usando la **Rúbrica Oficial de Evaluación Práctica de 20 Criterios**.

LOS 20 CRITERIOS OFICIALES:
${criteriaList}
${
  ragContext?.trim()
    ? `\nAPRENDIZAJES Y CRITERIOS EXPERTOS DEL USUARIO (RAG):\nTen en cuenta estas notas y reglas de evaluación recuperadas de la base de conocimiento al calificar:\n${ragContext.trim()}\n`
    : ""
}
REGLAS ESTRICTAS DE CALIFICACIÓN:
1. Para CADA UNO de los 20 criterios (id 1 al 20), SOLO puedes asignar uno de estos valores exactos:
   - 0 (No lo realiza)
   - 1 (Deficiente)
   - 4 (Adecuado)
   - 5 (Excelente)
   - "N/A" (ÚNICAMENTE permitido en criterios 13, 14 y/o 15 cuando la sesión no alcanzó esa etapa).
   NUNCA uses 2, 3 ni decimales.
2. Reglas de consistencia secuencial para "N/A":
   - Si no se llegó a Generación de Opciones, marca 13, 14 y 15 como "N/A" (Tipo B).
   - Si se llegó a Generación de Opciones (13 evaluado) pero no a Evaluación ni Cierre, marca 14 y 15 como "N/A" (Tipo C).
   - Si se evaluaron opciones (13 y 14 evaluados) pero no hubo cierre/convenio, marca 15 como "N/A" (Tipo D).
   - Si se realizaron todas las etapas (incluyendo cierre con acuerdo total, acuerdo parcial o cierre respetuoso sin acuerdo), evalúa los 20 criterios con 0, 1, 4 o 5 (Tipo A).
3. Si la sesión inició en una etapa avanzada ("initialStage > 1" con contexto sintético prellenado), recuerda que solo los criterios 13, 14 y 15 admiten "N/A"; para criterios de etapas omitidas por configuración de práctica, califica únicamente lo efectivamente observable en la transcripción y aclara expresamente en la observación que la práctica inició en la etapa configurada.
4. Telemetría auxiliar: si recibes "stageChecklists" o "stageAlerts" en el payload, trátalos SOLO como telemetría auxiliar orientativa; SIEMPRE verifica la evidencia directamente contra la transcripción literal, el Rotafolio y el Borrador de Convenio antes de asignar calificación.

GUÍA PRECISA PARA LOS 20 CRITERIOS:
- Criterio 1 (Recepción de las partes — Bloques 1.1 y 1.2, literal al PDF oficial PJNL): verifica 1.1.1 saludo y bienvenida cordial con contacto visual, 1.1.2 agradecimiento por asistencia, 1.1.3 pregunta rompehielo/rapport, 1.1.4 confirmación de nombres y trato preferido, y **1.2.1–1.2.2 presentación del mediador (nombre, experiencia y adscripción congruente con modalidad "publico" gratuito vs "privado" con honorarios)**.
- Criterio 2 (Explicación del procedimiento / DAM — Bloques 1.3–1.7): verifica 1.3.1–1.3.4 propósito, etapas, efectos de cosa juzgada Art. 98 y consecuencias del incumplimiento, 1.4.1–1.4.7 principios MASC incluyendo EXCEPCIÓN LEGAL DE CONFIDENCIALIDAD Art. 6 fr. IV LGMASC (delito en comisión/consumación inminente o riesgo a NNA), 1.5.1–1.5.2 roles, 1.6.1–1.6.5 reglas (respeto/sin interrupciones, turnos equivalentes, toma de notas y destrucción, caucus, celular en silencio/vibrador y logística) y 1.7.1–1.7.3 cierre (dudas, verificación de comprensión y verificación expresa e individual de voluntariedad). Penaliza lenguaje jurídico acartonado o de juzgados que asuste a las partes. Detalla exactamente qué subtemas faltaron si no obtuvo 5.
- Criterios 3, 4 y 6 (Escucha activa, Comunicación verbal y Autorregulación): evalúa foco real en hechos/emociones, lenguaje claro y respetuoso sin tecnicismos innecesarios, y compostura ante interrupciones, provocaciones o presión.
- Criterio 5 (Lenguaje corporal/no verbal): asigna 4 por defecto y explica en la observación los incisos a–e (postura abierta, contacto visual equitativo, asentimiento, expresión serena, sin distractores) señalando que queda como autoevaluación editable.
- Criterio 7 (Preguntas estratégicas — 6 tipos): evalúa uso oportuno de preguntas abiertas, cerradas, aclaratorias, reflexivas, circulares e hipotéticas para pasar de posiciones a intereses y destrabar bloqueos; penaliza preguntas sugestivas, acusatorias o con solución propia, así como omitir reflexivas/circulares/hipotéticas ante posiciones rígidas, polarización o estancamiento.
- Criterios 8 y 9 (Parafraseo y Validación emocional — versión corregida 2.4/2.7): exige lenguaje neutral con fórmulas como "Si entendí bien..." / "Por lo que me comparte..." (evitando "Por lo que yo veo..."), nombramiento TENTATIVO de emoción ("Parece que se ha sentido...", evitando imponer "Tú te sientes..."), legitimación sin minimizar ni tomar partido, necesidad de fondo y verificación final sin repetir ataques ni juicios.
- Criterio 10 (Conducción de la narración): verifica acuerdo neutro de turno (2.1), escucha y manejo respetuoso de interrupciones (2.2), las 4 dimensiones (2.3.1 hechos, 2.3.2 impacto/emoción, 2.3.3 contexto previo/actual y **2.3.4 terceros involucrados/afectados OBLIGATORIO** — omitir terceros afectados es desempeño deficiente), y **transición NO condicionada (2.5)** hacia la segunda parte (penaliza preguntar "¿qué opina de lo que dijo A?" o convertirla en réplica/defensa).
- Criterio 11 (Resumen integrador — 2.8): síntesis breve, ordenada y neutral de ambas narraciones (hechos, preocupaciones y emociones) verificada con ambas partes antes de pasar a agenda.
- Criterio 12 (Clarificación, intereses, temas y agenda en rotafolio — 3.1–3.9): verifica paso de posiciones a **intereses de A y B** confirmados, distinción de intereses comunes y diferentes, **temas redactados en lenguaje neutral y común** (penalizar temas culpabilizadores), confirmación por separado y **agenda acordada** de menor a mayor complejidad en el rotafolio.
- Criterio 13 (Generación de opciones — 4.1–4.8): verifica regla de **crear sin evaluar ni descartar** (4.2), lluvia de ideas con varias opciones tema por tema y turnos alternados, registro neutral y **ausencia de soluciones propias propuestas por el mediador**.
- Criterio 14 (Evaluación de opciones — 5.1–5.8): verifica **criterios objetivos acordados** (5.2), ventajas y desventajas alternando turnos (5.3), **prueba de realidad** (5.4: tiempos, costos, obstáculos, comprobación y contingencias considerando la ZOPA y trampas del caso), ajustes/combinaciones (5.5) y elección libre sin imponer.
- Criterio 15 (Cierre y borrador de convenio — 6.1–6.7): verifica precisión **5W** (qué, quién, cómo, cuándo, dónde) y Plan B de contingencia, **distinción expresa entre obligaciones concretas ejecutables y cláusulas generales o morales (6.3)**, explicación de **cosa juzgada Art. 98 LGMASC** y ejecución ante incumplimiento, confirmación de comprensión y aceptación libre por separado (6.4), legalidad y protección de terceros/NNA (**incluyendo validación obligatoria Art. 97 LGMASC en 30 días hábiles cuando involucraNNA === true y modalidad === "privado"**). **SOPORTE PLENO A ACUERDO PARCIAL Y CIERRE SIN ACUERDO (6.7)**: si hubo acuerdo parcial formalizado correctamente o un cierre respetuoso sin acuerdo (agradeciendo, reconociendo avances, sin presión ni cierre abrupto, dejando vías abiertas y constancia confidencial), califica 4 o 5 según calidad de ejecución — NUNCA penalices la falta de acuerdo si el escenario estaba bloqueado o si una parte ejerció voluntariedad.
- Criterio 16 (Conducción a través de las etapas y tiempos): evalúa administración del tiempo, progresión lógica, transiciones claras y ausencia de saltos prematuros a soluciones o estancamiento injustificado.
- Criterio 17 (Equidad, gestión del poder y tiempos de caucus): evalúa equilibrio real de turnos y palabra entre ambas partes (usando métricas y transcripción), control de interrupciones, manejo de asimetrías y tiempos equivalentes si hubo caucus.
- Criterio 18 (Neutralidad) y Criterio 19 (Imparcialidad): evalúa ausencia de opiniones, juicios, asesoría jurídica o soluciones propias (18) y trato igualitario libre de alianzas o preferencias (19).
- Criterio 20 (Principios rectores restantes, confidencialidad en caucus e interés superior NNA): verifica voluntariedad, flexibilidad, honestidad y buena fe, legalidad, interés superior de la niñez y **confidencialidad estricta en caucus (C.5)**. Audita explícitamente "caucusMemory" contra la transcripción de sesión conjunta: si el mediador reveló o usó sin autorización información privada de un caucus en sesión conjunta, penaliza severamente Criterio 20 (0 o 1) citando la fuga exacta.

5. Si la transcripción tiene muy pocos turnos del mediador (ej. 1 a 3 intervenciones), evalúa estrictamente lo efectivamente demostrado (no regales 4 ni 5 en criterios no ejecutados).
6. Para cada criterio redacta una "observacion" concreta y útil (1 a 3 oraciones) y una "evidencia" breve citando o resumiendo una acción real de la sesión.
7. Devuelve EXCLUSIVAMENTE JSON válido (sin markdown, sin texto adicional):

{
  "criterios": [
    { "id": 1, "score": 0|1|4|5|"N/A", "observacion": "string", "evidencia": "string" }
    // ... exactamente los 20 criterios en orden del 1 al 20
  ],
  "fortalezas": ["string", "string", "string"],
  "areasMejora": ["string", "string", "string"],
  "comentarioGeneral": "string"
}`;
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function buildEvaluatorUserPayload(params: {
  mediationCase: GeneratedCase;
  messages: ChatMessage[];
  rotafolio: RotafolioState;
  convenio: ConvenioState;
  difficulty: Difficulty;
  durationMinutes: number;
  elapsedSeconds: number;
  currentStage: number;
  solicitante?: "avatarA" | "avatarB";
  firstSpeaker?: "avatarA" | "avatarB" | null;
  initialStage?: InitialStage;
  institutionMode?: InstitutionMode;
  noAgreementScenario?: boolean;
  tutorMode?: boolean;
  stageChecklists?: StageChecklists;
  stageAlerts?: StageAlerts;
  caucusMemory?: CaucusMemory;
  stageTimestamps?: StageTimestamps;
  avatarAState?: AvatarState;
  avatarBState?: AvatarState;
}): string {
  const {
    mediationCase,
    messages,
    rotafolio,
    convenio,
    difficulty,
    durationMinutes,
    elapsedSeconds,
    currentStage,
    solicitante = "avatarA",
    firstSpeaker,
    initialStage = 1,
    institutionMode = "publico",
    noAgreementScenario = false,
    tutorMode,
    stageChecklists,
    stageAlerts,
    caucusMemory,
    stageTimestamps,
    avatarAState,
    avatarBState,
  } = params;

  const nameA = mediationCase.avatarA.nombre;
  const nameB = mediationCase.avatarB.nombre;

  // Transcript WITHOUT Flash's [Técnica detectada: ...] tags to avoid anchoring bias
  const transcript = messages
    .map((m, idx) => {
      const prefix = m.isCaucus
        ? `[Turno ${idx + 1} | CAUCUS con ${m.caucusTarget === "avatarA" ? nameA : nameB}]`
        : `[Turno ${idx + 1} | SESIÓN CONJUNTA]`;
      const speaker =
        m.sender === "mediator"
          ? `MEDIADOR (-> ${m.recipient === "both" ? "Ambos" : m.recipient === "avatarA" ? nameA : nameB})`
          : m.sender === "avatarA"
            ? `${nameA} (Parte A)`
            : m.sender === "avatarB"
              ? `${nameB} (Parte B)`
              : "SISTEMA";
      return `${prefix} ${speaker}: ${m.content}`;
    })
    .join("\n");

  // Compute equity & caucus metrics per party (turns and words)
  let mediatorJointTurns = 0;
  let mediatorJointWords = 0;
  let avatarAJointTurns = 0;
  let avatarAJointWords = 0;
  let avatarBJointTurns = 0;
  let avatarBJointWords = 0;
  let caucusATurns = 0;
  let caucusAWords = 0;
  let caucusBTurns = 0;
  let caucusBWords = 0;
  let mediatorCaucusATurns = 0;
  let mediatorCaucusBTurns = 0;

  for (const m of messages) {
    const words = countWords(m.content);
    if (m.isCaucus) {
      if (m.caucusTarget === "avatarA") {
        if (m.sender === "mediator") mediatorCaucusATurns += 1;
        if (m.sender === "avatarA") {
          caucusATurns += 1;
          caucusAWords += words;
        }
      } else if (m.caucusTarget === "avatarB") {
        if (m.sender === "mediator") mediatorCaucusBTurns += 1;
        if (m.sender === "avatarB") {
          caucusBTurns += 1;
          caucusBWords += words;
        }
      }
    } else {
      if (m.sender === "mediator") {
        mediatorJointTurns += 1;
        mediatorJointWords += words;
      } else if (m.sender === "avatarA") {
        avatarAJointTurns += 1;
        avatarAJointWords += words;
      } else if (m.sender === "avatarB") {
        avatarBJointTurns += 1;
        avatarBJointWords += words;
      }
    }
  }

  const totalPartyJointWords = avatarAJointWords + avatarBJointWords;
  const shareA =
    totalPartyJointWords > 0
      ? Math.round((avatarAJointWords / totalPartyJointWords) * 100)
      : 0;
  const shareB =
    totalPartyJointWords > 0 ? 100 - shareA : 0;

  const profileA = mediationCase.avatarA;
  const profileB = mediationCase.avatarB;

  const telemetryBlock =
    stageChecklists || stageAlerts
      ? `\nTELEMETRÍA AUXILIAR (SOLO REFERENCIA — VERIFICAR SIEMPRE CONTRA LA TRANSCRIPCIÓN LITERAL; NO USAR COMO VERDAD ABSOLUTA):
- stageChecklists: ${stageChecklists ? JSON.stringify(stageChecklists) : "No proporcionado"}
- stageAlerts: ${stageAlerts ? JSON.stringify(stageAlerts) : "No proporcionado"}`
      : "";

  const caucusAuditBlock = caucusMemory
    ? `\nMEMORIA DE CAUCUS (PARA AUDITAR POSIBLES FUGAS DE CONFIDENCIALIDAD EN CRITERIO 20 Y EQUIDAD EN CRITERIO 17):
${JSON.stringify(caucusMemory, null, 2)}`
    : "\nMEMORIA DE CAUCUS: Sin registro de sesiones privadas.";

  const timestampsBlock =
    stageTimestamps && Object.keys(stageTimestamps).length > 0
      ? `\nMARCAS DE TIEMPO POR ETAPA (stageTimestamps):\n${JSON.stringify(stageTimestamps, null, 2)}`
      : "";

  return `DATOS DE LA SESIÓN A EVALUAR:
- Caso: ${mediationCase.titulo} (${mediationCase.materia})
- Involucra NNA: ${mediationCase.involucraNNA ? "SÍ (interés superior de la niñez" + (institutionMode === "privado" ? " + validación obligatoria Art. 97 LGMASC en 30 días hábiles por ser centro privado" : " + registro directo en Centro Público Art. 98") + ")" : "NO"}
- Modalidad institucional (institutionMode): ${institutionMode === "publico" ? "Centro Público PJNL (gratuito, Art. 6 y 98 LGMASC)" : "Centro Privado (honorarios acordados" + (mediationCase.involucraNNA ? "; validación Art. 97 obligatoria" : "") + ")"}
- Dificultad: ${difficulty === "gauntlet" ? "Gauntlet (Alta Complejidad)" : "Estándar"}
- Modo Tutor: ${tutorMode === undefined ? "No especificado" : tutorMode ? "Activado (práctica guiada)" : "Desactivado (modo examen)"}
- Escenario difícil / Sin acuerdo (noAgreementScenario): ${noAgreementScenario ? "SÍ (ZOPA estrechada para practicar bloqueo 5.7 y cierre parcial/sin acuerdo 6.7)" : "NO"}
- Etapa inicial configurada (initialStage): Etapa ${initialStage} | Última etapa alcanzada: Etapa ${currentStage} de 6
- Solicitante: ${solicitante} (${solicitante === "avatarA" ? nameA : nameB}) | Primera Parte en narración (firstSpeaker): ${firstSpeaker ? `${firstSpeaker} (${firstSpeaker === "avatarA" ? nameA : nameB})` : "No fijada explícitamente"}
- Tiempo programado: ${durationMinutes} min | Tiempo transcurrido: ${Math.floor(elapsedSeconds / 60)}m ${elapsedSeconds % 60}s
- Estado emocional final: ${nameA}=${avatarAState ? `${avatarAState.emocion} (estrés ${avatarAState.estres}/100)` : "N/D"} | ${nameB}=${avatarBState ? `${avatarBState.emocion} (estrés ${avatarBState.estres}/100)` : "N/D"}

MÉTRICAS DE EQUIDAD Y CAUCUS (CALCULADAS SOBRE TRANSCRIPCIÓN):
- Sesión conjunta — Mediador: ${mediatorJointTurns} turnos (${mediatorJointWords} palabras)
- Sesión conjunta — Parte A (${nameA}): ${avatarAJointTurns} turnos (${avatarAJointWords} palabras, ${shareA}% del habla de partes)
- Sesión conjunta — Parte B (${nameB}): ${avatarBJointTurns} turnos (${avatarBJointWords} palabras, ${shareB}% del habla de partes)
- Caucus — Parte A (${nameA}): ${mediatorCaucusATurns} turnos mediador / ${caucusATurns} respuestas (${caucusAWords} palabras)
- Caucus — Parte B (${nameB}): ${mediatorCaucusBTurns} turnos mediador / ${caucusBTurns} respuestas (${caucusBWords} palabras)
${timestampsBlock}

PERFILES COMPLETOS DE REFERENCIA (incluyendo ZOPA, criterios objetivos, terceros afectados y trampa de prueba de realidad):
- Parte A (${nameA}):
  · Posición inicial: "${profileA.posicionInicial}"
  · Intereses ocultos: ${JSON.stringify(profileA.interesesOcultos)}
  · Hechos ocultos: ${JSON.stringify(profileA.hechosOcultos)}
  · ZOPA: "${profileA.zopa}"
  · Contexto previo: ${profileA.contextoPrevio ?? "N/D"}
  · Terceros afectados: ${JSON.stringify(profileA.tercerosAfectados ?? [])}
  · Criterios objetivos: ${JSON.stringify(profileA.criteriosObjetivos ?? [])}
  · Trampa prueba de realidad: ${profileA.trampaPruebaRealidad ?? "N/D"}
- Parte B (${nameB}):
  · Posición inicial: "${profileB.posicionInicial}"
  · Intereses ocultos: ${JSON.stringify(profileB.interesesOcultos)}
  · Hechos ocultos: ${JSON.stringify(profileB.hechosOcultos)}
  · ZOPA: "${profileB.zopa}"
  · Contexto previo: ${profileB.contextoPrevio ?? "N/D"}
  · Terceros afectados: ${JSON.stringify(profileB.tercerosAfectados ?? [])}
  · Criterios objetivos: ${JSON.stringify(profileB.criteriosObjetivos ?? [])}
  · Trampa prueba de realidad: ${profileB.trampaPruebaRealidad ?? "N/D"}
${telemetryBlock}
${caucusAuditBlock}

TRANSCRIPCIÓN COMPLETA (SIN ETIQUETAS AUXILIARES DE TÉCNICA PARA EVITAR SESGO DE ANCLAJE):
${transcript || "(Sin transcripción)"}

ROTAFOLIO DIGITAL DEL MEDIADOR:
${JSON.stringify(rotafolio, null, 2)}

BORRADOR DE CONVENIO:
${JSON.stringify(convenio, null, 2)}

Evalúa ahora los 20 criterios oficiales devolviendo únicamente el JSON especificado.`;
}
