# Finan-013 — Migración del núcleo: cuentas, sobres, períodos, ingresos y movimientos

| Campo | Valor |
|---|---|
| **Estado** | en validación (Gonzalo), a través de las pantallas de Finan-028 a Finan-033 (D-026) |
| **Tipo** | feat |
| **Sprint** | 1 |
| **Creado** | 2026-10-08 |
| **Iniciado** | 2026-10-08 |
| **Cerrado** | — |
| **Depende de** | Finan-008 |

## Descripción

Tablas que sostienen el presupuesto: reglas de pago, feriados, tasas de cambio, cuentas, grupos y sobres, períodos, ingresos del período, asignaciones, movimientos y saldos entre miembros. Con RLS, FK compuestas (D-023) y las reglas de privacidad de D-024 en la DB.

## Criterios de aceptación

- [x] Tablas `member_pay_rules`, `holidays`, `exchange_rates`, `accounts`, `category_groups`, `categories`, `budget_periods`, `period_incomes`, `budget_allocations`, `transactions` y `settlements`, todas con RLS
- [x] FK compuestas `(household_id, …)` en todas las referencias entre tablas de dominio
- [x] Triggers: al crear un hogar se crean los 4 grupos; al unirse un miembro se crea su sobre personal privado
- [x] Trigger en `transactions`: `amount_clp` se calcula en la DB (CLP directo; USD con la tasa vigente) y lo privado solo va al sobre personal propio
- [x] RPC `ensure_period(household, fecha)` crea el período según `cycle_start_day`, copia las asignaciones del anterior y los ingresos esperados de las reglas de pago
- [x] Prueba de humo ampliada (`rls-smoke.mjs`): A no lee ni escribe datos de B en las tablas nuevas; un miembro no ve lo privado del otro; no se puede apuntar a la cuenta de otro hogar
- [x] Migración aplicada en dev; tipos regenerados

## Notas técnicas

- D-004, D-006, D-018, D-023, D-024. Feriados de Chile 2026–2027 cargados en la migración (verificarlos con la fuente oficial al configurar las reglas de pago).
- Prod: la migración se aplica en prod solo con confirmación de Gonzalo.

## Resultado

- **Qué se hizo:** migración `20261008045650_core_budget.sql` con 11 tablas, todas con RLS y permisos por columna. Triggers: grupos por defecto al crear un hogar, sobre personal al unirse, validación de sobres (personal ⇔ privado), asignaciones (no en personales) y movimientos (autoría forzada, `amount_clp` con la tasa vigente, reglas de privacidad, solo el autor cambia la visibilidad). RPC `ensure_period` con arrastre de asignaciones e ingresos esperados. Backfill para hogares y miembros existentes. Feriados 2026–2027 (verificar con la fuente oficial al configurar reglas de pago).
- **Archivos tocados:** `supabase/migrations/20261008045650_core_budget.sql`, `supabase/scripts/rls-smoke.mjs`, `app/src/lib/database.types.ts`, `.claude/CLAUDE.md`, `.claude/LESSONS.md` (L-009), `.claude/TODO.md`.
- **Commit:** `feat(Finan-013): núcleo del presupuesto con RLS, FK compuestas y reglas de privacidad`
- **Cómo se verificó:** `db push` en dev; `migration list` coincide; `supabase db lint` sin errores; `rls-smoke.mjs` 47/47 PASS (incluye un segundo miembro del mismo hogar, FK compuestas entre hogares, USD con y sin tasa, y que el cliente no puede fijar `created_by`). typecheck, lint, format y 57 tests en verde.
- **Prod:** **no aplicada.** Se aplica con confirmación de Gonzalo, junto con el resto del Sprint 1.
