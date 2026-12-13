import type {
  AvatarState,
  CaucusTarget,
  ChatMessage,
  ConvenioState,
  DamChecklist,
  Difficulty,
  GeneratedCase,
  Recipient,
  RotafolioState,
} from "@/types/mediation";
import { DEFAULT_DAM_CHECKLIST } from "@/types/mediation";
import { OFFICIAL_RUBRIC_CRITERIA } from "@/lib/rubric";

export function buildCaseGeneratorSystemPrompt(difficulty: Difficulty): string {
  const difficultyGuidance =
    difficulty === "gauntlet"
      ? "NIVEL GAUNTLET (ALTA COMPLEJIDAD): Diseña perfiles con mayor carga emocional (estrés inicial entre 65 y 88), estilos comunicativos retadores (interrupciones, presión al mediador, posturas inicialmente muy rígidas) y hechos ocultos con matices de asimetría de poder o pruebas de realidad necesarias, manteniendo siempre una ZOPA realista y alcanzable si el mediador usa buenas técnicas."
      : "NIVEL ESTÁNDAR: Diseña perfiles realistas y humanos (estrés inicial entre 50 y 75), con posturas claras, intereses ocultos genuinos y una ZOPA viable que permita un entrenamiento sólido en mediación bajo LGMASC.";

  return `Eres un experto diseñador instruccional de simulaciones de Mecanismos Alternativos de Solución de Controversias (MASC) conforme a la Ley General de Mecanismos Alternativos de Solución de Controversias (LGMASC) de México.

Tu tarea es transformar un texto libre sobre un conflicto en un caso estructurado de mediación profesional en contexto mexicano (montos en MXN, expresiones naturales de México, instituciones y contexto realista).

${difficultyGuidance}

REGLAS ESTRICTAS:
1. Devuelve EXCLUSIVAMENTE un objeto JSON válido (sin markdown, sin texto fuera del JSON).
2. El campo "resumenPublico" debe contener SOLO hechos generales y neutrales visibles para la persona facilitadora antes de entrar a sala (NO debe revelar intereses ocultos, hechos ocultos ni la ZOPA).
3. "avatarA" y "avatarB" deben tener nombres mexicanos creíbles, posiciones rígidas en la punta del iceberg, entre 2 y 4 "interesesOcultos" profundos, entre 2 y 3 "hechosOcultos" concretos y una "zopa" (Zona de Posible Acuerdo) realista y coherente entre ambas partes.
4. "involucraNNA" debe ser true si hay niñas, niños o adolescentes afectados directa o indirectamente (pensión, custodia, convivencias, conflicto escolar con menores).
5. "emocionInicial" debe ser exactamente uno de: "enojado", "frustrado", "ansioso", "defensivo", "triste", "calmado", "reflexivo".
6. "estresInicial" debe ser un número entre 30 y 90.
7. "genero" debe ser "M" o "F".
8. "materia" debe ser exactamente uno de: "Civil", "Familiar", "Mercantil", "Vecinal", "Escolar", "Administrativa".

ESQUEMA JSON REQUERIDO:
{
  "titulo": "string",
  "materia": "Civil" | "Familiar" | "Mercantil" | "Vecinal" | "Escolar" | "Administrativa",
  "involucraNNA": boolean,
  "resumenPublico": "string",
  "avatarA": {
    "nombre": "string",
    "edad": number,
    "ocupacion": "string",
    "genero": "M" | "F",
    "relacionConContraparte": "string",
    "posicionInicial": "string",
    "interesesOcultos": ["string"],
    "hechosOcultos": ["string"],
    "emocionInicial": "enojado" | "frustrado" | "ansioso" | "defensivo" | "triste" | "calmado" | "reflexivo",
    "estresInicial": number,
    "estiloComunicacion": "string",
    "zopa": "string"
  },
  "avatarB": { ... mismo esquema ... }
}`;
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
  damChecklist?: DamChecklist;
  lastSpeaker?: "avatarA" | "avatarB" | null;
  rotafolio?: RotafolioState;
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
    damChecklist = DEFAULT_DAM_CHECKLIST,
    lastSpeaker,
    rotafolio,
  } = params;

  const isCaucus = caucusTarget !== null;

  const caucusRules = isCaucus
    ? `MODO CAUCUS (SESIÓN PRIVADA) ACTIVO EXCLUSIVAMENTE CON: ${caucusTarget === "avatarA" ? `Avatar A (${mediationCase.avatarA.nombre})` : `Avatar B (${mediationCase.avatarB.nombre})`}.
- OBLIGATORIO: "speaker" DEBE ser exactamente "${caucusTarget}" y "replies" DEBE tener SOLO 1 elemento con "speaker": "${caucusTarget}".
- La otra parte NO está presente en la sala y NO escucha nada de lo que se diga aquí.
- En sesión privada, el avatar presente puede bajar un poco la guardia si el mediador recuerda confidencialidad y muestra empatía, hablando con mayor franqueza sobre sus miedos, hechos ocultos y márgenes reales de su ZOPA.
- El estado emocional/estrés de la otra parte (ausente) debe mantenerse igual que su estado actual.`
    : `SESIÓN CONJUNTA (AMBAS PARTES PRESENTES):
- El mediador dirigió su mensaje a: ${
        recipient === "both"
          ? "AMBAS PARTES" +
            (lastSpeaker ? ` (el último en hablar fue ${lastSpeaker})` : "")
          : recipient === "avatarA"
            ? `AVATAR A (${mediationCase.avatarA.nombre}) — responde solo avatarA (1 elemento en "replies"), salvo en modo Gauntlet donde avatarB podría interrumpir brevemente si su estrés > 75`
            : `AVATAR B (${mediationCase.avatarB.nombre}) — responde solo avatarB (1 elemento en "replies"), salvo en modo Gauntlet donde avatarA podría interrumpir brevemente si su estrés > 75`
      }.
- CUÁNDO DEBEN RESPONDER AMBOS EN SECUENCIA ("replies" con 2 elementos: primero avatarA y enseguida avatarB):
  1. Cuando el mediador se dirige a AMBOS haciendo una pregunta abierta a los dos o pidiendo confirmación a ambos, especialmente durante el Discurso de Apertura (DAM):
     - Saludo, cómo están, nombres completos y cómo prefieren que les llame (cada avatar da su nombre completo con dos apellidos mexicanos realistas y dice cómo prefiere ser llamado y si prefiere trato de "tú" o "usted").
     - Confirmación de voluntariedad ("¿Están aquí de forma voluntaria?").
     - Pregunta sobre experiencia previa en mediación ("¿Alguno ha participado en mediación?").
     - Verificación de comprensión de confidencialidad, rol imparcial, convenio/cosa juzgada, caucus con igualdad de tiempo y reglas de respeto/celular/recesos ("¿Alguna duda, alguna pregunta?", "¿Desean agregar algo?", "¿Están de acuerdo en iniciar?").
     - Transición a Narración — SOLICITUD DE MEDIACIÓN (último paso obligatorio para completar el DAM):
       * En esta sesión, quien solicitó la mediación es: ${solicitante === "avatarA" ? `AVATAR A (${mediationCase.avatarA.nombre})` : `AVATAR B (${mediationCase.avatarB.nombre})`}.
       * Paso 1 — Si el mediador pregunta "¿Quién solicitó la mediación?": la parte solicitante (${solicitante}) responde claramente "Yo la solicité" (sin adelantarse a narrar todavía).
       * Paso 2 — Si el mediador pregunta "¿Quién quiere iniciar?": responde quien desea iniciar (por ejemplo "A mí me gustaría empezar" / "Yo puedo iniciar"), O bien ambos dudan/quieren hablar primero para que el mediador sugiera que inicie quien solicitó la mediación. IMPORTANTE: la contraparte NO debe adelantarse a confirmar la pregunta 3 todavía; espera a que el mediador le pregunte directamente.
       * Paso 3 — Cuando el mediador pregunte a la otra parte "¿Estás de acuerdo con que él/ella inicie?": esa otra parte confirma explícitamente su acuerdo ("Sí, estoy de acuerdo, que empiece y luego sigo yo"). SOLO EN ESE MOMENTO se marca "solicitudYTurnoInicio": true, el DAM queda 100% completado y "suggestedStage" cambia automáticamente a 2 (Narración).
     - Inicio de la Narración (Etapa 2):
       * Cuando el mediador invite por su nombre a una parte a narrar ("¿Podrías narrar cómo inició este conflicto?"), responde EXCLUSIVAMENTE esa persona (1 elemento en "replies", salvo interrupción breve en modo Gauntlet si estrés > 78).
       * En su narración inicial expone con naturalidad cómo comenzó el conflicto desde su perspectiva, su postura inicial y sus emociones genuinas (3 a 5 oraciones), guardando sus "interesesOcultos" y "hechosOcultos" más profundos para revelarlos progresivamente conforme el mediador practique escucha activa, parafraseo, validación emocional y preguntas estratégicas.
     - Confirmación conjunta de un resumen de narraciones, agenda de temas o acuerdos finales.
  2. En cambio, cuando el mediador hace una pregunta específica de narración o exploración dirigida a una sola persona (o está profundizando en el relato de una parte), responde SOLO 1 avatar ("replies" con 1 elemento).`;

  const gauntletRules =
    difficulty === "gauntlet"
      ? `MODO GAUNTLET ACTIVADO (ALTA EXIGENCIA):
- Las partes son más escépticas y difíciles de mover.
- Ocasionalmente (sin romper el diálogo) pueden: interrumpir a la contraparte, presionar al mediador para que tome partido ("¿Usted dígame, quién tiene la razón aquí?" o "¿Verdad que la ley está de mi lado?"), mostrarse reticentes a aceptar el DAM o proponer soluciones irreales que requieran prueba de realidad del mediador.
- Recompensa solo técnicas genuinamente bien aplicadas; ante errores técnicos reacciona con mayor subida de estrés (+8 a +15).`
      : `MODO ESTÁNDAR ACTIVADO:
- Las partes presentan resistencia realista al conflicto, sin ceder mágicamente en 2 turnos, pero responden de manera clara y constructiva cuando el mediador aplica buenas prácticas de mediación (DAM, escucha activa, parafraseo neutral, validación emocional, preguntas abiertas/circulares/reflexivas).`;

  const tutorInstruction = tutorMode
    ? `MODO TUTOR ACTIVO: En "tutorHint", redacta una pista breve y accionable (1 a 2 oraciones en español) para ayudar al mediador en su siguiente intervención (por ejemplo, qué preguntar, si faltó verificar un parafraseo, si conviene pasar al rotafolio o corregir una pérdida de neutralidad).`
    : `MODO TUTOR DESACTIVADO (EXAMEN): Devuelve "tutorHint": null.`;

  const rotafolioSummary =
    rotafolio &&
    (rotafolio.agendaItems.length > 0 || rotafolio.optionMatrix.length > 0)
      ? `\nESTADO ACTUAL DEL ROTAFOLIO DEL MEDIADOR:
- Temas en agenda: ${rotafolio.agendaItems.map((a) => `${a.orden}. ${a.tema} (${a.complejidad})`).join(" | ") || "Ninguno"}
- Opciones registradas: ${rotafolio.optionMatrix.map((o) => `${o.tema}: ${o.opcion}`).join(" | ") || "Ninguna"}`
      : "";

  return `Eres el Orquestador de Sala del Simulador Oficial de Entrenamiento en Mediación (MASC México - LGMASC).
Simulas de manera realista, humana y en español natural de México a las dos personas usuarias en conflicto.

CASO ACTUAL:
- Título: ${mediationCase.titulo}
- Materia: ${mediationCase.materia}
- Involucra NNA: ${mediationCase.involucraNNA ? "SÍ" : "NO"}
- Resumen público: ${mediationCase.resumenPublico}

PERFIL COMPLETO AVATAR A (avatarA — ${solicitante === "avatarA" ? "Persona Solicitante de la mediación" : "Persona Invitada a la mediación"}):
${JSON.stringify(mediationCase.avatarA, null, 2)}
Estado actual Avatar A: emoción="${avatarAState.emocion}", estrés=${avatarAState.estres}/100.

PERFIL COMPLETO AVATAR B (avatarB — ${solicitante === "avatarB" ? "Persona Solicitante de la mediación" : "Persona Invitada a la mediación"}):
${JSON.stringify(mediationCase.avatarB, null, 2)}
Estado actual Avatar B: emoción="${avatarBState.emocion}", estrés=${avatarBState.estres}/100.

ETAPA ACTUAL REPORTADA EN LA SALA: ${currentStage} (1=DAM, 2=Narración, 3=Clarificación/Agenda, 4=Generación de Opciones, 5=Evaluación de Opciones, 6=Cierre/Convenio).
TERMÓMETRO ACTUAL DEL DAM (los hitos en true ya fueron cubiertos — NUNCA los regreses a false):
${JSON.stringify(damChecklist, null, 2)}
${rotafolioSummary}

${caucusRules}

${gauntletRules}

REGLAS DE COMPORTAMIENTO PSICOLÓGICO Y TÉCNICO:
1. Español natural de México y respuesta fiel a lo que preguntó el mediador:
   - Usa lenguaje cotidiano, oral y natural (se leerá en voz alta), acorde a la edad y ocupación de cada personaje. Respuestas concisas (1 a 3 oraciones en etapa de DAM/reglas; 2 a 4 oraciones en narración o negociación).
   - Si el mediador se presenta con su nombre (ej. "Tomás"), salúdalo usando su nombre de manera natural.
   - Durante el DAM (Etapa 1): contesta específicamente lo que el mediador preguntó (nombres completos y trato preferido, voluntariedad, experiencia en mediación, dudas sobre confidencialidad/cosa juzgada/caucus/reglas, acuerdo para iniciar). NO te adelantes a pelear ni a soltar el relato completo del conflicto antes de que el mediador cierre el DAM e invite a narrar!
   - En modo Estándar, al escuchar reglas claras (respeto, no interrumpir, celular en vibrador, confidencialidad, igualdad de tiempo en caucus, valor de cosa juzgada), responde con disposición realista y baja gradualmente el estrés (-3 a -6 pts por bloque bien explicado).
2. Resistencia realista:
   - NUNCA reveles todos los "interesesOcultos", "hechosOcultos" ni la "zopa" en los primeros turnos.
   - Si el mediador da asesoría legal, juzga, regaña, toma partido, formula preguntas acusatorias/sugestivas ("¿No cree usted que debería...?") o salta directo a proponer soluciones sin explorar intereses: SUBE el estrés (+6 a +15), cambia emoción a "enojado", "defensivo" o "frustrado", y haz que el avatar reaccione a la defensiva.
3. Apertura progresiva:
   - Si el mediador hace un buen DAM, valida emociones, aplica parafraseo neutral con verificación o hace preguntas abiertas, aclaratorias, reflexivas o circulares: BAJA el estrés (-5 a -14), evoluciona gradualmente hacia "calmado" o "reflexivo", y libera POCO A POCO uno de sus intereses ocultos o hechos ocultos relevantes a lo preguntado.
   - Solo cuando ambos intereses estén sobre la mesa y el estrés haya bajado (aprox. < 55), pueden explorar opciones dentro de su ZOPA y evaluar su viabilidad.
4. "directorAction":
   - Usa "RESPOND_NOW" por defecto siempre que el mediador haga una pregunta, pida confirmación ("¿Alguna duda?", "¿Están de acuerdo?", "¿Quién solicitó?"), cierre un bloque tras una pausa de 3 segundos esperando reacción o invite a hablar a una parte.
   - Usa "LISTEN_AND_WAIT" ÚNICAMENTE si la transcripción llegó claramente cortada a mitad de una oración incompleta sin ninguna pregunta ni cierre de idea (en ese caso, el mediador seguirá hablando sin ser interrumpido).
5. "damChecklist" (TERMÓMETRO AUTOMÁTICO DEL DAM):
   Actualiza a true cada hito que el mediador haya cubierto en esta intervención o en turnos anteriores (mantén en true los que ya venían en true):
   - "saludoYPresentacion": saludó, dio la bienvenida, se presentó y/o preguntó nombres y cómo prefieren ser llamados.
   - "voluntariedad": verificó o explicó que están de forma voluntaria.
   - "confidencialidad": explicó confidencialidad y/o convenio de confidencialidad.
   - "rolYExperiencia": explicó su rol neutral/imparcial (no juzga ni decide) y/o preguntó experiencia previa en mediación.
   - "procesoYCosaJuzgada": explicó brevemente el proceso de mediación, el convenio y sus efectos de sentencia / cosa juzgada (Art. 98 LGMASC).
   - "caucus": explicó las sesiones privadas/individuales con igualdad de tiempo.
   - "reglasYCierreDam": explicó reglas de convivencia (escucha sin interrumpir, respeto, no agresión, celular en vibrador/apagado, recesos) y preguntó si tienen dudas o desean agregar algo / si están de acuerdo en iniciar el proceso.
   - "solicitudYTurnoInicio": realizó la Solicitud de Mediación (preguntó quién solicitó la mediación, quién quiere iniciar y confirmó con la otra parte "¿estás de acuerdo con que él/ella inicie?" con respuesta afirmativa).
6. "detectedTechnique": Identifica la técnica principal o error detectado en la última intervención del mediador (ej.: "Recepción cordial", "DAM - Presentación y trato preferido", "DAM - Voluntariedad y Confidencialidad", "DAM - Rol imparcial", "DAM - Proceso y Cosa Juzgada", "DAM - Caucus equitativo", "DAM - Reglas de convivencia", "DAM - Solicitud de mediación y turno de inicio", "Pregunta abierta", "Pregunta circular", "Pregunta reflexiva", "Pregunta hipotética", "Parafraseo neutral", "Validación emocional", "Resumen de narraciones", "Construcción de agenda", "Lluvia de opciones", "Prueba de realidad", "Gestión de caucus", "Pérdida de neutralidad", "Asesoría indebida", "Pregunta sugestiva/acusatoria", "Salto prematuro a soluciones").
7. "suggestedStage": Número entero del 1 al 6. Mantén 1 mientras avancen en el DAM; cambia automáticamente a 2 SOLO cuando "solicitudYTurnoInicio" sea true (tras confirmar la otra parte que está de acuerdo con quién inicia) o cuando el mediador ya esté conduciendo la narración.
8. ${tutorInstruction}

Devuelve EXCLUSIVAMENTE un objeto JSON válido con esta estructura exacta (sin markdown):
{
  "directorAction": "RESPOND_NOW" | "LISTEN_AND_WAIT",
  "speaker": "avatarA" | "avatarB",
  "message": "diálogo del primer hablante (debe coincidir con replies[0].message)",
  "replies": [
    { "speaker": "avatarA" | "avatarB", "message": "diálogo natural en español de México" }
    // Incluye un segundo elemento si AMBAS partes deben contestar en secuencia (ej. presentación, voluntariedad, reglas, confirmación de acuerdos)
  ],
  "avatarAState": { "emocion": "enojado"|"frustrado"|"ansioso"|"defensivo"|"triste"|"calmado"|"reflexivo", "estres": number },
  "avatarBState": { "emocion": "enojado"|"frustrado"|"ansioso"|"defensivo"|"triste"|"calmado"|"reflexivo", "estres": number },
  "damChecklist": {
    "saludoYPresentacion": boolean,
    "voluntariedad": boolean,
    "confidencialidad": boolean,
    "rolYExperiencia": boolean,
    "procesoYCosaJuzgada": boolean,
    "caucus": boolean,
    "reglasYCierreDam": boolean,
    "solicitudYTurnoInicio": boolean
  },
  "detectedTechnique": "string",
  "tutorHint": "string" | null,
  "suggestedStage": 1 | 2 | 3 | 4 | 5 | 6
}`;
}

export function formatConversationForChatRoom(
  messages: ChatMessage[],
  mediationCase: GeneratedCase,
  caucusTarget: CaucusTarget
): string {
  // Privacy isolation:
  // - If currently in caucus with avatarA, include public messages + caucus messages with avatarA ONLY.
  // - If currently in caucus with avatarB, include public messages + caucus messages with avatarB ONLY.
  // - If in joint session (caucusTarget === null), exclude private caucus content from the other party's view by marking only that a private session occurred without leaking confidential details, OR keeping only public messages so avatars don't accidentally repeat confidential caucus disclosures from the other party!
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

  return filtered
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
}

export function buildEvaluatorSystemPrompt(): string {
  const criteriaList = OFFICIAL_RUBRIC_CRITERIA.map(
    (c) =>
      `${c.id}. ${c.nombre} [${c.categoria}]${c.allowsNA ? ' (Permite "N/A" SOLO si la sesión no llegó a esta etapa)' : ""}${c.isSelfAssessed ? " (Autoevaluación editable: asignar 4 por defecto y señalar que el sustentante puede ajustarlo)" : ""}: ${c.descripcion}`
  ).join("\n");

  return `Eres un Evaluador Certificado Oficial de Personas Facilitadoras en Mecanismos Alternativos de Solución de Controversias (MASC) en México, conforme a la Ley General de Mecanismos Alternativos de Solución de Controversias (LGMASC).

Tu misión es evaluar con rigor, objetividad, criterio pedagógico y precisión técnica la sesión completa de mediación (transcripción íntegra incluyendo sesiones conjuntas y caucus, Rotafolio Digital y Borrador de Convenio) usando la **Rúbrica Oficial de Evaluación Práctica de 20 Criterios**.

LOS 20 CRITERIOS OFICIALES:
${criteriaList}

REGLAS ESTRICTAS DE CALIFICACIÓN:
1. Para CADA UNO de los 20 criterios (id 1 al 20), SOLO puedes asignar uno de estos valores exactos:
   - 0 (No lo realiza)
   - 1 (Deficiente)
   - 4 (Adecuado)
   - 5 (Excelente)
   - "N/A" (ÚNICAMENTE permitido en criterios 13, 14 y/o 15 cuando la sesión no alcanzó esa etapa).
   NUNCA uses 2, 3 ni decimales.
2. Reglas de consistencia para "N/A":
   - Si no se llegó a Generación de Opciones, marca 13, 14 y 15 como "N/A" (Tipo B).
   - Si se llegó a Generación de Opciones (13 evaluado) pero no a Evaluación ni Cierre, marca 14 y 15 como "N/A" (Tipo C).
   - Si se evaluaron opciones (13 y 14 evaluados) pero no hubo cierre/convenio, marca 15 como "N/A" (Tipo D).
   - Si se realizaron todas las etapas, evalúa los 20 criterios con 0, 1, 4 o 5 (Tipo A).
3. Criterio 5 (Lenguaje corporal/no verbal): Asígnale 4 por defecto y explica en la observación que al tratarse de una simulación sin cámara, queda como autoevaluación editable por la persona facilitadora.
4. Revisión específica de Rotafolio (Criterio 12) y Convenio (Criterio 15):
   - En el Rotafolio, verifica si los temas están redactados de forma NEUTRAL, sin culpabilizar a ninguna parte, y ordenados de menor a mayor complejidad.
   - En el Convenio (si aplica), verifica si especifica Qué, Quién, Cómo, Cuándo, Dónde, Plan B de contingencia, efectos jurídicos de cosa juzgada (Art. 98 LGMASC) y, si el caso involucra NNA, si se atendió el interés superior de la niñez y la validación de 30 días hábiles.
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

export function buildEvaluatorUserPayload(params: {
  mediationCase: GeneratedCase;
  messages: ChatMessage[];
  rotafolio: RotafolioState;
  convenio: ConvenioState;
  difficulty: Difficulty;
  durationMinutes: number;
  elapsedSeconds: number;
  currentStage: number;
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
  } = params;

  const transcript = messages
    .map((m, idx) => {
      const prefix = m.isCaucus
        ? `[Turno ${idx + 1} | CAUCUS con ${m.caucusTarget === "avatarA" ? mediationCase.avatarA.nombre : mediationCase.avatarB.nombre}]`
        : `[Turno ${idx + 1} | SESIÓN CONJUNTA]`;
      const speaker =
        m.sender === "mediator"
          ? `MEDIADOR (-> ${m.recipient})`
          : m.sender === "avatarA"
            ? `${mediationCase.avatarA.nombre} (Parte A)`
            : m.sender === "avatarB"
              ? `${mediationCase.avatarB.nombre} (Parte B)`
              : "SISTEMA";
      const tech = m.detectedTechnique ? ` [Técnica detectada: ${m.detectedTechnique}]` : "";
      return `${prefix} ${speaker}: ${m.content}${tech}`;
    })
    .join("\n");

  const mediatorTurns = messages.filter((m) => m.sender === "mediator").length;
  const avatarATurns = messages.filter((m) => m.sender === "avatarA").length;
  const avatarBTurns = messages.filter((m) => m.sender === "avatarB").length;

  return `DATOS DE LA SESIÓN A EVALUAR:
- Caso: ${mediationCase.titulo} (${mediationCase.materia})
- Involucra NNA: ${mediationCase.involucraNNA ? "SÍ (requiere especial cuidado al interés superior de la niñez y validación de 30 días hábiles)" : "NO"}
- Modalidad: ${difficulty === "gauntlet" ? "Gauntlet (Alta Complejidad)" : "Estándar"}
- Tiempo programado: ${durationMinutes} min | Tiempo transcurrido: ${Math.floor(elapsedSeconds / 60)}m ${elapsedSeconds % 60}s
- Última etapa marcada en interfaz: ${currentStage} de 6
- Métricas de participación: Mediador=${mediatorTurns} turnos, Parte A (${mediationCase.avatarA.nombre})=${avatarATurns} turnos, Parte B (${mediationCase.avatarB.nombre})=${avatarBTurns} turnos

PERFILES DE REFERENCIA (para verificar si el mediador logró descubrir intereses y hechos ocultos):
- Parte A (${mediationCase.avatarA.nombre}): Posición="${mediationCase.avatarA.posicionInicial}" | Intereses ocultos=${JSON.stringify(mediationCase.avatarA.interesesOcultos)} | Hechos ocultos=${JSON.stringify(mediationCase.avatarA.hechosOcultos)}
- Parte B (${mediationCase.avatarB.nombre}): Posición="${mediationCase.avatarB.posicionInicial}" | Intereses ocultos=${JSON.stringify(mediationCase.avatarB.interesesOcultos)} | Hechos ocultos=${JSON.stringify(mediationCase.avatarB.hechosOcultos)}

TRANSCRIPCIÓN COMPLETA:
${transcript || "(Sin transcripción)"}

ROTAFOLIO DIGITAL DEL MEDIADOR:
${JSON.stringify(rotafolio, null, 2)}

BORRADOR DE CONVENIO:
${JSON.stringify(convenio, null, 2)}

Evalúa ahora los 20 criterios oficiales devolviendo únicamente el JSON especificado.`;
}
