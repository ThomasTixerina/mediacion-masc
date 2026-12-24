# Guía de uso del simulador

Esta guía te explica paso a paso cómo aprovechar cada pantalla del **Simulador de Entrenamiento en Mediación (MASC México · LGMASC)** desde que entras hasta descargar tu boleta de evaluación.

---

## 1. Acceso y Lobby

Al abrir el simulador llegarás al **Lobby** (si Supabase Auth está activo, primero iniciarás sesión en `/login` con correo y contraseña, registro o enlace mágico).

### Configurar tu sesión
En el bloque **1. Configura tu sesión**:
- **Modalidad de simulación:**
  - **Estándar:** práctica completa y guiada. Si te quedas en silencio `12s` sin hablar ni escribir, aparece una pista automática con el siguiente subpunto pendiente y un fraseo ejemplo.
  - **Gauntlet:** agrega **retos realistas aleatorios y ordenados por etapa** (interrupciones, ataques verbales, dudas legales, presión para proponer soluciones, fugas de caucus o cláusulas inválidas).
- **Cronómetro:** elige `20`, `40` o `60` minutos.
- **Modo Tutor:**
  - **ON:** pistas tras cada turno, ejemplos modelo dentro del Termómetro y acceso al botón **Guía Paso a Paso (`/guia`)**.
  - **OFF (Modo Examen):** sin pistas en vivo ni botón de guía dentro de la sala.
- **Configuración avanzada (colapsable):**
  - **Modalidad institucional:** *Centro Público (PJNL · gratuito)* o *Centro Privado (honorarios · validación Art. 97 LGMASC en NNA)*.
  - **Escenario difícil / Sin acuerdo (6.7):** estrecha la ZOPA en Etapas 5 y 6 para practicar acuerdo parcial o cierre respetuoso sin acuerdo.
  - **Etapa de inicio (`1–6`):** inicia desde Etapa 1 o entra directo a entrenar una etapa avanzada (el contexto previo se precarga y las etapas saltadas reciben `4` automático en la boleta).

### Elegir o crear un caso
- **Casos precargados:** cada tarjeta muestra materia, alerta **NNA** cuando aplica, resumen neutral y vista previa de los avatares ilustrados únicos de Parte A y Parte B.
- **Creador de caso libre con IA:** describe brevemente una controversia **anonimizada** y Gemini generará perfiles completos, hechos ocultos, criterios objetivos, trampa de prueba de realidad y **ZOPA** coherente.

---

## 2. Sala de Mediación (Riel Lateral de Etapas)

La sala está organizada para mantener el foco en la escucha, las dos partes y tu voz:

### Riel lateral izquierdo
- **← Lobby** para volver al inicio.
- **Progreso vertical de las 6 etapas:** muestra el porcentaje en vivo de cada etapa. Puedes cambiar de etapa manualmente (si hay hitos obligatorios pendientes, aparecerá un aviso no bloqueante).
- **Herramientas (abren cajón lateral bajo demanda):**
  - **Guía Paso a Paso ↗** *(solo Modo Tutor)*: abre `/guia` sincronizada en otra pestaña.
  - **Termómetro de Avance:** checklist interactivo de los hitos por etapa + pestaña de **Caucus & Preguntas Mágicas**.
  - **Rotafolio:** intereses, agenda ordenable, pizarrón de opciones y tabla de acuerdos.
  - **Convenio:** borrador estructurado 5W, cláusulas morales y verificaciones Arts. 97 y 98 LGMASC.
  - **Ficha del Caso:** resumen público e intervinientes.
- **Reiniciar:** borra el avance de la sesión actual con confirmación.

### Barra superior minimalista
- **Tutor: ON / OFF:** activa o desactiva pistas en vivo.
- **Estado de voz:** silencia o reactiva el audio de las partes.
- **`⚙ Ajustes`:** abre un popover con:
  - Salida de voz (`Voz ON` / `Silenciado`).
  - Motor de voz (**Voz Neural MX** vs. **Voz Navegador**).
  - Pausa de silencio de *Mesa Viva* (`2.0s` / `3.0s` / `4.5s`).
  - Telemetría del último turno (latencia y fragmentos RAG recuperados).
- **Cronómetro:** pausable/reanudable.
- **Finalizar y Evaluar:** archiva la sesión y genera la boleta oficial de 20 criterios.

### Hablar con las partes (Mesa Viva y modo manual)
- **Mesa Viva (manos libres):** pulsa **Mesa Viva (3.0s)** para hablar con naturalidad. Al detectar una pausa de silencio tras tu idea, el simulador envía tu intervención, los avatares responden con voz neural diferenciada y el micrófono vuelve a abrirse automáticamente gracias al *Echo Guard* anti-eco.
- **Hablar (manual):** graba una sola intervención y pulsa **Enviar ahora** o **Solo transcribir**.
- **Dirigido a:** elige **Ambos**, **Parte A** o **Parte B** (o pulsa el ícono de mensaje en la tarjeta de cada avatar).
- **¿Qué sigue?** *(Modo Estándar)*: muestra el siguiente hito pendiente con ejemplo de fraseo.
- **Texto de respaldo:** siempre puedes escribir y presionar `Enter`.

### Sesión privada (Caucus)
1. Pulsa **Caucus** en la tarjeta de Parte A o Parte B.
2. El sistema aísla estrictamente la memoria privada: la otra parte no escucha ni ve lo conversado.
3. Antes de cerrar el caucus, pregunta qué información autoriza compartir en mesa conjunta y cuál se reserva (preguntas 8.1 y 8.2).
4. Pulsa **Volver a Conjunta**. Si revelas en sesión conjunta un dato privado no autorizado, el sistema activa la alerta de **fuga de confidencialidad** y la penaliza en el Criterio 20.

---

## 3. Rotafolio, Pizarrón de Opciones y Convenio

Abre cualquiera desde el riel lateral. En pantallas anchas (`xl:`) puedes pulsar **Anclar** para trabajar lado a lado con la sala.

- **Intereses:** registra intereses subyacentes de Parte A, Parte B o comunes, y márcalos como validados.
- **Agenda:** añade temas **neutrales y comunes**, clasifícalos por complejidad (`baja / media / alta`) y reordénalos de menor a mayor complejidad con las flechas.
- **Pizarrón de Generación de Opciones:** estructura visual *Temas a tratar | Parte A | Parte B* con botón **Expandir Pizarrón** para pantalla completa.
- **Tabla de acuerdos (5 columnas):** concreta compromisos de A, B y ambos antes de redactar el convenio.
- **Convenio (`6.1–6.7`):** tipo de cierre (*total, parcial o sin acuerdo*), cláusulas 5W (*qué, quién, cómo, cuándo, dónde*), cláusulas morales diferenciadas de obligaciones ejecutables y checks legales Arts. 97 y 98 LGMASC.

---

## 4. Guía Paso a Paso sincronizada (`/guia`)

Al abrir `/guia` desde la sala (en Modo Tutor) o desde el Lobby:
- Se sincroniza automáticamente en vivo con tu sesión activa mediante `BroadcastChannel`.
- Resalta el **siguiente paso recomendado**, personaliza los nombres reales de Parte A y Parte B en los ejemplos y permite copiar cada fraseo con un clic.
- Incluye pestañas para **Etapas 1 a 6**, **Caucus & Preguntas Mágicas** y **Rúbrica PJNL (Cómo sacar 5)**.

---

## 5. Boleta de Evaluación, Historial y Base RAG

- **Boleta Oficial de 20 Criterios:** muestra calificación final sobre `100`, fórmula aplicada (**Tipo A / B / C / D**), estado (**Aprobado `≥ 80`** / **No aprobado**), evidencia por criterio, fortalezas y áreas de mejora.
- **Autoevaluación del Criterio 5 (Lenguaje corporal / no verbal):** edita tu propio puntaje (`0 / 1 / 4 / 5`) según los incisos *a–e* y la calificación se recalcula al instante.
- **Exportar / Imprimir PDF:** diseño limpio optimizado para impresión en tamaño carta.
- **Enseñar / Corregir (Memoria RAG):** en cualquier respuesta de un avatar (o desde la boleta) puedes guardar una regla o corrección para que el simulador la aplique en futuros turnos (requiere Supabase configurado).
- **Historial y Avances:** consulta promedios históricos, criterios más fuertes/débiles, variación entre intentos del mismo caso y visor de solo lectura de transcripción, rotafolio y convenio.
