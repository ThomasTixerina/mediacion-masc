# Simulador de Entrenamiento en Mediación (MASC México · LGMASC)

Simulador web de entrenamiento práctico para **Personas Facilitadoras** en México conforme a la **Ley General de Mecanismos Alternativos de Solución de Controversias (LGMASC)** y la **Rúbrica Oficial de Evaluación Práctica de 20 Criterios** (PJNL).

Practica sesiones realistas por voz frente a dos partes simuladas con inteligencia artificial, trabaja en **Rotafolio Digital** y **Borrador de Convenio**, usa una **Guía Paso a Paso sincronizada** en otra pestaña y recibe una **boleta oficial automatizada de 20 criterios** exportable a PDF.

> [!NOTE]
> Este proyecto tiene fines **educativos y de entrenamiento**. No sustituye asesoría jurídica profesional, certificación oficial ni criterios institucionales vigentes del Poder Judicial correspondiente.

---

## Índice

- [Características principales](#características-principales)
- [Índice de documentación](#índice-de-documentación)
- [Tecnologías utilizadas](#tecnologías-utilizadas)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Inicio rápido en local](#inicio-rápido-en-local)
- [Variables de entorno](#variables-de-entorno)
- [Comandos disponibles](#comandos-disponibles)
- [Despliegue en Vercel](#despliegue-en-vercel)
- [Contribuir](#contribuir)
- [Seguridad y privacidad](#seguridad-y-privacidad)
- [Licencia](#licencia)

---

## Características principales

- **6 etapas estructuradas (`1.1–6.7`)** con **compuertas obligatorias de avance**:
  1. Discurso de Apertura de la Mediación (DAM)
  2. Narración y recolección de información
  3. Clarificación, intereses, temas y agenda
  4. Generación de opciones (pizarrón estructurado)
  5. Evaluación de opciones (criterios objetivos y prueba de realidad)
  6. Cierre y convenio (5W, cláusulas morales vs. ejecutables, Arts. 97 y 98 LGMASC)
- **Dos modalidades de entrenamiento:**
  - **Estándar:** práctica guiada completa con pista automática si te quedas en silencio (12s) y botón *¿Qué sigue?*.
  - **Gauntlet:** **32 retos realistas aleatorios y ordenados por etapa** (interrupciones, ataques, trampas éticas, fuga de caucus, cláusulas inválidas y resistencia).
- **Mesa Viva (manos libres con voz neural MX/LatAm):**
  - Detección de silencio configurable (`2.0s / 3.0s / 4.5s`) y protección anti-eco (*Echo Guard*).
  - Síntesis de voz neural diferenciada por parte y género vía `msedge-tts` (`es-MX-DaliaNeural` / `es-MX-JorgeNeural` y `es-US-PalomaNeural` / `es-US-AlonsoNeural`) con modulación emocional y respaldo automático del navegador.
  - Transcripción en vivo con respaldo Gemini (`POST /api/transcribe`).
- **Avatares ilustrados únicos por sesión:** retratos SVG generados proceduralmente (`ProceduralAvatar`) con expresiones dinámicas según emoción y nivel de estrés, distintos en cada mediación.
- **Sala de Mediación despejada (Riel Lateral de Etapas):** riel vertical con progreso por etapa, barra superior minimalista con popover de `⚙ Ajustes`, y cajón lateral bajo demanda (anclable en pantallas grandes) para **Termómetro de Avance**, **Rotafolio**, **Convenio** y **Ficha del Caso**.
- **Rotafolio y Pizarrón de Generación de Opciones:** intereses, agenda ordenable de menor a mayor complejidad, pizarrón visual expandible (*Tema | Parte A | Parte B*), tabla de acuerdos de 5 columnas y borrador de convenio.
- **Modo Caucus (sesión privada):** aislamiento estricto de memoria entre partes y detección de fugas de confidencialidad.
- **Guía Paso a Paso sincronizada (`/guia`):** pestaña externa sincronizada en vivo vía `BroadcastChannel` y `localStorage` (disponible en Modo Tutor).
- **Boleta Oficial de 20 Criterios (`0 / 1 / 4 / 5 / N/A`):** cálculo automático con fórmulas **Tipo A / B / C / D**, umbral aprobatorio `≥ 80`, autoevaluación editable del Criterio 5 y exportación limpia a PDF.
- **Historial y Base RAG (`pgvector` opcional):** archivo de intentos, métricas por criterio, botón *Enseñar / Corregir* en cada turno y sincronización de la base oficial MASC en Supabase.

---

## Índice de documentación

| Documento | Descripción |
| :--- | :--- |
| [docs/INDEX.md](docs/INDEX.md) | Índice maestro de toda la documentación organizado por perfil de usuario |
| [docs/GUIA-DE-USO.md](docs/GUIA-DE-USO.md) | Manual paso a paso para practicar en Lobby, Sala, Rotafolio, Convenio, `/guia` y Boleta |
| [docs/INSTALACION-Y-DESPLIEGUE.md](docs/INSTALACION-Y-DESPLIEGUE.md) | Guía de instalación local, configuración de Supabase (`pgvector` + Auth) y despliegue en Vercel |
| [docs/METODOLOGIA-MASC-Y-RUBRICA.md](docs/METODOLOGIA-MASC-Y-RUBRICA.md) | Mapa pedagógico de las 6 etapas, Caucus, Preguntas Mágicas, LGMASC y Rúbrica de 20 Criterios |
| [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md) | Arquitectura técnica, rutas API, fallback Gemini, voz/Echo Guard y sistema de diseño |
| [supabase/schema.sql](supabase/schema.sql) | Esquema SQL reproducible (`pgvector`, tablas RAG, políticas RLS y función `match_rag_context`) |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Guía para contribuir, convenciones y verificaciones antes de abrir un PR |
| [SECURITY.md](SECURITY.md) | Políticas de seguridad, manejo de claves y anonimización de casos |

---

## Tecnologías utilizadas

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, `lucide-react`
- **Tipografía:** `Fraunces`, `DM Sans` y `JetBrains Mono` (`next/font/google`)
- **IA:** Google Gemini vía `@google/genai` (fallback automático multi-modelo + embeddings `gemini-embedding-001`)
- **Voz:** `msedge-tts` (servidor Node.js) + Web Speech API + respaldo STT con Gemini
- **Auth y RAG (opcionales):** Supabase (`@supabase/ssr`, `@supabase/supabase-js`) + PostgreSQL `pgvector`
- **Validación:** Zod

---

## Estructura del proyecto

```text
mediacion-masc/
├── docs/                           # Documentación completa y guías
│   ├── INDEX.md
│   ├── GUIA-DE-USO.md
│   ├── INSTALACION-Y-DESPLIEGUE.md
│   ├── METODOLOGIA-MASC-Y-RUBRICA.md
│   └── ARQUITECTURA.md
├── supabase/
│   └── schema.sql                  # Tablas pgvector, RLS y RPC match_rag_context
├── src/
│   ├── app/
│   │   ├── page.tsx                # Orquestador principal (Lobby / Sala / Boleta / Historial)
│   │   ├── login/page.tsx          # Acceso con Supabase Auth (correo, registro, enlace mágico)
│   │   ├── guia/page.tsx           # Guía Paso a Paso sincronizada en pestaña externa
│   │   ├── auth/                   # Callbacks OAuth/OTP y cierre de sesión
│   │   └── api/                    # chat-room, evaluate, generate-case, transcribe, tts, rag/*, health
│   ├── components/
│   │   ├── Lobby.tsx               # Configuración, casos precargados y creador IA
│   │   ├── MediationRoom.tsx       # Sala con Riel Lateral, Mesa Viva, Caucus y cajón bajo demanda
│   │   ├── AvatarCard.tsx          # Tarjeta compacta de parte con estrés y Caucus
│   │   ├── ProceduralAvatar.tsx    # Retratos SVG únicos y expresivos por sesión
│   │   ├── DamThermometer.tsx      # Termómetro de avance (6 etapas + Caucus & Preguntas)
│   │   ├── WorkspacePanel.tsx      # Ficha, Rotafolio, Pizarrón de Opciones y Convenio
│   │   ├── EvaluationReport.tsx    # Boleta de 20 criterios + impresión PDF
│   │   ├── HistoryView.tsx         # Historial, métricas y visor de solo lectura
│   │   └── KnowledgeDrawer.tsx     # Administración de Base RAG y aprendizajes
│   ├── lib/                        # cases, stageStructure, damStructure, rubric, gauntletChallenges, prompts, gemini, rag, speech, storage
│   └── types/mediation.ts          # Contratos TypeScript y esquemas Zod
├── .env.example                    # Plantilla de variables de entorno
├── CONTRIBUTING.md
├── SECURITY.md
└── LICENSE                         # MIT
```

---

## Inicio rápido en local

**Requisitos:** Node.js `>= 20` y una API Key gratuita de [Google AI Studio](https://aistudio.google.com/apikey).

```bash
# 1. Clonar el repositorio
git clone https://github.com/ThomasTixerina/mediacion-masc.git
cd mediacion-masc

# 2. Instalar dependencias
npm install

# 3. Crear archivo de entorno local
cp .env.example .env.local
# Edita .env.local y agrega tu GEMINI_API_KEY

# 4. Iniciar servidor de desarrollo
npm run dev
```

Abre `http://localhost:3000` en tu navegador (recomendado **Chrome** o **Edge** para soporte completo de micrófono y voz).

> Sin configurar Supabase, el simulador funciona directamente en **modo local** (sesiones e historial en `localStorage`, sin pantalla de login). Para activar **Supabase Auth y Base RAG vectorial**, sigue [docs/INSTALACION-Y-DESPLIEGUE.md](docs/INSTALACION-Y-DESPLIEGUE.md).

---

## Variables de entorno

| Variable | Requerida | Descripción |
| :--- | :---: | :--- |
| `GEMINI_API_KEY` | **Sí** | Clave de Google AI Studio para simulación de partes, generación de casos, transcripción y evaluación. |
| `NEXT_PUBLIC_SUPABASE_URL` | No | URL del proyecto Supabase (activa Auth + RAG `pgvector`). |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | No | Llave pública *publishable / anon* de Supabase. |
| `GEMINI_FLASH_MODEL` | No | Sobrescribe el modelo principal de baja latencia en sala. |
| `GEMINI_PRO_MODEL` | No | Sobrescribe el modelo de evaluación final. |
| `GEMINI_TRANSCRIBE_MODEL` | No | Sobrescribe el modelo de transcripción de audio. |

---

## Comandos disponibles

| Comando | Descripción |
| :--- | :--- |
| `npm run dev` | Inicia el servidor de desarrollo en `http://localhost:3000` |
| `npm run build` | Genera la compilación de producción |
| `npm run start` | Sirve la compilación de producción |
| `npx tsc --noEmit` | Verifica tipos de TypeScript sin emitir archivos |

---

## Despliegue en Vercel

1. Importa el repositorio en [Vercel](https://vercel.com).
2. Agrega `GEMINI_API_KEY` (y opcionalmente las variables de Supabase) en **Settings → Environment Variables**.
3. Despliega con el preset automático de **Next.js** (`npm run build`). La ruta `/api/tts` usa runtime Node.js (`serverExternalPackages: ["msedge-tts"]`).
4. Si activas Supabase Auth, agrega tu dominio de producción en **Authentication → URL Configuration**.

Consulta todos los detalles y resolución de problemas en [docs/INSTALACION-Y-DESPLIEGUE.md](docs/INSTALACION-Y-DESPLIEGUE.md).

---

## Contribuir

Las mejoras en casos prácticos, precisión pedagógica, accesibilidad y rendimiento son bienvenidas. Revisa [CONTRIBUTING.md](CONTRIBUTING.md) antes de enviar un Pull Request.

## Seguridad y privacidad

Nunca subas claves reales ni datos personales reales de casos. Para reportar vulnerabilidades o dudas de privacidad, revisa [SECURITY.md](SECURITY.md).

## Licencia

Distribuido bajo la licencia [MIT](LICENSE).
