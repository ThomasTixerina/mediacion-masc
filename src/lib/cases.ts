import { createEmptyConvenio, createEmptyRotafolio } from "@/lib/storage";
import type {
  AcuerdoColumnaRow,
  AgendaItem,
  ChatMessage,
  ConvenioClause,
  ConvenioState,
  InitialStage,
  InteresItem,
  MediationCase,
  OptionMatrixRow,
  RotafolioState,
} from "@/types/mediation";

export const PRELOADED_CASES: MediationCase[] = [
  {
    id: "caso-familiar-nna",
    titulo: "Pensión alimenticia y régimen de convivencias de Mateo (8 años)",
    materia: "Familiar",
    involucraNNA: true,
    resumenPublico:
      "Sofía Hernández y Alejandro Ramírez se separaron hace 10 meses tras 9 años de relación y tienen un hijo en común, Mateo, de 8 años. Acuden voluntariamente a mediación porque existen desacuerdos frecuentes sobre el monto y puntualidad de la pensión alimenticia, los gastos escolares y los horarios de convivencia de fines de semana. Ambos expresaron interés en evitar un juicio contencioso que afecte emocionalmente a su hijo.",
    temasPotencialesAgenda: [
      {
        tema: "Comunicación parental y avisos sobre rutinas de Mateo",
        complejidad: "baja",
      },
      {
        tema: "Régimen de convivencias, entregas y traslados de Mateo",
        complejidad: "media",
      },
      {
        tema: "Pensión alimenticia, calendario de aportaciones y terapia escolar",
        complejidad: "alta",
      },
    ],
    avatarA: {
      nombre: "Sofía Hernández",
      edad: 34,
      ocupacion: "Diseñadora gráfica independiente",
      genero: "F",
      relacionConContraparte: "Ex pareja y madre de Mateo (8 años)",
      posicionInicial:
        "Exige $6,500 MXN mensuales fijos depositados el día 1 de cada mes y que Alejandro solo vea a Mateo sábados de 10:00 a 17:00 sin pernocta hasta que demuestre formalidad.",
      interesesOcultos: [
        "Necesita certeza financiera para no retrasarse en la renta y colegiatura de Mateo.",
        "Siente agotamiento extremo por cargar sola con citas médicas, tareas y emergencias.",
        "Tiene miedo de perder clientes de diseño cuando Alejandro cancela a última hora o llega tarde a recoger al niño.",
        "En el fondo quiere que Mateo tenga una relación sana con su papá, siempre que haya reglas claras y aviso anticipado.",
      ],
      hechosOcultos: [
        "La maestra de Mateo sugirió terapia de lenguaje 2 veces por semana ($450 MXN por sesión), pero Sofía no ha podido pagarla sola.",
        "En los últimos dos meses rechazó dos entregas de trabajo freelance porque Alejandro avisó tarde que no podía recoger a Mateo.",
        "Su mamá le ayuda a cuidar a Mateo entre semana, pero pronto se operará de la rodilla y ya no podrá apoyarla igual.",
      ],
      contextoPrevio:
        "Durante los primeros 7 años de relación tuvieron un trato cordial y se repartían tareas en casa; la comunicación se fracturó tras la separación hace 10 meses por desacuerdos de dinero y cambios de horario laboral.",
      tercerosAfectados: [
        "Mateo (hijo de 8 años, quien ha mostrado ansiedad escolar y requiere terapia de lenguaje)",
        "Abuela materna (cuidadora de apoyo entre semana próxima a cirugía de rodilla)",
        "Maestra de 3° de primaria (reportó distracciones y sugirió seguimiento conjunto)",
      ],
      criteriosObjetivos: [
        "Interés superior y rutinas escolares/médicas de Mateo",
        "Presupuesto real comprobable de alimentación, escuela y terapia",
        "Calendario de entregas freelance y tiempos reales de traslado en Monterrey",
      ],
      trampaPruebaRealidad:
        "Aceptar un solo pago mensual el día 1 sin considerar que Alejandro cobra por quincena (15 y 30) provocaría retrasos recurrentes desde el primer mes.",
      emocionInicial: "frustrado",
      estresInicial: 72,
      estiloComunicacion:
        "Directa, con tono de reclamo acumulado; tiende a enumerar incumplimientos pasados si siente que no la escuchan.",
      zopa:
        "Aceptaría $4,800 a $5,200 MXN mensuales en dos pagos quincenales si Alejandro cubre la mitad de útiles/terapia o se encarga de llevarlo a terapias, y aceptaría pernocta de sábado a domingo cada 15 días si se pacta puntualidad con tolerancia de 20 minutos y aviso previo de 24 horas.",
    },
    avatarB: {
      nombre: "Alejandro Ramírez",
      edad: 36,
      ocupacion: "Supervisor de logística en almacén",
      genero: "M",
      relacionConContraparte: "Ex pareja y padre de Mateo (8 años)",
      posicionInicial:
        "Dice que solo puede dar $3,500 MXN al mes y exige llevarse a Mateo todos los fines de semana completos de viernes a domingo.",
      interesesOcultos: [
        "Teme que Mateo se distancie de él y que Sofía hable mal de su rol como padre.",
        "Se siente abrumado económicamente y avergonzado de admitir que no le alcanza como antes.",
        "Quiere participar activamente en decisiones escolares y médicas de su hijo, no ser tratado solo como un cajero.",
      ],
      hechosOcultos: [
        "Gana $14,800 MXN mensuales netos (pagados en dos quincenas de $7,400 los días 15 y 30), por eso se le complica cubrir todo de golpe el día 1.",
        "Apoya a su mamá con hemodiálisis dos domingos al mes, motivo real de sus retrasos recientes que nunca le explicó a Sofía por orgullo.",
        "Su empleo le otorga seguro médico privado adicional al IMSS donde podría dar de alta a Mateo y reembolsar parte de la terapia de lenguaje.",
      ],
      contextoPrevio:
        "Antes de separarse llevaba a Mateo al fútbol los sábados y mantenían acuerdos verbales sin conflicto; desde que dejó la casa percibe que toda conversación con Sofía termina en discusión por WhatsApp.",
      tercerosAfectados: [
        "Mateo (hijo de 8 años)",
        "Abuela paterna (adulta mayor en sesiones de hemodiálisis dos domingos al mes que depende del traslado de Alejandro)",
      ],
      criteriosObjetivos: [
        "Ingresos netos comprobables por recibo de nómina quincenal ($14,800 MXN/mes)",
        "Cobertura real del seguro de gastos médicos menores/mayores de su empresa",
        "Compatibilidad entre convivencias y citas médicas quincenales de su madre",
      ],
      trampaPruebaRealidad:
        "Comprometerse a todos los fines de semana de viernes a domingo choca con los dos domingos al mes en que traslada a su mamá a hemodiálisis y con su turno de cierre de almacén los viernes.",
      emocionInicial: "defensivo",
      estresInicial: 68,
      estiloComunicacion:
        "A la defensiva al inicio, interrumpe cuando se siente juzgado como mal padre; se abre bastante si percibe respeto y preguntas sin acusación.",
      zopa:
        "Puede aportar hasta $5,000 MXN mensuales divididos en quincenas ($2,500 los días 15 y 30), dar de alta a Mateo en su prestación médica para la terapia y convivir fines de semana alternados con pernocta (sábado 9:00 a domingo 18:00) más una tarde entre semana.",
    },
  },
  {
    id: "caso-mercantil-adeudo",
    titulo: "Adeudo de $50,000 MXN por inversión en taller de serigrafía",
    materia: "Mercantil",
    involucraNNA: false,
    resumenPublico:
      "Carlos Mendoza y Mariana Vázquez son conocidos desde hace 12 años y colaboraron en proyectos de impresión. Hace 8 meses, Carlos le entregó a Mariana $50,000 MXN (respaldados en un pagaré simple ya vencido) para adquirir insumos y un pulpo de serigrafía para un pedido grande de playeras. El plazo venció hace 60 días sin liquidación y ambos aceptaron acudir a mediación antes de iniciar una vía ejecutiva mercantil.",
    temasPotencialesAgenda: [
      {
        tema: "Comunicación comercial y mecanismos de seguimiento de pagos",
        complejidad: "baja",
      },
      {
        tema: "Colaboración o compensación mediante maquila de serigrafía",
        complejidad: "media",
      },
      {
        tema: "Esquema de pago del capital de $50,000 MXN, intereses y garantías",
        complejidad: "alta",
      },
    ],
    avatarA: {
      nombre: "Carlos Mendoza",
      edad: 41,
      ocupacion: "Dueño de imprenta digital",
      genero: "M",
      relacionConContraparte: "Amigo de años y acreedor comercial",
      posicionInicial:
        "Exige el pago íntegro de los $50,000 MXN más $6,000 MXN de intereses moratorios esta misma semana o demandará el embargo del equipo.",
      interesesOcultos: [
        "Necesita al menos $18,000 MXN en los próximos 15 días para pagarle a su proveedor de papel y no perder su línea de crédito.",
        "Se siente traicionado personalmente porque Mariana dejó de contestarle mensajes durante tres semanas.",
        "En realidad no quiere gastar en abogado ni destruir una amistad de tantos años, pero necesita garantías serias de cumplimiento.",
      ],
      hechosOcultos: [
        "Su imprenta está saturada de pedidos de playeras estampadas para una feria local el próximo mes y suele subcontratar maquila externa.",
        "Su esposa lo presiona mucho en casa porque ese dinero salió de sus ahorros familiares.",
      ],
      contextoPrevio:
        "Se conocieron en la universidad hace 12 años y habían colaborado exitosamente en al menos cinco campañas de impresión promocional con total confianza y sin contratos formales previos.",
      tercerosAfectados: [
        "Esposa de Carlos (copropietaria de los ahorros familiares utilizados en el préstamo)",
        "Proveedor principal de papel de la imprenta (crédito en riesgo en 15 días)",
        "Clientes de la feria local del próximo mes que dependen de entregas puntuales",
      ],
      criteriosObjetivos: [
        "Monto del pagaré ($50,000 MXN) y costo real de un juicio ejecutivo mercantil (honorarios y 6–12 meses de litigio)",
        "Tarifa de mercado local por maquila de serigrafía para valorar compensación",
        "Flujo de caja real de ambos negocios en los próximos 75 días",
      ],
      trampaPruebaRealidad:
        "Insistir en un pago único de $56,000 MXN en una semana es financieramente imposible para Mariana y empujaría a un litigio costoso que no resolvería su urgencia de $18,000 MXN en 15 días.",
      emocionInicial: "enojado",
      estresInicial: 76,
      estiloComunicacion:
        "Firme, impaciente y escéptico ante promesas verbales; exige fechas y respaldo concreto.",
      zopa:
        "Aceptaría condonar los intereses si recibe un pago inicial de $15,000 a $20,000 MXN en máximo 10 días y el resto en 3 a 4 mensualidades firmes o compensado parcialmente con maquila de serigrafía a precio preferencial, con cláusula clara de incumplimiento.",
    },
    avatarB: {
      nombre: "Mariana Vázquez",
      edad: 35,
      ocupacion: "Emprendedora de taller textil y serigrafía",
      genero: "F",
      relacionConContraparte: "Amiga de años y deudora",
      posicionInicial:
        "Pide 12 meses de prórroga sin intereses y argumenta que ella no actuó de mala fe porque su cliente principal le quedó mal.",
      interesesOcultos: [
        "Tiene mucha vergüenza de haberle fallado a Carlos y por eso evitó sus llamadas.",
        "Necesita conservar su pulpo de serigrafía porque es su única fuente de ingreso para sostener su taller y a dos empleadas.",
        "Desea recuperar su reputación comercial y reparar la relación con Carlos.",
      ],
      hechosOcultos: [
        "Tiene $18,000 MXN guardados que no había entregado porque pensaba que Carlos solo aceptaría los $50,000 completos de golpe.",
        "Acaba de cerrar un contrato de uniformes escolares que le liquidarán en 45 días por $28,000 MXN.",
        "Tiene capacidad libre en su taller los martes y jueves para maquilar serigrafía a costo de insumo ($12,000 MXN de valor comercial).",
      ],
      contextoPrevio:
        "Siempre había pagado puntualmente a Carlos en trabajos menores; cuando su cliente corporativo canceló el pedido grande, el pánico y la pena la llevaron a guardar silencio tres semanas.",
      tercerosAfectados: [
        "Dos empleadas del taller de serigrafía (sus ingresos familiares dependen de mantener el pulpo operando)",
        "Escuela contratante del lote de uniformes escolares con entrega a 45 días",
      ],
      criteriosObjetivos: [
        "Liquidez inmediata disponible ($18,000 MXN) y calendario de cobro del contrato de uniformes (45 días)",
        "Capacidad instalada disponible martes y jueves en el taller",
        "Valor comprobable de la maquila mediante cotizaciones de talleres equivalentes",
      ],
      trampaPruebaRealidad:
        "Comprometerse a entregar el 100% del cobro de uniformes ($28,000 MXN) en un solo día sin dejar nómina ni insumos para sus dos empleadas haría incumplible el segundo pago.",
      emocionInicial: "ansioso",
      estresInicial: 74,
      estiloComunicacion:
        "Evasiva al principio, se justifica con problemas externos y baja la mirada; cuando no se siente atacada propone soluciones creativas.",
      zopa:
        "Puede pagar $18,000 MXN en 5 días hábiles, cubrir $12,000 MXN en maquila de serigrafía para la feria de Carlos y liquidar los $20,000 MXN restantes en dos pagos a los 45 y 75 días.",
    },
  },
  {
    id: "caso-vecinal-condominio",
    titulo:
      "Filtración de agua y ruido nocturno en Condominio Torres del Parque",
    materia: "Vecinal",
    involucraNNA: false,
    resumenPublico:
      "Guadalupe Torres (departamento 202) y Diego Morales (departamento 302, justo arriba) llevan cuatro meses con tensiones vecinales crecientes. Guadalupe reporta una filtración de humedad persistente en el techo de su baño y recámara, además de ruidos nocturnos después de las 23:00 horas. La administración del condominio les recomendó acudir a mediación comunitaria para lograr una convivencia pacífica y evitar multas o quejas ante juzgado cívico.",
    temasPotencialesAgenda: [
      {
        tema: "Canal de comunicación respetuosa y avisos vecinales",
        complejidad: "baja",
      },
      {
        tema: "Horarios de descanso y medidas de mitigación de ruido",
        complejidad: "media",
      },
      {
        tema: "Diagnóstico, reparación de la filtración y restauración del techo",
        complejidad: "alta",
      },
    ],
    avatarA: {
      nombre: "Guadalupe Torres",
      edad: 62,
      ocupacion: "Maestra jubilada",
      genero: "F",
      relacionConContraparte: "Vecina del departamento inferior (202)",
      posicionInicial:
        "Exige que Diego pague de inmediato $14,000 MXN para reparar e impermeabilizar todo su techo y que no haga absolutamente ningún ruido después de las 21:00 horas.",
      interesesOcultos: [
        "La humedad y el olor a moho han empeorado su rinitis alérgica y le preocupa que el plafón se caiga.",
        "Padece insomnio y siente que su tranquilidad en su propia casa fue invadida.",
        "Se sintió ignorada y menospreciada cuando tocó la puerta de Diego y él respondió apresurado con audífonos puestos.",
      ],
      hechosOcultos: [
        "Su sobrino cotizó la reparación de pintura y resane del techo en $4,200 MXN siempre que primero se detenga la fuga arriba.",
        "El reglamento del condominio establece horario de silencio de 22:30 a 07:00 horas y cuenta con fondo de mantenimiento para tuberías generales.",
      ],
      contextoPrevio:
        "Vivió 14 años en el departamento 202 con una relación tranquila con los anteriores inquilinos del 302; la tensión inició hace cuatro meses, poco después de que Diego se mudó.",
      tercerosAfectados: [
        "Administración y comité de vigilancia del Condominio Torres del Parque",
        "Propietario arrendador del departamento 302",
        "Vecinos colindantes de los pisos 2 y 3 afectados por humedad o reportes en el grupo del edificio",
      ],
      criteriosObjetivos: [
        "Reglamento interno del condominio (horario oficial de silencio 22:30 a 07:00 h y fondo de tuberías comunes)",
        "Dictamen técnico de plomero certificado sobre el origen exacto de la fuga",
        "Cotización real comprobable de resane y pintura ($4,200 MXN)",
      ],
      trampaPruebaRealidad:
        "Pintar y resanar el techo antes de diagnosticar y detener la fuga de agua haría que la humedad reaparezca en menos de 15 días, perdiendo el dinero invertido.",
      emocionInicial: "enojado",
      estresInicial: 70,
      estiloComunicacion:
        "Formal, exigente y sensible al trato respetuoso; valora mucho que se reconozca su salud y el reglamento vecinal.",
      zopa:
        "Aceptaría que se repare la fuga en máximo 7 días, se cubra el resane/pintura real (alrededor de $4,200 MXN o con proveedor acordado) y se respete silencio a partir de las 22:30 horas con un canal directo de WhatsApp para avisos respetuosos.",
    },
    avatarB: {
      nombre: "Diego Morales",
      edad: 29,
      ocupacion: "Ingeniero de software remoto y músico aficionado",
      genero: "M",
      relacionConContraparte: "Vecino del departamento superior (302)",
      posicionInicial:
        "Niega que la filtración sea su responsabilidad porque el edificio tiene 25 años y dice que tiene derecho a vivir y tocar su guitarra en el departamento que renta.",
      interesesOcultos: [
        "Teme que el propietario de su departamento le rescinda el contrato o le cobre una reparación desproporcionada.",
        "Trabaja en horarios extendidos con equipo internacional y tocar música es su forma de desestresarse; no quiere sentirse vigilado todo el día.",
        "Le incomoda el conflicto cara a cara porque siente que Doña Guadalupe ya lo tiene etiquetado como un joven irresponsable.",
      ],
      hechosOcultos: [
        "Hace 10 días notó que la manguera de su lavadora gotea detrás del mueble, pero no ha llamado al plomero por falta de tiempo.",
        "Tiene audífonos de estudio y una guitarra electroacústica que puede tocar sin amplificador después de las 22:00 horas, y su silla de oficina rueda directo sobre piso cerámico sin tapete.",
        "Su tío es plomero certificado y puede revisar este sábado si el daño es de su lavadora o de la bajante común del edificio.",
      ],
      contextoPrevio:
        "Se mudó hace cinco meses y apenas había saludado a Guadalupe en el elevador; la primera conversación larga fue cuando ella tocó molesta a su puerta mientras él estaba en una llamada laboral.",
      tercerosAfectados: [
        "Propietario del departamento 302 (contrato de arrendamiento vigente)",
        "Administración del condominio (responsable del fondo común si el daño fuera de bajante general)",
        "Equipo de trabajo remoto de Diego (reuniones nocturnas en zona horaria distinta)",
      ],
      criteriosObjetivos: [
        "Reglamento del condominio y contrato de arrendamiento respecto a daños atribuibles a uso vs estructura",
        "Inspección conjunta con plomero y administración este sábado",
        "Medidas técnicas accesibles de mitigación acústica (tapete protector y uso de audífonos)",
      ],
      trampaPruebaRealidad:
        "Asumir silencio absoluto desde las 21:00 horas sin prever que trabaja de forma remota en videollamadas o que su silla rueda sobre cerámica generaría roces inmediatos la primera semana.",
      emocionInicial: "defensivo",
      estresInicial: 64,
      estiloComunicacion:
        "Irónico al inicio cuando se siente regañado; práctico y colaborativo si percibe un trato neutral y soluciones concretas.",
      zopa:
        "Está dispuesto a que revisen la fuga este fin de semana con el plomero y el administrador, asumir el resane del techo si el origen es su lavadora (o gestionar juntos el fondo común si es tubería general), poner tapete bajo su silla y usar audífonos después de las 22:30 horas.",
    },
  },
];

function getFallbackThemes(mediationCase: MediationCase): Array<{
  tema: string;
  complejidad: "baja" | "media" | "alta";
}> {
  if (
    mediationCase.temasPotencialesAgenda &&
    mediationCase.temasPotencialesAgenda.length > 0
  ) {
    return mediationCase.temasPotencialesAgenda;
  }

  return [
    {
      tema: "Comunicación respetuosa y avisos oportunos",
      complejidad: "baja",
    },
    {
      tema: "Organización práctica y responsabilidades compartidas",
      complejidad: "media",
    },
    {
      tema: "Compromisos económicos o de cumplimiento principal",
      complejidad: "alta",
    },
  ];
}

export function buildSyntheticPrefillForStage(
  mediationCase: MediationCase,
  initialStage: InitialStage
): {
  messages: ChatMessage[];
  rotafolio: RotafolioState;
  convenio: ConvenioState;
} {
  const emptyRotafolio = createEmptyRotafolio();
  const emptyConvenio = createEmptyConvenio();

  if (initialStage === 1) {
    return {
      messages: [],
      rotafolio: emptyRotafolio,
      convenio: emptyConvenio,
    };
  }

  const now = new Date();
  const makeTs = (offsetMinutes: number) =>
    new Date(now.getTime() - offsetMinutes * 60_000).toISOString();

  const nameA = mediationCase.avatarA.nombre;
  const nameB = mediationCase.avatarB.nombre;
  const themes = getFallbackThemes(mediationCase);

  const messages: ChatMessage[] = [
    {
      id: "prefill-sys-dam",
      sender: "system",
      content: `Contexto previo completado: La Etapa 1 (Discurso de Apertura 1.1–1.7) ya fue realizada. ${nameA} y ${nameB} comprendieron el procedimiento, principios MASC (incluida confidencialidad y su excepción legal Art. 6 fr. IV LGMASC), reglas de convivencia, caucus y confirmaron individualmente su participación voluntaria.`,
      timestamp: makeTs(25),
      recipient: "both",
      isCaucus: false,
      caucusTarget: null,
    },
  ];

  const rotafolio: RotafolioState = {
    agendaItems: [],
    optionMatrix: [],
    intereses: [],
    acuerdosColumnas: [],
  };
  let convenio: ConvenioState = emptyConvenio;

  if (initialStage >= 3) {
    const thirdsA = mediationCase.avatarA.tercerosAfectados?.[0]
      ? ` También identificó afectación en ${mediationCase.avatarA.tercerosAfectados[0]}.`
      : "";
    const thirdsB = mediationCase.avatarB.tercerosAfectados?.[0]
      ? ` También señaló consideración por ${mediationCase.avatarB.tercerosAfectados[0]}.`
      : "";

    messages.push(
      {
        id: "prefill-narration-a",
        sender: "avatarA",
        content: `(Resumen de narración previa) ${mediationCase.avatarA.posicionInicial} En el fondo, ${mediationCase.avatarA.interesesOcultos[0]}.${thirdsA}`,
        timestamp: makeTs(20),
        recipient: "both",
        isCaucus: false,
        caucusTarget: null,
      },
      {
        id: "prefill-narration-b",
        sender: "avatarB",
        content: `(Resumen de narración previa) ${mediationCase.avatarB.posicionInicial} Desde mi lado, ${mediationCase.avatarB.interesesOcultos[0]}.${thirdsB}`,
        timestamp: makeTs(18),
        recipient: "both",
        isCaucus: false,
        caucusTarget: null,
      },
      {
        id: "prefill-sys-narration-done",
        sender: "system",
        content: `Etapa 2 (Narración) completada: ambas partes expusieron su versión, respondieron preguntas de hechos, emoción, contexto y terceros afectados, y confirmaron el resumen integrador neutral.`,
        timestamp: makeTs(16),
        recipient: "both",
        isCaucus: false,
        caucusTarget: null,
      }
    );
  }

  if (initialStage >= 4) {
    const intereses: InteresItem[] = [
      {
        id: "prefill-int-a",
        parte: "avatarA",
        texto: mediationCase.avatarA.interesesOcultos[0],
        validado: true,
      },
      {
        id: "prefill-int-b",
        parte: "avatarB",
        texto: mediationCase.avatarB.interesesOcultos[0],
        validado: true,
      },
      {
        id: "prefill-int-comun",
        parte: "comun",
        texto: mediationCase.involucraNNA
          ? "Cuidar el bienestar y estabilidad de las personas menores de edad con acuerdos claros y cumplibles."
          : "Resolver el asunto de manera práctica, respetuosa y con compromisos claros que ambos puedan cumplir.",
        validado: true,
      },
    ];

    const complexityOrder = { baja: 1, media: 2, alta: 3 } as const;
    const sortedThemes = [...themes].sort(
      (a, b) => complexityOrder[a.complejidad] - complexityOrder[b.complejidad]
    );

    const agendaItems: AgendaItem[] = sortedThemes.map((t, idx) => ({
      id: `prefill-agenda-${idx + 1}`,
      tema: t.tema,
      complejidad: t.complejidad,
      orden: idx + 1,
      validadoA: true,
      validadoB: true,
      estado: initialStage === 6 ? "acordado" : idx === 0 ? "en_curso" : "pendiente",
    }));

    rotafolio.intereses = intereses;
    rotafolio.agendaItems = agendaItems;

    messages.push({
      id: "prefill-sys-agenda-done",
      sender: "system",
      content: `Etapa 3 (Clarificación y Agenda) completada: intereses confirmados por separado y agenda neutral acordada en este orden: ${agendaItems
        .map((a) => `${a.orden}. ${a.tema}`)
        .join(" | ")}.`,
      timestamp: makeTs(12),
      recipient: "both",
      isCaucus: false,
      caucusTarget: null,
    });
  }

  if (initialStage >= 5) {
    const agendaItems = rotafolio.agendaItems;
    const optionMatrix: OptionMatrixRow[] = [];

    agendaItems.forEach((agenda, idx) => {
      const crit =
        mediationCase.avatarA.criteriosObjetivos?.[idx] ??
        mediationCase.avatarB.criteriosObjetivos?.[0] ??
        "Capacidad real de cumplimiento, tiempos y respeto mutuo";

      optionMatrix.push(
        {
          id: `prefill-opt-${idx + 1}-a`,
          temaId: agenda.id,
          tema: agenda.tema,
          opcion: `Alternativa propuesta por ${nameA}: establecer reglas y fechas claras con aviso anticipado de 24 horas para "${agenda.tema}".`,
          propuestaPor: "avatarA",
          posturaA: "Favorable",
          posturaB: initialStage === 6 ? "Aceptada con ajuste" : "Por evaluar",
          viabilidad: initialStage === 6 ? "Alta (ajustada)" : "Pendiente de prueba de realidad",
          criterioObjetivo: initialStage === 6 ? crit : undefined,
          ventajasDesventajas:
            initialStage === 6
              ? "Brinda certeza y previsibilidad; requiere margen de tolerancia ante imprevistos."
              : undefined,
          estatus: initialStage === 6 ? "acordada" : "lluvia",
        },
        {
          id: `prefill-opt-${idx + 1}-b`,
          temaId: agenda.id,
          tema: agenda.tema,
          opcion: `Alternativa propuesta por ${nameB}: esquema gradual y flexible revisable a los 30 días para "${agenda.tema}".`,
          propuestaPor: "avatarB",
          posturaA: initialStage === 6 ? "Integrada en solución combinada" : "Por evaluar",
          posturaB: "Favorable",
          viabilidad: initialStage === 6 ? "Media-Alta (combinada)" : "Pendiente de prueba de realidad",
          criterioObjetivo: initialStage === 6 ? crit : undefined,
          ventajasDesventajas:
            initialStage === 6
              ? "Permite adaptación realista; necesita fechas y comprobación concretas."
              : undefined,
          estatus: initialStage === 6 ? "descartada" : "lluvia",
        }
      );
    });

    rotafolio.optionMatrix = optionMatrix;

    messages.push({
      id: "prefill-sys-options-done",
      sender: "system",
      content: `Etapa 4 (Generación de Opciones) completada: se registraron múltiples alternativas neutrales en el rotafolio para cada tema de la agenda sin evaluar ni descartar.`,
      timestamp: makeTs(8),
      recipient: "both",
      isCaucus: false,
      caucusTarget: null,
    });
  }

  if (initialStage === 6) {
    const acuerdosColumnas: AcuerdoColumnaRow[] = rotafolio.agendaItems.map(
      (agenda, idx) => ({
        id: `prefill-acuerdo-col-${idx + 1}`,
        tema: agenda.tema,
        compromisoA: `Compromiso preliminar de ${nameA} sobre ${agenda.tema.toLowerCase()} (por precisar 5W).`,
        compromisoB: `Compromiso preliminar de ${nameB} sobre ${agenda.tema.toLowerCase()} (por precisar 5W).`,
        acuerdoAmbos: `Acuerdo combinado elegido por ambas partes para ${agenda.tema.toLowerCase()}, pendiente de verificación punto por punto (qué, quién, cuándo, dónde, cómo).`,
      })
    );

    rotafolio.acuerdosColumnas = acuerdosColumnas;

    const draftClauses: ConvenioClause[] = rotafolio.agendaItems.map(
      (agenda, idx) => ({
        id: `clausula-${idx + 1}`,
        que: `Cumplimiento acordado respecto a: ${agenda.tema}`,
        quien: `${nameA} y ${nameB}`,
        como: "Conforme al mecanismo verificable que confirmen las partes en cierre",
        cuando: "A partir de la firma del convenio (confirmar fechas y horarios exactos)",
        donde: "Domicilio o medio de cumplimiento acordado por ambas partes",
      })
    );

    convenio = {
      ...emptyConvenio,
      declaraciones: `${nameA} y ${nameB} manifiestan que acudieron voluntariamente a mediación respecto a "${mediationCase.titulo}" y desean formalizar los compromisos revisados en esta sesión.`,
      clausulas: draftClauses.length > 0 ? draftClauses : emptyConvenio.clausulas,
      planContingencia:
        "En caso de eventualidad comprobable, la parte correspondiente avisará con al menos 24 horas de anticipación por medio escrito para reprogramar dentro de los 5 días siguientes.",
      tipoCierre: "pendiente",
      clausulasMorales:
        "Ambas partes procurarán mantener un trato respetuoso y comunicación cordial en todo momento (compromiso general de cumplimiento voluntario).",
    };

    messages.push({
      id: "prefill-sys-eval-done",
      sender: "system",
      content: `Etapa 5 (Evaluación de Opciones) completada: ambas partes evaluaron alternativas con criterios objetivos y eligieron opciones preliminares para cada tema. Ahora corresponde conducir la Etapa 6 (Cierre 6.1–6.7): precisar 5W, explicar Art. 98 y distinción con cláusulas morales, verificar comprensión y aceptación libre por separado, y revisar legalidad y derechos de terceros.`,
      timestamp: makeTs(4),
      recipient: "both",
      isCaucus: false,
      caucusTarget: null,
    });
  }

  return {
    messages,
    rotafolio,
    convenio,
  };
}
