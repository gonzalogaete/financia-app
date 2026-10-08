# Finan-014 — Metas de ahorro en CLP, USD y UF

| Campo | Valor |
|---|---|
| **Estado** | backlog (la capa de tabla ya está aplicada en dev, sin commit) |
| **Tipo** | feat |
| **Sprint** | 1 |
| **Creado** | 2026-10-08 |
| **Iniciado** | 2026-10-08 (solo la migración) |
| **Cerrado** | — |
| **Depende de** | Finan-030, Finan-026 |

## Descripción

Metas como "Pie departamento" en UF, "Fondo de emergencia" en CLP y "Viaje" en USD, con avance convertido con la tasa del día, cuánto falta por mes para llegar a la fecha y registro de aportes. Un gasto en el sobre de ahorro ligado a la meta cuenta como aporte de forma automática.

## 1. Tabla

**Escrita y aplicada en dev el 2026-10-08, sin commit** (`supabase/migrations/20261008050200_goals.sql`): `goals` (objetivo en su moneda, fecha objetivo, sobre de ahorro y cuenta asociados, visibilidad) y `goal_contributions` (monto, moneda, `amount_clp` congelado, aporte o retiro), con RLS y FK compuestas. Función `fx_rate_on(moneda, fecha)`. Trigger: un gasto confirmado en el sobre de una meta crea, actualiza o borra su aporte. **Falta:** ampliar `rls-smoke.mjs` (privacidad, sincronía gasto ↔ aporte) y regenerar los tipos.

## 2. Consumo desde el backend

- `features/goals/api.ts`: `useGoals`, `useGoalContributions`, `useCreateGoal`, `useUpdateGoal`, `useAddContribution` y `useRates` (UF y USD del día).
- `lib/goals.ts`: avance, ahorrado en la moneda elegida, aporte mensual necesario hasta la fecha y fecha estimada al ritmo de lo asignado (con tests usando los números de la maqueta).

## 3. Interfaz de usuario

- Pantalla **Metas** (maqueta): tarjetas con avance, ahorrado y objetivo; selector "Ver en" (su moneda, CLP, UF, USD); nota de cuánto falta por mes.
- "Nueva meta" (nombre, moneda, objetivo, fecha, sobre de ahorro, cuenta) y "Aportar".

## Criterios de aceptación

- [ ] Crear una meta en UF y verla convertida a CLP con la UF del día
- [ ] Un gasto en el sobre de ahorro ligado aparece como aporte; si se borra el gasto, desaparece el aporte
- [ ] Una meta privada solo la ve su dueño
- [ ] Tests de `lib/goals.ts` (1.200 UF, $18.500.000 ahorrados a $41.114,54 → 37,5%) y de la pantalla

## Cómo probarlo (Gonzalo)

1. Metas → Nueva meta → "Pie departamento", 1.200 UF, diciembre 2028, sobre "Pie departamento".
2. Aportar un saldo inicial → ver el % y la nota "necesitan ~X UF/mes".
3. Registrar en "+" un gasto de $1.000.000 en el sobre "Pie departamento" → el avance sube.
4. Cambiar "Ver en" entre UF, CLP y USD.

## Notas técnicas

- D-006, D-007. Depende de las tasas de Finan-026 para la conversión.

## Resultado

_Se completa al cerrar el ticket._
