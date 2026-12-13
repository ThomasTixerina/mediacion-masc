import type { MediationCase } from "@/types/mediation";

export const PRELOADED_CASES: MediationCase[] = [
  {
    id: "caso-familiar-nna",
    titulo: "Pensión alimenticia y régimen de convivencias de Mateo (8 años)",
    materia: "Familiar",
    involucraNNA: true,
    resumenPublico:
      "Sofía Hernández y Alejandro Ramírez se separaron hace 10 meses tras 9 años de relación y tienen un hijo en común, Mateo, de 8 años. Acuden voluntariamente a mediación porque existen desacuerdos frecuentes sobre el monto y puntualidad de la pensión alimenticia, los gastos escolares y los horarios de convivencia de fines de semana. Ambos expresaron interés en evitar un juicio contencioso que afecte emocionalmente a su hijo.",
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
    titulo: "Filtración de agua y ruido nocturno en Condominio Torres del Parque",
    materia: "Vecinal",
    involucraNNA: false,
    resumenPublico:
      "Guadalupe Torres (departamento 202) y Diego Morales (departamento 302, justo arriba) llevan cuatro meses con tensiones vecinales crecientes. Guadalupe reporta una filtración de humedad persistente en el techo de su baño y recámara, además de ruidos nocturnos después de las 23:00 horas. La administración del condominio les recomendó acudir a mediación comunitaria para lograr una convivencia pacífica y evitar multas o quejas ante juzgado cívico.",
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
      emocionInicial: "defensivo",
      estresInicial: 64,
      estiloComunicacion:
        "Irónico al inicio cuando se siente regañado; práctico y colaborativo si percibe un trato neutral y soluciones concretas.",
      zopa:
        "Está dispuesto a que revisen la fuga este fin de semana con el plomero y el administrador, asumir el resane del techo si el origen es su lavadora (o gestionar juntos el fondo común si es tubería general), poner tapete bajo su silla y usar audífonos después de las 22:30 horas.",
    },
  },
];
