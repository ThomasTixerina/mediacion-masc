# Arquitectura técnica

Documento de referencia para desarrolladores que deseen mantener o extender el **Simulador de Entrenamiento en Mediación (MASC México · LGMASC)**.

---

## 1. Visión general

Aplicación full-stack construida con **Next.js 15 (App Router)**, **React 19**, **TypeScript** y **Tailwind CSS v4**. Funciona en dos modos sin cambiar código:

1. **Modo local (sin variables de Supabase):** `localStorage` almacena sesiones, casos creados e historial; `requireApiAuth()` permite ejecución local directa.
2. **Modo conectado (con Supabase):** autenticación SSR (`@supabase/ssr`), middleware de protección de rutas y memoria vectorial **RAG (`pgvector`)** aislada por usuario mediante RLS.

---

## 2. Rutas de API (`src/app/api/`)

| Ruta | Método | Runtime / Notas | Función |
| :--- | :---: | :--- | :--- |
| `/api/chat-room` | `POST` | Node.js | Orquestador de sala: ejecuta prompt modular por etapa, consulta RAG (omite si `< 4` palabras, caché LRU 60s), selecciona reto Gauntlet, fusiona `checklistDelta` de forma monotónica y valida compuerta `canAutoAdvanceStage`. |
| `/api/evaluate` | `POST` | Node.js | Evaluador oficial de 20 criterios (`0/1/4/5/N/A`). Incluye transcripción sin etiquetas auxiliares para evitar sesgo de anclaje, métricas de equidad/caucus y `4` automático para criterios omitidos cuando `initialStage > 1`. |
| `/api/generate-case` | `POST` | Node.js | Transforma una descripción libre en un caso estructurado con hechos ocultos, criterios objetivos, trampa de prueba de realidad y ZOPA coherente. |
| `/api/transcribe` | `POST` | Node.js | Respaldo STT en español de México con Gemini, protegido contra alucinaciones de silencio (`sanitizeTranscript`). |
| `/api/tts` | `POST` | Node.js (`msedge-tts`) | Síntesis de voz neural MP3 (`24kHz`) diferenciada por parte y género (`es-MX-DaliaNeural` / `es-MX-JorgeNeural` y `es-US-PalomaNeural` / `es-US-AlonsoNeural`), modulación emocional de velocidad, caché LRU (80 clips) y timeout de `4.5s`. |
| `/api/rag/knowledge` | `GET`, `POST`, `DELETE` | Node.js | Consulta, chunking/indexado (`gemini-embedding-001`, 768 dims) y borrado de notas de conocimiento en Supabase. |
| `/api/rag/learnings` | `GET`, `POST`, `PATCH`, `DELETE` | Node.js | CRUD de reglas y correcciones enseñadas desde la sala o la boleta. |
| `/api/rag/seed` | `POST` | Node.js | Sincronización idempotente de `src/lib/ragSeedData.ts` en `rag_knowledge_chunks` respetando RLS. |
| `/api/health` | `GET` | Node.js | Estado de `GEMINI_API_KEY` y Supabase. |

---

## 3. Pipeline de baja latencia y fallback de Gemini (`src/lib/gemini.ts`)

- **Pools con caché del modelo ganador:** `FLASH_MODEL_CANDIDATES`, `TRANSCRIBE_MODEL_CANDIDATES` y `PRO_MODEL_CANDIDATES` priorizan modelos vigentes (`gemini-2.5-flash-lite`, `gemini-2.5-flash`, etc.) y cachean el modelo que responde más rápido por pool (`chat-room`, etc.).
- **`thinkingBudget: 0` en modo `lowLatency`:** reduce drásticamente el tiempo de respuesta en turnos en vivo (con reintento automático si un modelo rechaza `thinkingConfig`).
- **Prompts modulares (`src/lib/prompts.ts`):**
  - En Etapa 1 solo se envía el libreto DAM (más un puente breve a `2.1` cuando `1.7` está listo).
  - En Etapas `2–6` se comprime el historial previo a unas líneas y se adjunta únicamente el libreto profundo de la etapa activa.
  - Los perfiles de avatar se serializan de forma compacta y condicional por etapa.
  - `cleanedMediatorText` se normaliza localmente en `0ms` (`src/lib/textClean.ts`).
  - `sessionRollingSummary` solo se regenera cada 6 turnos a partir del turno 14.

---

## 4. Pipeline de voz y *Echo Guard* (`src/lib/speech.ts` + `MediationRoom.tsx`)

1. **Entrada (Mesa Viva / Manual):**
   - `getUserMedia` con `echoCancellation`, `noiseSuppression` y `autoGainControl`.
   - VAD con umbral adaptativo sobre ruido ambiental (`ambient + 12`), mínimo 12 frames y `350ms` de habla para evitar falsos disparos.
   - Previsualización en vivo con Web Speech API (separando `isFinal` de interim y eliminando bucles repetitivos).
   - Fallback a `/api/transcribe` (Gemini STT) cuando el navegador no produce texto claro.
2. **Salida (TTS Neural + Fallback):**
   - Prefetch paralelo de todas las respuestas del turno contra `/api/tts`.
   - Reproducción secuencial vía `HTMLAudioElement` con pausa de `240ms` entre avatares.
   - Si `/api/tts` falla o está desactivado, respaldo instantáneo a `speechSynthesis` por oraciones (`<= 170` chars) priorizando voces naturales `es-MX` / `es-*`.
3. **Echo Guard:** pausa el micrófono mientras hablan los avatares, aplica `950ms` de espera al terminar y filtra ecos comparando similitud con la última frase emitida.

---

## 5. Aislamiento de confidencialidad en Caucus

- `formatConversationForChatRoom()` filtra mensajes según `caucusTarget`:
  - En caucus con A: solo mensajes públicos + caucus con A.
  - En sesión conjunta: solo mensajes públicos.
- `caucusMemory` mantiene listas separadas de `resumenPrivado` y `autorizadoCompartir` para Parte A y Parte B.
- En sesión conjunta dirigida a una sola parte se filtra 0% de información privada de la contraparte; en mensajes a `both`, el prompt separa explícitamente lo que conoce A, lo que conoce B y lo autorizado. Si el mediador revela un secreto no autorizado, se activa `posibleFugaCaucus`.

---

## 6. Sincronización con `/guia`

- `src/app/page.tsx` publica cada actualización de `activeSession` por `BroadcastChannel("lgmasc_sim_sync")` y `localStorage`.
- `src/app/guia/page.tsx` escucha ambos canales para seguir la etapa activa y resaltar el próximo subpunto pendiente en tiempo real.

---

## 7. Avatares procedurales y sistema visual

- **`src/components/ProceduralAvatar.tsx`:** generador determinista (hash FNV-1a + PRNG Mulberry32) que combina tonos de piel, cabello, peinados por género, barba/lentes/aretes, vestimenta y fondos cálidos asegurando que Parte A y Parte B nunca compartan peinado, ropa ni fondo en la misma sesión.
- **Paleta y tipografía (`src/app/layout.tsx` y `src/app/globals.css`):**
  - Fondo `#FBF9F6`, tarjetas `#FFFFFF` / `#F5F3F0`, bordes `#DFD9D4`.
  - Primario `#5E1700` (hover `#7C2D12`), secundario `#006A63` (`#D8F3EF`), terciario/caucus `#00334F` (`#E0EFF8`).
  - Tipografías: `Fraunces` (`font-display`), `DM Sans` (`font-sans`), `JetBrains Mono` (`font-mono`).
