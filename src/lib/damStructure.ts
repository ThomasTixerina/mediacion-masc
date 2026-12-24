export const DAM_SUBITEM_KEYS = [
  "s1_1_1",
  "s1_1_2",
  "s1_1_3",
  "s1_1_4",
  "s1_2_1",
  "s1_2_2",
  "s1_3_1",
  "s1_3_2",
  "s1_3_3",
  "s1_3_4",
  "s1_4_1",
  "s1_4_2",
  "s1_4_3",
  "s1_4_4",
  "s1_4_5",
  "s1_4_6",
  "s1_4_7",
  "s1_5_1",
  "s1_5_2",
  "s1_6_1",
  "s1_6_2",
  "s1_6_3",
  "s1_6_4",
  "s1_6_5",
  "s1_7_1",
  "s1_7_2",
  "s1_7_3",
] as const;

export type DamSubitemKey = (typeof DAM_SUBITEM_KEYS)[number];

export type DamChecklist = Record<DamSubitemKey, boolean>;

export interface DamSubitemDefinition {
  key: DamSubitemKey;
  code: string;
  label: string;
  example: string;
  requiredForAdvance?: boolean;
}

export interface DamSectionDefinition {
  code: string;
  title: string;
  shortTitle: string;
  introExample?: string;
  items: readonly DamSubitemDefinition[];
}

export const DAM_SECTIONS: readonly DamSectionDefinition[] = [
  {
    code: "1.1",
    title: "Recepción de las partes",
    shortTitle: "Recepción",
    items: [
      {
        key: "s1_1_1",
        code: "1.1.1",
        label: "Saludo y bienvenida cordial, con contacto visual con ambas partes",
        example:
          "Hola, bienvenidos. ¿Cómo están? Un gusto recibirlos. Les doy la cordial bienvenida; si gustan pasar a tomar asiento, por favor.",
      },
      {
        key: "s1_1_2",
        code: "1.1.2",
        label: "Agradecimiento por su asistencia",
        example:
          "Les agradezco su asistencia y reconozco el esfuerzo que implica estar aquí para iniciar este proceso de mediación.",
      },
      {
        key: "s1_1_3",
        code: "1.1.3",
        label: "Pregunta rompehielo para establecer rapport",
        example:
          "Antes de empezar, me gustaría saber si batallaron para llegar aquí, si tuvieron alguna dificultad. ¿El tráfico? Claro, el tráfico está tremendo a estas horas. Qué bueno que pudieron llegar a tiempo.",
      },
      {
        key: "s1_1_4",
        code: "1.1.4",
        label: "Confirmación de nombres y de cómo prefieren que se les llame",
        example:
          "Para dirigirnos con respeto durante la sesión, quiero confirmar sus nombres. ¿Me dice su nombre y cómo prefiere que le llame? Y a usted, ¿cómo prefiere que le llame?",
      },
    ],
  },
  {
    code: "1.2",
    title: "Presentación del mediador",
    shortTitle: "Presentación",
    items: [
      {
        key: "s1_2_1",
        code: "1.2.1",
        label: "Nombre y años de experiencia",
        example:
          "Ahora me presento con ustedes. Soy la persona facilitadora [Nombre], tengo [X] años de experiencia en mediación en materia civil, mercantil y familiar...",
      },
      {
        key: "s1_2_2",
        code: "1.2.2",
        label:
          "Adscripción a un centro de mediación (público gratuito o privado con honorarios)",
        example:
          "...y estoy adscrito(a) a [Centro público de MASC del PJNL, donde el servicio es gratuito / centro de mediación privado [Nombre del centro], con los honorarios previamente informados y acordados].",
      },
    ],
  },
  {
    code: "1.3",
    title: "Explicación del procedimiento",
    shortTitle: "Procedimiento",
    introExample:
      "Antes de explicarles en qué consiste, quiero preguntarles: ¿alguna vez han participado en un proceso de mediación?",
    items: [
      {
        key: "s1_3_1",
        code: "1.3.1",
        label: "Propósito de la mediación",
        example:
          "El propósito de la mediación es abrir un espacio de diálogo para que ustedes, con mi acompañamiento, puedan entenderse y, si así lo deciden, construir un acuerdo que responda a sus necesidades. Nadie les va a imponer una solución.",
      },
      {
        key: "s1_3_2",
        code: "1.3.2",
        label: "Etapas del proceso",
        example:
          "El proceso tiene varias etapas: primero, cada uno contará su versión sin interrupciones; después identificaremos los temas que necesitan resolver; luego generaremos opciones, las evaluaremos juntos y, si llegan a un acuerdo, lo dejaremos por escrito en un convenio.",
      },
      {
        key: "s1_3_3",
        code: "1.3.3",
        label: "Efectos jurídicos del probable convenio",
        example:
          "Si llegan a un acuerdo y lo firman en un convenio de mediación, ese convenio tiene efectos de cosa juzgada, es decir, vale como una sentencia y es obligatorio para ambas partes.",
      },
      {
        key: "s1_3_4",
        code: "1.3.4",
        label: "Consecuencias del incumplimiento del convenio",
        example:
          "Por eso es importante que lo que acuerden sea claro y que realmente puedan cumplirlo. Si una parte no cumple lo pactado, la otra podrá pedir su ejecución ante la autoridad competente. La intención es que el cumplimiento sea voluntario, porque el acuerdo lo construyen ustedes mismos.",
      },
    ],
  },
  {
    code: "1.4",
    title: "Principios rectores de los MASC",
    shortTitle: "Principios MASC",
    introExample:
      "Ahora quiero compartirles los principios que van a guiar este proceso de mediación.",
    items: [
      {
        key: "s1_4_1",
        code: "1.4.1",
        label: "Voluntariedad",
        example:
          "El primero es la voluntariedad. Ustedes están aquí por decisión propia y en cualquier momento pueden decidir continuar o retirarse del proceso. Nadie puede obligarlos a llegar a un acuerdo.",
      },
      {
        key: "s1_4_2",
        code: "1.4.2",
        label: "Confidencialidad (y excepción legal Art. 6 fr. IV LGMASC)",
        example:
          "El proceso es confidencial. Lo que aquí se diga no podrá utilizarse fuera de esta mesa de mediación, para que puedan expresarse con confianza; por eso, antes de iniciar, firmaremos un acuerdo de confidencialidad. Excepción legal expresa (Art. 6 fr. IV LGMASC): la confidencialidad no aplica si se advierte un delito en comisión o de consumación inminente, o un riesgo a la integridad de niñas, niños o adolescentes.",
      },
      {
        key: "s1_4_3",
        code: "1.4.3",
        label: "Imparcialidad",
        example:
          "Mi actuación será imparcial: no estoy a favor ni en contra de ninguno de ustedes y les daré el mismo trato respetuoso durante toda la sesión.",
      },
      {
        key: "s1_4_4",
        code: "1.4.4",
        label: "Neutralidad",
        example:
          "También seré neutral: no voy a opinar, juzgar ni imponerles una solución. Mi función es ser un puente de comunicación entre ustedes, porque son ustedes quienes deciden si llegan a un acuerdo y en qué términos.",
      },
      {
        key: "s1_4_5",
        code: "1.4.5",
        label: "Equidad",
        example:
          "El proceso será equitativo: ambos tendrán el mismo tiempo y las mismas oportunidades para expresarse, y cuidaré que ninguno domine la conversación ni presione al otro.",
      },
      {
        key: "s1_4_6",
        code: "1.4.6",
        label: "Flexibilidad",
        example:
          "Es un proceso flexible: podemos adaptarnos a sus necesidades, hacer una pausa si la requieren, atender una llamada urgente o retomar la sesión en otro momento. Si necesitan ir al baño o tomar agua, me lo hacen saber con confianza.",
      },
      {
        key: "s1_4_7",
        code: "1.4.7",
        label: "Legalidad y buena fe",
        example:
          "Por último, todo acuerdo al que lleguen deberá ajustarse a la ley y respetar los derechos de terceros, y durante el proceso nos conduciremos con honestidad y buena fe.",
      },
    ],
  },
  {
    code: "1.5",
    title: "Roles en la mediación",
    shortTitle: "Roles",
    items: [
      {
        key: "s1_5_1",
        code: "1.5.1",
        label:
          "Rol del mediador: facilita la comunicación, no juzga, no aconseja ni impone soluciones",
        example:
          "Para que quede claro: mi rol como mediadora es facilitar la comunicación, conducir las etapas del proceso y cuidar que ambos puedan expresarse en igualdad. No voy a juzgar, aconsejar ni imponerles una solución.",
      },
      {
        key: "s1_5_2",
        code: "1.5.2",
        label: "Rol de las partes: son quienes proponen y deciden",
        example:
          "El rol de ustedes como partes es contar su situación, expresar lo que necesitan, proponer opciones y decidir libremente si llegan a un acuerdo.",
      },
    ],
  },
  {
    code: "1.6",
    title: "Reglas de convivencia",
    shortTitle: "Reglas",
    introExample:
      "Para que la sesión se desarrolle de la mejor manera, les propongo algunas reglas de convivencia.",
    items: [
      {
        key: "s1_6_1",
        code: "1.6.1",
        label: "Respeto y escucha sin interrupciones",
        example:
          "La primera es dirigirnos con respeto y escuchar sin interrumpir a la persona que está hablando, aunque no estemos de acuerdo con lo que dice.",
      },
      {
        key: "s1_6_2",
        code: "1.6.2",
        label: "Turnos de palabra y tiempos equivalentes",
        example:
          "Respetaremos los turnos de palabra. Cada uno tendrá su momento para contar su situación y expresar lo que necesita, y cuidaré que ambos tengan tiempos equivalentes para participar.",
      },
      {
        key: "s1_6_3",
        code: "1.6.3",
        label: "Toma de notas",
        example:
          "Si mientras la otra parte habla les surge algo que quieren decir, les invito a anotarlo en sus hojas para que no se les olvide y lo compartan en su turno. Yo también tomaré algunas notas para no perder de vista lo importante; al finalizar la sesión, esas notas se destruirán, en respeto a la confidencialidad.",
      },
      {
        key: "s1_6_4",
        code: "1.6.4",
        label: "Posibilidad de sesiones privadas o caucus",
        example:
          "También les comento que, si en algún momento lo considero necesario o alguno de ustedes lo solicita, podremos tener sesiones privadas, conocidas como caucus, es decir, reunirnos por separado con cada uno. Lo que se hable en esas sesiones también será confidencial y solo se compartirá con la otra parte si ustedes lo autorizan.",
      },
      {
        key: "s1_6_5",
        code: "1.6.5",
        label: "Uso del celular",
        example:
          "Les pido también que pongamos los celulares en modo silencio o vibrador durante la sesión, para no interrumpir la conversación y cuidar la confidencialidad de lo que aquí se hable. Si esperan una llamada urgente, me lo hacen saber y hacemos una pausa.",
      },
    ],
  },
  {
    code: "1.7",
    title: "Cierre de la apertura",
    shortTitle: "Cierre apertura",
    items: [
      {
        key: "s1_7_1",
        code: "1.7.1",
        label: "Espacio para dudas y resolución de las mismas",
        example:
          "Antes de comenzar, ¿hay alguna duda sobre lo que acabo de comentarles? Con gusto la resolvemos ahora.",
        requiredForAdvance: true,
      },
      {
        key: "s1_7_2",
        code: "1.7.2",
        label: "Verificación de que las partes comprendieron el procedimiento",
        example:
          "Quiero confirmar que quedó claro en qué consiste el proceso de mediación, sus principios, las reglas de convivencia y el tema de la confidencialidad. ¿Están de acuerdo en respetar estas reglas y en firmar el acuerdo de confidencialidad?",
        requiredForAdvance: true,
      },
      {
        key: "s1_7_3",
        code: "1.7.3",
        label:
          "Verificación expresa, con cada parte, de su participación voluntaria",
        example:
          "Por último, necesito preguntarles a cada uno por separado. A usted, [nombre], ¿participa en esta mediación de manera voluntaria y desea que iniciemos el proceso? Y a usted, [nombre], ¿participa también de manera voluntaria y desea que iniciemos? Muy bien. Entonces, con la voluntad de ambos, damos inicio a la sesión de mediación.",
        requiredForAdvance: true,
      },
    ],
  },
] as const;

export function createEmptyDamChecklist(): DamChecklist {
  const result = {} as DamChecklist;
  for (const key of DAM_SUBITEM_KEYS) {
    result[key] = false;
  }
  return result;
}

export function createCompletedDamChecklist(): DamChecklist {
  const result = {} as DamChecklist;
  for (const key of DAM_SUBITEM_KEYS) {
    result[key] = true;
  }
  return result;
}

export function normalizeDamChecklist(raw: unknown): DamChecklist {
  const result = createEmptyDamChecklist();
  if (!raw || typeof raw !== "object") {
    return result;
  }
  const obj = raw as Record<string, unknown>;
  for (const key of DAM_SUBITEM_KEYS) {
    result[key] = Boolean(obj[key]);
  }
  return result;
}

export function mergeDamChecklistsMonotonic(
  prev: unknown,
  next: unknown
): DamChecklist {
  const prevNorm = normalizeDamChecklist(prev);
  const nextNorm = normalizeDamChecklist(next);
  const merged = createEmptyDamChecklist();
  for (const key of DAM_SUBITEM_KEYS) {
    merged[key] = prevNorm[key] || nextNorm[key];
  }
  return merged;
}

export interface DamSectionProgress {
  code: string;
  title: string;
  shortTitle: string;
  introExample?: string;
  doneCount: number;
  totalCount: number;
  isComplete: boolean;
  items: Array<DamSubitemDefinition & { done: boolean }>;
}

export interface DamProgressSummary {
  sections: DamSectionProgress[];
  completedSections: number;
  totalSections: number;
  completedSubitems: number;
  totalSubitems: number;
  pct: number;
  isComplete: boolean;
  missingItems: Array<DamSubitemDefinition & { sectionCode: string }>;
}

export function getDamProgress(checklist: DamChecklist): DamProgressSummary {
  const norm = normalizeDamChecklist(checklist);
  const missingItems: Array<DamSubitemDefinition & { sectionCode: string }> =
    [];

  const sections: DamSectionProgress[] = DAM_SECTIONS.map((sec) => {
    const items = sec.items.map((item) => {
      const done = Boolean(norm[item.key]);
      if (!done) {
        missingItems.push({ ...item, sectionCode: sec.code });
      }
      return { ...item, done };
    });
    const doneCount = items.filter((i) => i.done).length;
    return {
      code: sec.code,
      title: sec.title,
      shortTitle: sec.shortTitle,
      introExample: sec.introExample,
      doneCount,
      totalCount: items.length,
      isComplete: doneCount === items.length,
      items,
    };
  });

  const completedSections = sections.filter((s) => s.isComplete).length;
  const totalSections = sections.length;
  const totalSubitems = DAM_SUBITEM_KEYS.length;
  const completedSubitems = totalSubitems - missingItems.length;
  const pct = Math.round((completedSubitems / totalSubitems) * 100);

  return {
    sections,
    completedSections,
    totalSections,
    completedSubitems,
    totalSubitems,
    pct,
    isComplete: completedSubitems === totalSubitems,
    missingItems,
  };
}
