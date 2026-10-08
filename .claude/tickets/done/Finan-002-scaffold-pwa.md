# Finan-002 — Scaffold de la PWA (Vite + React + TS)

| Campo | Valor |
|---|---|
| **Estado** | done |
| **Tipo** | chore |
| **Sprint** | 0 |
| **Creado** | 2026-10-07 |
| **Iniciado** | 2026-10-08 |
| **Cerrado** | 2026-10-08 |
| **Depende de** | Finan-001 |

## Descripción

Crear el proyecto frontend en `app/` con Vite + React + TypeScript strict, ESLint, Prettier, Vitest + Testing Library, TanStack Router y TanStack Query, con una ruta de inicio mínima.

## Criterios de aceptación

- [x] `npm run dev` levanta la app en `localhost:5173`
- [x] `npm run build` genera `dist/` sin errores
- [x] `npm run typecheck`, `npm run lint` y `npm run test` pasan
- [x] Un test de humo renderiza la ruta `/`
- [x] Estructura de carpetas `src/features`, `src/components/ui`, `src/lib`, `src/routes` según CLAUDE.md
- [x] `lib/money.ts` con `formatMoney(amountMinor, currency)` para CLP, USD y CLF, más tests (`$1.234.567`, `US$1.234,56`, `449,96 UF`)
- [x] AGENT.md §7 actualizado con los comandos reales

## Notas técnicas

- D-002, D-006, D-015, D-019.
- `tsconfig` con `strict`, `noUncheckedIndexedAccess` y alias `@/` → `src/`.

## Resultado

- **Qué se hizo:** proyecto en `app/`, armado a mano (sin `create-vite`, para evitar sus prompts interactivos), con React 19, Vite 8, TS 6, Vitest 5 + jsdom + Testing Library, ESLint 10 (flat config + typescript-eslint + react-hooks + react-refresh + prettier), Prettier y Node 24 (`.nvmrc`). El router de TanStack se define en código, con la fábrica `createAppRouter({ history })` para poder testearlo con memory history. `QueryClient` va con `staleTime` de 30 s.
- **`formatMoney`:** recibe enteros en unidad mínima (rechaza los que no lo son) y usa `Intl.NumberFormat('es-CL', { useGrouping: 'always' })` para que `$1.234` agrupe también con 4 dígitos. Muestra 2 decimales por defecto para la UF (`449,96 UF`) y acepta `decimals: 4`.
- **Cambio respecto al criterio original:** el ejemplo `41.114,5400 UF` del ticket estaba mal planteado (ese número es el *valor* de la UF en CLP, no un monto en UF). Se reemplazó por `449,96 UF`.
- **Archivos tocados:** `app/**` (package.json, package-lock.json, tsconfig.json, vite.config.ts, vitest.setup.ts, eslint.config.js, .prettierrc.json, .prettierignore, .nvmrc, index.html, src/main.tsx, src/router.tsx, src/router.test.tsx, src/routes/HomePage.tsx, src/lib/money.ts, src/lib/money.test.ts, src/styles.css, READMEs de carpetas), `.claude/{DECISIONS,CLAUDE,AGENT,LESSONS,TODO}.md`.
- **Commit:** `chore(Finan-002): scaffold de la PWA con Vite, React 19 y TypeScript`.
- **Cómo se verificó:** `typecheck`, `lint`, `format:check`, `test` (2 archivos, 11 tests) y `build` en verde. `vite --port 5173` respondió HTTP 200 con `<title>Financia</title>`.
