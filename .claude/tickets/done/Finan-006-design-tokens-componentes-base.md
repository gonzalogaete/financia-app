# Finan-006 — Design tokens y componentes base desde la maqueta v1

| Campo | Valor |
|---|---|
| **Estado** | done |
| **Tipo** | feat |
| **Sprint** | 0 |
| **Creado** | 2026-10-07 |
| **Iniciado** | 2026-10-08 |
| **Cerrado** | 2026-10-08 |
| **Depende de** | Finan-002; aprobación de la maqueta v1 (D-017) |

## Descripción

Llevar a código el lenguaje visual de la maqueta: Tailwind instalado, tokens (colores, radios, tipografías) y los componentes base que se repiten en todas las pantallas.

## Criterios de aceptación

- [x] Tailwind configurado con tokens: `bg #F4F2FA`, `surface #FFFFFF`, `ink #1B1530`, `muted #5E5873`, `accent #5B3FD9`, `warn #E8890C`, `over #B42318` + paleta de sobres
- [x] Fuentes Bricolage Grotesque y Manrope (auto-hospedadas) con `tabular-nums` en los montos
- [x] Componentes: `Button`, `Card`, `Amount`, `SegmentedControl`, `Chip`, `CategoryIcon`, `ProgressBar` con marcador de ritmo y estados `ok | warn | over`
- [x] `ProgressBar` calcula su estado a partir de `(gastado, asignado, ritmo)` con tests unitarios para los 3 estados y para el borde `gastado > asignado`
- [x] Página `/dev/ui` (solo en desarrollo) que muestra los componentes
- [x] Contraste de texto AA verificado en los tokens

## Notas técnicas

- Referencia: https://claude.ai/artifact/PtrLeHY6ebYxPrsBNETGRF
- Umbral de "sobre el ritmo": avance > ritmo + 3 puntos (`PACE_TOLERANCE`, configurable).

## Resultado

- **Qué se hizo:**
  - **Tailwind 4** con `@tailwindcss/vite`. Los tokens viven en un solo lugar, el `@theme` de `src/styles.css`: colores base, estados, segmentos de la dona, paleta de 7 tonos de sobre y radios `tile` / `card` / `hero`.
  - **Fuentes** auto-hospedadas con `@fontsource-variable` (sin Google Fonts en tiempo de ejecución: mejor para la PWA offline y la privacidad).
  - **Componentes** en `src/components/ui/`: `Button`, `Card`, `Amount`, `SegmentedControl` (botones `aria-pressed` en un `group`), `Chip`, `Icon` (los 18 íconos de trazo de la maqueta), `CategoryIcon`, `ProgressBar` (rol `progressbar`, `aria-valuetext` en CLP, marcador de ritmo, variante `onAccent`) y `DistributionDonut` (dona D-018, con `role="img"` y un resumen accesible).
  - **Lógica pura** con tests: `lib/pace.ts` (perfiles `linear` / `front_loaded` / `eventual` y `envelopeState`, D-018, adelantado del Sprint 2 porque `ProgressBar` lo necesita), `lib/donut.ts` (`conic-gradient` a partir de montos) y `lib/cn.ts`.
  - **`/dev/ui`:** reproduce el héroe, la dona, los sobres y los controles con los datos de la maqueta. En producción no se registra: el import dinámico desaparece del bundle (verificado buscando el texto en `dist/`).
- **Fuera de alcance:** Radix/shadcn no se instaló, porque ninguno de estos componentes lo necesita. Se agrega cuando haga falta un diálogo, un menú o un popover (D-002 sigue vigente).
- **Archivos tocados:** `app/package.json`, `app/package-lock.json`, `app/vite.config.ts`, `app/vitest.setup.ts`, `app/src/styles.css`, `app/src/styles.test.ts`, `app/src/lib/{pace,donut,cn}.ts` + tests, `app/src/components/ui/*`, `app/src/routes/{DevUiPage,HomePage}.tsx`, `app/src/router.tsx`, `.claude/{CLAUDE,TODO,CONTEXT,LESSONS}.md`.
- **Commit:** `feat(Finan-006): design tokens, fuentes y componentes base de la maqueta`.
- **Cómo se verificó:** `typecheck`, `lint`, `format:check` y `build` en verde; `test` con 8 archivos y 53 tests, incluidos 19 pares de contraste ≥ 4,5:1 calculados desde `styles.css` y los casos de ritmo de la maqueta (Supermercado ok, Comida fuera y Ocio warn, Suscripciones over).
