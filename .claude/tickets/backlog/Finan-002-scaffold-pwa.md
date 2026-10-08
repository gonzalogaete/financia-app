# Finan-002 — Scaffold de la PWA (Vite + React + TS)

| Campo | Valor |
|---|---|
| **Estado** | backlog |
| **Tipo** | chore |
| **Sprint** | 0 |
| **Creado** | 2026-10-07 |
| **Iniciado** | — |
| **Cerrado** | — |
| **Depende de** | Finan-001 |

## Descripción

Crear el proyecto frontend en `app/` con Vite + React 18 + TypeScript strict, ESLint, Prettier, Vitest + Testing Library, TanStack Router y TanStack Query, con una ruta de inicio mínima.

## Criterios de aceptación

- [ ] `npm run dev` levanta la app en `localhost:5173`
- [ ] `npm run build` genera `dist/` sin errores
- [ ] `npm run typecheck`, `npm run lint` y `npm run test` pasan
- [ ] Un test de humo renderiza la ruta `/`
- [ ] Estructura de carpetas `src/features`, `src/components/ui`, `src/lib`, `src/routes` según CLAUDE.md
- [ ] `lib/money.ts` con `formatMoney(amountMinor, currency)` para CLP, USD y CLF, más tests (incluye `$1.234.567`, `US$1.234,56`, `41.114,5400 UF`)
- [ ] AGENT.md §7 actualizado con los comandos reales

## Notas técnicas

- D-002, D-006, D-015.
- `tsconfig` con `strict`, `noUncheckedIndexedAccess` y alias `@/` → `src/`.

## Resultado

_Se completa al cerrar el ticket._
