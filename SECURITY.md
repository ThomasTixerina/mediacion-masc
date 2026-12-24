# Política de seguridad y privacidad

## Versiones soportadas

Este repositorio mantiene soporte activo sobre la rama principal (`main`).

## Manejo de secretos y credenciales

- **Nunca** subas `.env.local` ni llaves privadas (`GEMINI_API_KEY`, `service_role`, tokens OAuth) al repositorio.
- Utiliza únicamente `.env.example` como plantilla sin valores reales.
- En Supabase, el cliente web solo debe usar la llave pública (`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`). El acceso a las tablas `rag_knowledge_chunks` y `rag_learnings` está protegido mediante **Row Level Security (RLS)** (consulta [supabase/schema.sql](supabase/schema.sql)).
- Si detectas una clave expuesta en el historial o en un PR, rótela inmediatamente en Google AI Studio / Supabase.

## Privacidad en casos de mediación

- **No ingreses datos personales reales** (nombres completos reales, CURP, RFC, direcciones, teléfonos, datos de menores ni números de expediente) en el creador de casos libres ni en la Base RAG.
- Todos los conflictos reales utilizados para práctica deben estar **100% anonimizados**.
- El texto enviado a la sala, transcripción y evaluación se procesa mediante la API de Gemini usando la clave configurada por el administrador del despliegue.

## Reportar una vulnerabilidad

Si encuentras una vulnerabilidad de seguridad (fuga de datos entre usuarios, bypass de autenticación, exposición de secretos o inyección):

1. **No** publiques los detalles en un Issue público.
2. Envía un reporte privado usando **GitHub Security Advisories** en la pestaña **Security → Report a vulnerability** del repositorio.
3. Incluye una descripción clara, pasos de reproducción y el impacto estimado.

Revisaremos el reporte y coordinaremos la corrección antes de divulgar cualquier detalle.
