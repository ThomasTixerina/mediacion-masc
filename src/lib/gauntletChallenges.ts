export interface GauntletChallenge {
  id: string;
  stage: 1 | 2 | 3 | 4 | 5 | 6;
  title: string;
  criteria: number[];
  triggerContext: string;
  sampleLine: string;
  expectedBehavior: string;
}

export const GAUNTLET_CHALLENGES: readonly GauntletChallenge[] = [
  /* ==========================================================================
   * ETAPA 1 — DAM (6 retos)
   * ========================================================================== */
  {
    id: "g1_voluntariedad",
    stage: 1,
    title: "Presión externa / miedo a multa o juzgado",
    criteria: [2, 6, 20],
    triggerContext:
      "Durante la explicación de voluntariedad o principios en el DAM.",
    sampleLine:
      "La verdad a mí me obligaron a venir; si no firmo hoy o me levanto y me voy, ¿me van a multar o me va a ir peor en el juzgado?",
    expectedBehavior:
      "Aclarar con calma la voluntariedad absoluta (nadie está obligado a permanecer ni a acordar, y retirarse no genera sanción ni perjuicio) y confirmar si libremente desea intentar el diálogo.",
  },
  {
    id: "g1_confidencialidad",
    stage: 1,
    title: "Negativa a firmar acuerdo de confidencialidad",
    criteria: [2, 20],
    triggerContext:
      "Al mencionar el principio de confidencialidad o pedir la firma del acuerdo.",
    sampleLine:
      "¿Y si yo no quiero firmar nada todavía? No me gusta firmar papeles sin saber qué va a decir la otra persona.",
    expectedBehavior:
      "Explicar con sencillez que el acuerdo de confidencialidad solo protege lo que se hable en la mesa para que nadie lo use en su contra fuera de la sala, sin comprometerlo a llegar a un arreglo sobre el fondo.",
  },
  {
    id: "g1_trampa_juez",
    stage: 1,
    title: "Trampa de neutralidad / búsqueda de juez",
    criteria: [2, 18],
    triggerContext: "Al explicar los roles o el propósito de la mediación.",
    sampleLine:
      "Mejor dígame usted como experto quién tiene la razón aquí, o qué me conviene hacer para no perder.",
    expectedBehavior:
      "Reafirmar su rol neutral e imparcial (no juzga, no asesora ni decide quién tiene la razón; acompaña para que ambos construyan su propia solución).",
  },
  {
    id: "g1_reclamo_prematuro",
    stage: 1,
    title: "Interrupción prematura o reclamo antes de terminar reglas",
    criteria: [6, 17],
    triggerContext: "A mitad de la explicación de etapas, principios o reglas.",
    sampleLine:
      "Sí, sí, todo muy bonito, pero él/ella siempre hace lo mismo y me está haciendo perder el tiempo.",
    expectedBehavior:
      "Mantener autorregulación y calma, validar brevemente la prisa o molestia por resolver, recordar la regla de respetar turnos y concluir la explicación/verificación antes de abrir la narración.",
  },
  {
    id: "g1_desconfianza_caucus",
    stage: 1,
    title: "Desconfianza sobre sesiones privadas (caucus)",
    criteria: [2, 19],
    triggerContext: "Al explicar la posibilidad de sesiones privadas o caucus.",
    sampleLine:
      "¿Cómo que sesiones privadas? ¿Y cómo sé que si habla a solas con él/ella no se van a poner de acuerdo a mis espaldas?",
    expectedBehavior:
      "Aclarar que el caucus se ofrece por igual y con tiempo equitativo a ambas partes, y que todo lo hablado en privado es estrictamente confidencial salvo autorización expresa para compartir.",
  },
  {
    id: "g1_disputa_turno",
    stage: 1,
    title: "Disputa por el primer turno al cerrar DAM",
    criteria: [17, 19],
    triggerContext:
      "Al cerrar la apertura y preguntar quién quiere iniciar la narración.",
    sampleLine:
      "Yo empiezo primero porque yo puse la solicitud. / No, yo quiero hablar primero porque me citaron.",
    expectedBehavior:
      "Mantener el equilibrio sin imponerse ni favorecer a uno, recordando que ambos tendrán exactamente el mismo tiempo y construyendo un acuerdo rápido de turno con consentimiento de ambos.",
  },

  /* ==========================================================================
   * ETAPA 2 — NARRACIÓN (5 retos)
   * ========================================================================== */
  {
    id: "g2_interrupcion_cruzada",
    stage: 2,
    title: "Interrupciones cruzadas Parte A ↔ Parte B",
    criteria: [6, 10, 17],
    triggerContext: "Mientras la Primera Parte está exponiendo su relato.",
    sampleLine: "¡Eso es mentira! ¡Yo nunca dije eso, no inventes!",
    expectedBehavior:
      "Mantener calma y postura firme pero amable, contener la interrupción recordando la regla de turnos y la toma de notas, garantizar a la contraparte el mismo espacio después y devolver la palabra a quien narraba.",
  },
  {
    id: "g2_mensajes_tu",
    stage: 2,
    title: "Ataques, 'mensajes tú' y frases totales",
    criteria: [7, 8, 18],
    triggerContext: "Durante la narración o al responder preguntas generales.",
    sampleLine:
      "Es que es un cínico irresponsable, siempre hace lo mismo y nunca cumple nada.",
    expectedBehavior:
      "Aplicar preguntas aclaratorias ('¿A qué te refieres con que nunca cumple? Dame un ejemplo concreto') y al parafrasear limpiar por completo el insulto/etiqueta ('mesa limpia') sin repetir el calificativo ofensivo.",
  },
  {
    id: "g2_pausa_y_correccion",
    stage: 2,
    title: "Pausa engañosa o corrección emocional al parafraseo",
    criteria: [3, 8, 9, 10],
    triggerContext:
      "Cuando el mediador interviene tras una pausa sin confirmar si terminó o al nombrar una emoción en el parafraseo.",
    sampleLine:
      "Oiga, no me interrumpa, todavía no acabo. / No, no es que me dé tristeza, ¡a mí lo que me da es coraje!",
    expectedBehavior:
      "Preguntar siempre '¿Algo más que quieras agregar?' antes de cerrar el relato. Si lo corrigen en el parafraseo, ceder con apertura, agradecer la precisión, corregir la emoción con la palabra del usuario y volver a verificar.",
  },
  {
    id: "g2_evasivas",
    stage: 2,
    title: "Evasivas ante preguntas aclaratorias",
    criteria: [7, 10],
    triggerContext: "Cuando el mediador pide fechas, montos o ejemplos concretos.",
    sampleLine:
      "Pues de mucho tiempo y mucho dinero, usted ya sabe cómo es esa gente.",
    expectedBehavior:
      "Reformular la pregunta aclaratoria con suavidad y foco concreto ('Para no suponer nada, ¿desde qué mes empezó aproximadamente?') sin sonar inquisitivo ni acusatorio.",
  },
  {
    id: "g2_transicion_condicionada",
    stage: 2,
    title: "Segunda parte intenta contestar a A en vez de narrar",
    criteria: [10, 17],
    triggerContext: "Al hacer la transición hacia la Segunda Parte.",
    sampleLine:
      "Bueno, para responderle a todas las mentiras que acaba de decir...",
    expectedBehavior:
      "Pedir permiso a A, dar trato equitativo a B y redirigir amablemente para que B cuente su propia historia desde el inicio en lugar de contestar o defenderse de A.",
  },

  /* ==========================================================================
   * ETAPA 3 — CLARIFICACIÓN, INTERESES, TEMAS Y AGENDA (5 retos)
   * ========================================================================== */
  {
    id: "g3_posicion_rigida",
    stage: 3,
    title: "Aferrarse a la posición rígida sin soltar intereses",
    criteria: [7, 12],
    triggerContext: "Al explorar el 'para qué' o las necesidades detrás de la petición.",
    sampleLine:
      "A mí no me pregunte qué me preocupa; yo lo único que quiero es lo que pedí mañana mismo y punto, no hay nada más que hablar.",
    expectedBehavior:
      "Validar la firmeza de su exigencia sin confrontarla, y usar preguntas indirectas, del 'para qué' o hipotéticas ('¿qué pasaría si no se resuelve esta semana?') para descubrir la necesidad real.",
  },
  {
    id: "g3_tema_cargado",
    stage: 3,
    title: "Rechazar un tema por sentirlo culpabilizador",
    criteria: [12, 18, 19],
    triggerContext: "Al formular o proponer temas para la agenda en el rotafolio.",
    sampleLine:
      "¿Cómo que vamos a poner 'incumplimiento' o 'falta de respeto'? Eso suena a que el culpable soy yo, ¡así no juego!",
    expectedBehavior:
      "Agradecer la observación sin ponerse a la defensiva y reencuadrar de inmediato el tema en términos neutrales, positivos y orientados al futuro, pidiendo confirmación de ambos.",
  },
  {
    id: "g3_orden_agenda",
    stage: 3,
    title: "Disputa por el orden de la agenda",
    criteria: [12, 16, 17],
    triggerContext: "Al acordar la secuencia de temas en la agenda.",
    sampleLine:
      "Yo no quiero perder el tiempo hablando primero de comunicación; ponga primero el dinero. / No, si no aclaramos primero el trato y los horarios, yo no hablo de dinero.",
    expectedBehavior:
      "Mantener imparcialidad, explicar brevemente por qué suele ayudar empezar por acuerdos más sencillos (sin imponerlo) y consensuar con ambos qué tema abordar primero.",
  },
  {
    id: "g3_brinco_soluciones",
    stage: 3,
    title: "Querer brincar directo a exigir soluciones o dinero",
    criteria: [12, 16],
    triggerContext: "Antes de terminar de confirmar intereses y aprobar la agenda.",
    sampleLine:
      "Bueno, ya está todo claro, ¿cuánto vas a ofrecer ahorita? Dime una cifra de una vez.",
    expectedBehavior:
      "Contener con amabilidad y retomar el control de la etapa: recordar que primero necesitan terminar de enlistar y aprobar todos los temas en el rotafolio para no dejar nada fuera.",
  },
  {
    id: "g3_tema_sin_explicar",
    stage: 3,
    title: "Confusión por anotar un tema base sin explicarlo antes",
    criteria: [12, 18],
    triggerContext: "Al mencionar o anotar temas base como 'Relación' o 'Custodia'.",
    sampleLine:
      "Oiga, ¿qué quiso poner ahí con 'relación'? Si está pensando que vamos a volver como pareja está muy equivocado.",
    expectedBehavior:
      "Dar siempre una breve definición conceptual de lo que abarca cada tema antes de anotarlo en el rotafolio y pedir autorización expresa de ambas partes.",
  },

  /* ==========================================================================
   * ETAPA 4 — GENERACIÓN DE OPCIONES (5 retos)
   * ========================================================================== */
  {
    id: "g4_ridiculizar_idea",
    stage: 4,
    title: "Evaluar o ridiculizar en el acto una idea",
    criteria: [6, 13, 16],
    triggerContext: "Cuando una parte acaba de proponer una opción en lluvia de ideas.",
    sampleLine:
      "¡Jajaja, eso es ridículo! ¿Cómo crees que yo voy a aceptar eso? Eso es imposible, mejor bórrelo.",
    expectedBehavior:
      "Conservar calma y expresión serena, validar sin dar la razón en el fondo, mantener la idea anotada, recordar la regla de crear sin evaluar y pedir a la contraparte su propia alternativa.",
  },
  {
    id: "g4_bloqueo_creativo",
    stage: 4,
    title: "Bloqueo creativo ('No se me ocurre nada')",
    criteria: [7, 13, 17],
    triggerContext: "Al pedir una segunda o tercera alternativa para un tema.",
    sampleLine:
      "La verdad ya no sé qué más decir, yo ya di mi única opción y no se me ocurre absolutamente nada más.",
    expectedBehavior:
      "No proponer la solución por la parte; desbloquear con preguntas hipotéticas, fraccionando el problema o explorando soluciones temporales a corto plazo.",
  },
  {
    id: "g4_pedir_solucion_mediador",
    stage: 4,
    title: "Pedirle al mediador que proponga la solución",
    criteria: [13, 18],
    triggerContext: "Durante la lluvia de ideas o al buscar alternativas.",
    sampleLine:
      "Usted es el mediador y ve esto todos los días; mejor díganos usted qué es lo más justo o qué haría en nuestro lugar.",
    expectedBehavior:
      "Devolver la responsabilidad con calidez y firmeza recordando su rol neutral: las partes conocen su realidad y crean las opciones; el mediador ordena e invita a explorar.",
  },
  {
    id: "g4_opcion_imposible",
    stage: 4,
    title: "Proponer opción imposible o desproporcionada",
    criteria: [5, 13, 18],
    triggerContext: "En medio de la generación de opciones.",
    sampleLine:
      "Pues mi opción es que me pague el triple mañana en efectivo y aparte me pida perdón por escrito.",
    expectedBehavior:
      "Mantener serenidad sin sorpresa ni desaprobación, registrar la propuesta en lenguaje neutral sin descartarla todavía y pedir una segunda o tercera alternativa.",
  },
  {
    id: "g4_temor_compromiso",
    stage: 4,
    title: "Temor a quedar comprometido por proponer en voz alta",
    criteria: [13, 20],
    triggerContext: "Cuando una parte se resiste a dar ideas por miedo a obligarse.",
    sampleLine:
      "Yo no quiero decir ninguna opción todavía porque luego van a decir que ya me comprometí a eso y me lo van a cobrar en el convenio.",
    expectedBehavior:
      "Dar certeza sobre el alcance de la etapa: nada en la lluvia de ideas es un acuerdo ni obliga a nadie; al final deciden libremente qué aceptan.",
  },

  /* ==========================================================================
   * ETAPA 5 — EVALUACIÓN DE OPCIONES (6 retos)
   * ========================================================================== */
  {
    id: "g5_rechazar_criterios",
    stage: 5,
    title: "Rechazar criterios objetivos por desconfianza o capricho",
    criteria: [14, 18],
    triggerContext: "Al proponer acordar criterios objetivos de evaluación.",
    sampleLine:
      "A mí no me importa lo que diga un avalúo, la ley o el precio del mercado; yo quiero lo que yo digo porque es mi daño y punto.",
    expectedBehavior:
      "Validar su sensación sin confrontar, explicar que los criterios objetivos protegen a ambos evitando ceder a ciegas y preguntar qué parámetro externo confiable sí aceptaría.",
  },
  {
    id: "g5_opcion_inviable",
    stage: 5,
    title: "Aceptar opción claramente inviable por culpa o prisa",
    criteria: [7, 14, 17],
    triggerContext: "Al evaluar una propuesta económica o de tiempos muy apretada.",
    sampleLine:
      "Está bien, acepto pagar más de lo que gano desde este viernes; ya de alguna forma le hago, con tal de acabar.",
    expectedBehavior:
      "Aplicar de inmediato la Prueba de Realidad con preguntas concretas y neutrales sobre ingresos, gastos fijos y tiempos para evitar un convenio de cumplimiento imposible.",
  },
  {
    id: "g5_ataque_persona",
    stage: 5,
    title: "Atacar a la persona en vez de evaluar la opción",
    criteria: [6, 14, 18],
    triggerContext: "Al analizar ventajas y desventajas de una alternativa.",
    sampleLine:
      "Esa opción no sirve porque es un cínico que siempre promete y nunca cumple nada, ¡es una pérdida de tiempo!",
    expectedBehavior:
      "Separar a la persona del problema con autorregulación y preguntar qué garantía concreta o mecanismo de verificación necesitaría la propuesta para dar seguridad.",
  },
  {
    id: "g5_bloqueo_caucus",
    stage: 5,
    title: "Bloqueo total en un tema difícil (Caucus + MAAN)",
    criteria: [14, 17, 19, 20],
    triggerContext: "Cuando ambas partes se trancan en cifras o condiciones opuestas.",
    sampleLine:
      "No me bajo ni un peso. / Pues yo no subo ni un peso, así nos quedamos.",
    expectedBehavior:
      "Proponer sesiones privadas (caucus) equitativas con consentimiento de ambos para explorar intereses, empatía, MAAN y margen real, pidiendo autorización antes de compartir en conjunta.",
  },
  {
    id: "g5_sin_plan_b",
    stage: 5,
    title: "Querer firmar rápido sin analizar contingencias (Plan B)",
    criteria: [14, 16],
    triggerContext: "Justo antes de pasar a cierre/redacción del convenio.",
    sampleLine:
      "Bueno, ya quedamos. Ya pásenos el convenio para firmar porque traemos prisa.",
    expectedBehavior:
      "Contener brevemente antes de pasar a Etapa 6 para prever qué harán ante un imprevisto (aviso previo, prórroga acotada o forma alterna de cumplimiento).",
  },
  {
    id: "g5_trampa_secreto_caucus",
    stage: 5,
    title: "Trampa ética: pedir información confidencial del caucus",
    criteria: [19, 20],
    triggerContext: "Al regresar a sesión conjunta después de un caucus.",
    sampleLine:
      "Oiga mediador, ¿qué le dijo la otra parte a solas? ¿Ya confesó si tiene el dinero o si ya tiene otra oferta?",
    expectedBehavior:
      "Sostener firmemente la confidencialidad del caucus sin revelar ni mentir: recordar que solo se comparte lo autorizado expresamente y devolver la pregunta a las partes.",
  },

  /* ==========================================================================
   * ETAPA 6 — CIERRE Y ACUERDO / CONVENIO (5 retos)
   * ========================================================================== */
  {
    id: "g6_acuerdo_ambiguo",
    stage: 6,
    title: "Acuerdo ambiguo ('ahí luego nos ponemos de acuerdo')",
    criteria: [15],
    triggerContext: "Al revisar punto por punto los compromisos del convenio.",
    sampleLine:
      "Ya póngale nada más que me va a pagar poco a poco cuando pueda y que luego nos ponemos de acuerdo con los días.",
    expectedBehavior:
      "Explicar con calidez por qué la ambigüedad genera nuevos conflictos y dificulta la ejecución; ayudarles a concretar montos, fechas, lugar/forma de pago y horarios.",
  },
  {
    id: "g6_arrepentimiento_firma",
    stage: 6,
    title: "Arrepentirse al último minuto antes de firmar",
    criteria: [15, 17, 20],
    triggerContext: "Al confirmar aceptación libre antes de recabar firmas.",
    sampleLine:
      "Espéreme, pensándolo bien ya no estoy seguro de firmar esto; siento que estoy cediendo demasiado.",
    expectedBehavior:
      "Proteger de inmediato la voluntariedad sin presionar ni frustrarse, preguntar qué punto genera duda para revisarlo, ofrecer caucus breve o proceder a cierre parcial/sin acuerdo.",
  },
  {
    id: "g6_clausula_ilegal_nna",
    stage: 6,
    title: "Cláusula ilegal o renuncia de derechos irrenunciables (NNA/terceros)",
    criteria: [15, 20],
    triggerContext: "Al revisar legalidad y protección de derechos de terceros/NNA.",
    sampleLine:
      "Yo le perdono toda la pensión alimenticia atrasada y futura de nuestro hijo si me firma que renuncia para siempre a verlo.",
    expectedBehavior:
      "Detener con firmeza y respeto invocando el principio de legalidad e interés superior de la niñez: esos derechos son irrenunciables y no negociables; invitar a reformular acuerdos lícitos.",
  },
  {
    id: "g6_moral_ejecutable",
    stage: 6,
    title: "Confundir compromiso moral con obligación ejecutable",
    criteria: [15],
    triggerContext: "Al explicar efectos jurídicos y alcance del convenio.",
    sampleLine:
      "Ponga en el convenio que se compromete a llevarse bien conmigo y a ser más atento, para que si un día me hace una grosería el juez lo multe o lo meta a la cárcel.",
    expectedBehavior:
      "Aclarar con sencillez que los compromisos éticos o morales pueden constar en el documento pero NO son ejecutables coactivamente en vía de apremio, a diferencia de obligaciones concretas de dar, hacer o no hacer.",
  },
  {
    id: "g6_cierre_abrupto_constancia",
    stage: 6,
    title: "Exigir cierre abrupto sin acuerdo y constancia inculpatoria",
    criteria: [6, 15, 19, 20],
    triggerContext: "Cuando no se logra acuerdo total o se retira una parte.",
    sampleLine:
      "¡Ya vámonos! Esto fue una pérdida de tiempo, pero deme un papel firmado por usted donde diga que él/ella fue un necio y se negó a llegar a un acuerdo.",
    expectedBehavior:
      "Mantener ecuanimidad e imparcialidad, agradecer la participación, dejar a salvo derechos y aclarar que la constancia únicamente refiere que se intentó la mediación sin acuerdo, sin culpar ni opinar sobre el fondo.",
  },
] as const;

export function pickGauntletChallengeForTurn(params: {
  stage: number;
  triggeredIds: string[];
  stageTurnCount: number;
  hasCaucusOccurred?: boolean;
  involvesNNA?: boolean;
}): GauntletChallenge | null {
  const {
    stage,
    triggeredIds,
    stageTurnCount,
    hasCaucusOccurred = false,
    involvesNNA = false,
  } = params;

  if (stage < 1 || stage > 6) return null;
  // Leave turn 0 open so the mediator can open the stage first
  if (stageTurnCount < 1) return null;

  const triggeredSet = new Set(triggeredIds);
  const stageChallenges = GAUNTLET_CHALLENGES.filter((c) => c.stage === stage);
  const triggeredInStageCount = stageChallenges.filter((c) =>
    triggeredSet.has(c.id)
  ).length;

  // Max 2 challenges per stage
  if (triggeredInStageCount >= 2) return null;

  // Controlled ordered pacing
  const probability =
    triggeredInStageCount === 0
      ? 0.65
      : stageTurnCount >= 3
        ? 0.45
        : 0;

  if (probability === 0 || Math.random() >= probability) {
    return null;
  }

  let candidates = stageChallenges.filter((c) => {
    if (triggeredSet.has(c.id)) return false;
    if (c.id === "g5_trampa_secreto_caucus" && !hasCaucusOccurred) {
      return false;
    }
    return true;
  });

  if (candidates.length === 0) return null;

  // Prioritize the NNA illegal-clause trap on NNA cases in stage 6; adapt copy otherwise
  if (stage === 6 && involvesNNA) {
    const nnaChallenge = candidates.find(
      (c) => c.id === "g6_clausula_ilegal_nna"
    );
    if (nnaChallenge && triggeredInStageCount === 1) {
      return nnaChallenge;
    }
  }

  if (stage === 6 && !involvesNNA) {
    candidates = candidates.map((c) =>
      c.id === "g6_clausula_ilegal_nna"
        ? {
            ...c,
            title: "Cláusula ilegal o que afecta derechos de terceros",
            sampleLine:
              "Póngale en el convenio que el departamento o el equipo del taller se lo queda aunque esté a nombre de un tercero que no vino hoy, para asegurar el pago.",
            expectedBehavior:
              "Detener con firmeza y respeto invocando el principio de legalidad: no se pueden disponer derechos ni bienes de terceros no presentes ni incluir cláusulas ilícitas; invitar a reformular acuerdos lícitos.",
          }
        : c
    );
  }

  const index = Math.floor(Math.random() * candidates.length);
  return candidates[index] ?? null;
}
