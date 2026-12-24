# Guía de contribución

¡Gracias por tu interés en mejorar el **Simulador de Entrenamiento en Mediación (MASC México · LGMASC)**!

## Cómo contribuir

1. Haz un **fork** del repositorio y crea una rama descriptiva:
   ```bash
   git checkout -b feat/nombre-de-la-mejora
   ```
2. Realiza cambios enfocados y fáciles de revisar.
3. Verifica que todo compile y pase tipos localmente:
   ```bash
   npx tsc --noEmit
   npm run build
   ```
4. Abre un **Pull Request** explicando:
   - Qué problema resuelve o qué mejora aporta.
   - Qué pantallas, rutas API o criterios de la rúbrica afecta.
   - Cómo probaste el cambio (incluyendo capturas si modifica la interfaz).

## Reglas clave del proyecto

### 1. Precisión pedagógica y legal (LGMASC)
- Todo cambio a subetapas (`src/lib/stageStructure.ts`, `src/lib/damStructure.ts`), retos Gauntlet (`src/lib/gauntletChallenges.ts`) o criterios de evaluación (`src/lib/rubric.ts`) debe mantener coherencia con la **LGMASC** y la **Rúbrica Oficial de 20 Criterios**.
- Respeta la escala permitida (`0 / 1 / 4 / 5 / N/A`) y las fórmulas secuenciales A/B/C/D.
- Mantén el aislamiento estricto de confidencialidad en **Caucus** (la contraparte no puede recibir datos privados no autorizados).

### 2. Casos de mediación anonimizados
- **Nunca** agregues casos con nombres reales, domicilios, expedientes judiciales reales, teléfonos ni datos identificables.
- Todo caso nuevo o de ejemplo debe ser ficticio o completamente anonimizado, con una **ZOPA** coherente.

### 3. Sistema de diseño e interfaz
- Respeta la paleta cálida institucional definida en el proyecto:
  - Fondo piedra arenisca: `#FBF9F6`
  - Superficies/tarjetas: `#FFFFFF` y `#F5F3F0`
  - Bordes sutiles: `#DFD9D4`
  - Primario (Terracota Institucional): `#5E1700` (hover `#7C2D12`)
  - Secundario (Verde Azulado Sereno): `#006A63` (contenedor `#D8F3EF`)
  - Terciario / Caucus (Azul Profundo): `#00334F` (contenedor `#E0EFF8`)
  - Tipografías: `Fraunces` (títulos), `DM Sans` (interfaz y chat), `JetBrains Mono` (números tabulares).
- Evita saturar la **Sala de Mediación**: prioriza las partes, la transcripción y los controles de voz, manteniendo herramientas secundarias en el cajón bajo demanda.

### 4. TypeScript y validación
- Mantén esquemas **Zod** sincronizados con los tipos en `src/types/mediation.ts`.
- No subas archivos `.env.local`, `logs/` ni llaves API.

## Reportar errores o proponer mejoras

Abre un **Issue** indicando:
- Paso a paso para reproducir el problema.
- Navegador y sistema operativo (clave para bugs de audio/micrófono).
- Etapa de mediación (`1–6`) y modalidad (`Estándar` / `Gauntlet`, `Tutor` / `Examen`).
