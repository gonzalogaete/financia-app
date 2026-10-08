# Finan-013 — Migración del núcleo: cuentas, sobres, períodos, ingresos y movimientos

| Campo | Valor |
|---|---|
| **Estado** | backlog |
| **Tipo** | feat |
| **Sprint** | 1 |
| **Creado** | 2026-10-08 |
| **Iniciado** | — |
| **Cerrado** | — |
| **Depende de** | Finan-008 |

## Descripción

Tablas que sostienen el presupuesto: reglas de pago, feriados, tasas de cambio, cuentas, grupos y sobres, períodos, ingresos del período, asignaciones, movimientos y saldos entre miembros. Con RLS, FK compuestas (D-023) y las reglas de privacidad de D-024 en la DB.

## Criterios de aceptación

- [ ] Tablas `member_pay_rules`, `holidays`, `exchange_rates`, `accounts`, `category_groups`, `categories`, `budget_periods`, `period_incomes`, `budget_allocations`, `transactions` y `settlements`, todas con RLS
- [ ] FK compuestas `(household_id, …)` en todas las referencias entre tablas de dominio
- [ ] Triggers: al crear un hogar se crean los 4 grupos; al unirse un miembro se crea su sobre personal privado
- [ ] Trigger en `transactions`: `amount_clp` se calcula en la DB (CLP directo; USD con la tasa vigente) y lo privado solo va al sobre personal propio
- [ ] RPC `ensure_period(household, fecha)` crea el período según `cycle_start_day`, copia las asignaciones del anterior y los ingresos esperados de las reglas de pago
- [ ] Prueba de humo ampliada (`rls-smoke.mjs`): A no lee ni escribe datos de B en las tablas nuevas; un miembro no ve lo privado del otro; no se puede apuntar a la cuenta de otro hogar
- [ ] Migración aplicada en dev; tipos regenerados

## Notas técnicas

- D-004, D-006, D-018, D-023, D-024. Feriados de Chile 2026–2027 cargados en la migración (verificarlos con la fuente oficial al configurar las reglas de pago).
- Prod: la migración se aplica en prod solo con confirmación de Gonzalo.

## Resultado

_Se completa al cerrar el ticket._
