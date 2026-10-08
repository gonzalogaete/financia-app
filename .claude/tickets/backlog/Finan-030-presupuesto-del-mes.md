# Finan-030 — Presupuesto del mes: sueldos, días de pago y asignación

| Campo | Valor |
|---|---|
| **Estado** | backlog |
| **Tipo** | feat |
| **Sprint** | 1 |
| **Creado** | 2026-10-08 |
| **Iniciado** | — |
| **Cerrado** | — |
| **Depende de** | Finan-029 |

## Descripción

Armar el presupuesto de octubre: cuánto gana cada uno y cuándo le pagan, qué ingresos financian el período y cuánto va a cada sobre, hasta que "Por asignar" quede en $0 (presupuesto base cero).

## 1. Tabla

Ya existe en dev (Finan-013): `member_pay_rules` (día fijo, último día hábil o variable, y sueldo esperado), `holidays`, `budget_periods` (RPC `ensure_period`, que copia las asignaciones del período anterior y los ingresos esperados), `period_incomes` (esperado vs. confirmado) y `budget_allocations`. Columnas del hogar: `cycle_start_day` e `income_lookahead_days`. Se valida a través de la pantalla.

## 2. Consumo desde el backend

- `useCurrentPeriod(householdId)` → RPC `ensure_period` con la fecha de hoy en hora de Chile.
- `usePayRules` / `useUpsertPayRule`, `usePeriodIncomes` / `useConfirmIncome`, `useAllocations` / `useSetAllocation`.
- `lib/dates.ts`: último día hábil del mes con fines de semana y feriados (con tests: octubre de 2026 → 30 oct; diciembre de 2026 → 30 dic por el feriado bancario).

## 3. Interfaz de usuario

- Pantalla **Presupuesto** (maqueta): encabezado del período, "Ingresos que financian octubre" con cada sueldo (esperado o confirmado y su fecha), "Por asignar" y los sobres por grupo con su monto editable.
- Ajustes → **Días de pago**: tu regla y la de Ayleen (por ahora la del owner; la de Ayleen la edita ella al unirse en Finan-027) y el día de inicio del ciclo.
- Confirmar la llegada de un sueldo (monto real y fecha).

## Criterios de aceptación

- [ ] El período actual se crea solo al abrir Presupuesto
- [ ] Reglas de pago editables; el último día hábil se calcula con fines de semana y feriados
- [ ] Editar el monto de cada sobre actualiza "Por asignar" al instante (optimista) y queda guardado
- [ ] Confirmar un sueldo cambia "esperado" a "confirmado"
- [ ] Los sobres personales no se asignan: se muestran como "calculados" (el cálculo llega en Finan-033)
- [ ] Tests de `lib/dates.ts`, de los hooks y de la pantalla; typecheck, lint y build en verde

## Cómo probarlo (Gonzalo)

1. Ajustes → Días de pago: tu regla "variable" con $1.850.000.
2. Presupuesto → aparece octubre con tu ingreso esperado.
3. Asignar los montos de la maqueta (Dividendo $650.000, Supermercado $420.000…) y ver cómo "Por asignar" baja.
4. Confirmar tu sueldo con fecha 29 sep.

## Notas técnicas

- D-008 (período y lookahead), D-018, D-024.
- El modo de reparto y los personales calculados van en Finan-033, cuando Ayleen ya esté en el hogar.

## Resultado

_Se completa al cerrar el ticket._
