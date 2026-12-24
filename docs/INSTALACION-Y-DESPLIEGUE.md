# Guía de instalación, Supabase y despliegue

Esta guía cubre tanto el **modo local rápido** (solo Gemini) como el **modo completo** (con Supabase Auth + Base RAG vectorial `pgvector`) y el **despliegue en Vercel**.

---

## 1. Requisitos previos

- **Node.js `>= 20`** y `npm`.
- Una **API Key de Google Gemini** (puedes crearla en [Google AI Studio](https://aistudio.google.com/apikey)).
- Navegador **Google Chrome** o **Microsoft Edge** (recomendado para reconocimiento de voz y micrófono).
- *(Opcional)* Una cuenta gratuita en [Supabase](https://supabase.com) para habilitar autenticación y memoria vectorial RAG persistente.

---

## 2. Instalación local (modo rápido sin Supabase)

```bash
git clone https://github.com/ThomasTixerina/mediacion-masc.git
cd mediacion-masc
npm install
cp .env.example .env.local
```

Edita `.env.local` y completa únicamente:

```env
GEMINI_API_KEY=tu_clave_de_google_ai_studio
```

Inicia la aplicación:

```bash
npm run dev
```

Abre `http://localhost:3000`. En este modo:
- No se solicita login.
- Las sesiones, casos personalizados e historial se guardan en `localStorage` del navegador.
- Todas las funciones de **Sala de Mediación, Mesa Viva, Voz Neural MX, Rotafolio, Convenio, `/guia` y Boleta de 20 Criterios** están disponibles.

---

## 3. Configuración completa con Supabase (Auth + Base RAG `pgvector`)

### Paso 3.1: Crear proyecto y obtener llaves

1. Crea un nuevo proyecto en [Supabase](https://supabase.com).
2. Ve a **Project Settings → API** (o **API Keys**).
3. Copia:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **Publishable / anon key** → `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
4. Agrégalas en `.env.local` y reinicia `npm run dev`.

> Nunca uses la llave `service_role` en variables `NEXT_PUBLIC_*`.

### Paso 3.2: Ejecutar el esquema SQL (`pgvector`)

1. Abre **SQL Editor → New query** en tu panel de Supabase.
2. Copia y pega el contenido completo de [supabase/schema.sql](../supabase/schema.sql).
3. Ejecuta el script (**Run**). Esto creará:
   - Extensión `vector` (`pgvector`).
   - Tablas `rag_knowledge_chunks` y `rag_learnings` (vectores de **768 dimensiones** compatibles con `gemini-embedding-001`).
   - Políticas **Row Level Security (RLS)** para aislar notas y aprendizajes por usuario.
   - Índices HNSW de similitud coseno.
   - Función RPC `match_rag_context`.

### Paso 3.3: Configurar URLs de autenticación

En **Authentication → URL Configuration**:
- **Site URL:** `http://localhost:3000` (o tu dominio de producción en Vercel).
- **Redirect URLs:** agrega:
  - `http://localhost:3000/auth/callback`
  - `http://localhost:3000/auth/confirm`
  - `https://tu-dominio.vercel.app/auth/callback`
  - `https://tu-dominio.vercel.app/auth/confirm`

### Paso 3.4: Sincronizar la Base Oficial MASC en RAG

1. Inicia sesión en `/login`.
2. Desde el **Lobby**, abre **Base RAG**.
3. En la pestaña **Base Experta RAG**, pulsa **«Sincronizar Base Oficial MASC»**.
   - Esto vectoriza e indexa de forma idempotente los bloques de `src/lib/ragSeedData.ts` (LGMASC, las 6 etapas, Caucus y Rúbrica PJNL) usando `gemini-embedding-001`.

---

## 4. Despliegue en Vercel

1. Sube tu repositorio a GitHub.
2. En [Vercel](https://vercel.com), selecciona **Add New → Project** e importa el repositorio.
3. En **Environment Variables**, configura:
   - `GEMINI_API_KEY` *(obligatoria)*
   - `NEXT_PUBLIC_SUPABASE_URL` *(opcional)*
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` *(opcional)*
4. Mantén el preset **Next.js** (`npm run build`).
   - `next.config.ts` ya declara `serverExternalPackages: ["msedge-tts"]` para que la voz neural funcione correctamente en runtime Node.js.
5. Pulsa **Deploy**.
6. Si activaste Supabase, actualiza **Site URL** y **Redirect URLs** en Supabase con la URL final de Vercel.

---

## 5. Solución de problemas frecuentes

| Síntoma | Causa probable | Solución |
| :--- | :--- | :--- |
| Aviso *«Falta configurar GEMINI_API_KEY»* | Falta `.env.local` o no reiniciaste el servidor | Verifica `.env.local` en la raíz y reinicia `npm run dev`. |
| El micrófono no capta audio | Permiso bloqueado o micrófono incorrecto en el SO | Permite acceso al micrófono en la barra de direcciones de Chrome/Edge y revisa el dispositivo de entrada en Windows/macOS. |
| Los avatares suenan con voz robótica | `msedge-tts` tuvo corte de red o timeout (`4.5s`) | Revisa el botón **`⚙ Ajustes → Motor de voz`** y confirma que **Voz Neural MX** esté activa; el respaldo local evita interrumpir la sesión. |
| En *Mesa Viva* se corta muy rápido o tarda mucho | Sensibilidad de pausa inadecuada | Abre **`⚙ Ajustes`** en la barra superior de la sala y cambia la pausa entre `2.0s`, `3.0s` y `4.5s`. |
| Error `401` al llamar `/api/*` | Sesión expirada con Supabase Auth activo | Vuelve a iniciar sesión en `/login`. |
| Error `match_rag_context` en RAG | Falta ejecutar `supabase/schema.sql` | Ejecuta el SQL completo en Supabase y recarga la pestaña **Base RAG**. |
