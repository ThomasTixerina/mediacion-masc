# Índice maestro de documentación

Bienvenido a la documentación del **Simulador de Entrenamiento en Mediación (MASC México · LGMASC)**. Usa este índice para ir directo a la guía que necesitas según tu perfil.

---

## Para personas facilitadoras y estudiantes

| Guía | Qué encontrarás |
| :--- | :--- |
| [GUIA-DE-USO.md](GUIA-DE-USO.md) | Recorrido completo: Login, Lobby, Sala de Mediación (Riel Lateral y Mesa Viva), Caucus, Rotafolio/Pizarrón de Opciones, Convenio, Guía sincronizada (`/guia`), Boleta de 20 Criterios, Historial y Base RAG. |
| [METODOLOGIA-MASC-Y-RUBRICA.md](METODOLOGIA-MASC-Y-RUBRICA.md) | Índice oficial de las **6 etapas (`1.1–6.7`)**, compuertas obligatorias, protocolo de **Caucus (`C.1–C.8`)**, **Preguntas Mágicas**, artículos clave LGMASC (`6 fr. IV`, `97`, `98`), **20 criterios PJNL** y fórmulas A/B/C/D. |

---

## Para instalación, Supabase y despliegue

| Guía | Qué encontrarás |
| :--- | :--- |
| [../README.md](../README.md) | Resumen ejecutivo, características, estructura del proyecto e inicio rápido en 4 pasos. |
| [INSTALACION-Y-DESPLIEGUE.md](INSTALACION-Y-DESPLIEGUE.md) | Requisitos, ejecución local (modo rápido y modo completo con Supabase), configuración de `schema.sql`, Auth URLs, sincronización RAG, despliegue en Vercel y solución de problemas. |
| [../supabase/schema.sql](../supabase/schema.sql) | Script SQL idempotente con `pgvector`, tablas `rag_knowledge_chunks` y `rag_learnings`, políticas RLS y función RPC `match_rag_context`. |
| [../.env.example](../.env.example) | Plantilla de variables de entorno documentadas. |

---

## Para desarrolladores y colaboradores

| Guía | Qué encontrarás |
| :--- | :--- |
| [ARQUITECTURA.md](ARQUITECTURA.md) | Arquitectura Next.js App Router, endpoints `/api/*`, fallback multi-modelo Gemini, aislamiento de memoria en Caucus, pipeline de voz neural (`msedge-tts`) + *Echo Guard*, avatares procedurales y tokens de diseño. |
| [../CONTRIBUTING.md](../CONTRIBUTING.md) | Flujo de Pull Requests, estándares de código, reglas pedagógicas/legales y checklist previo. |
| [../SECURITY.md](../SECURITY.md) | Manejo de secretos, RLS, anonimización de casos y reporte privado de vulnerabilidades. |
| [../LICENSE](../LICENSE) | Licencia MIT. |

---

## Rutas principales de la aplicación

| Ruta | Propósito |
| :--- | :--- |
| `/` | Aplicación principal: **Lobby**, **Sala de Mediación**, **Boleta de Evaluación** e **Historial**. |
| `/login` | Inicio de sesión, registro y enlace mágico (cuando Supabase Auth está configurado). |
| `/guia` | **Guía Paso a Paso** sincronizada en tiempo real con la sala (Etapas 1–6, Caucus y Rúbrica). |
| `/api/health` | Verifica disponibilidad de `GEMINI_API_KEY` y configuración de Supabase. |
