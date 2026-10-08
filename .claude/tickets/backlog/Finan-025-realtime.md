# Finan-025 — Sincronización en tiempo real entre dispositivos

| Campo | Valor |
|---|---|
| **Estado** | backlog |
| **Tipo** | feat |
| **Sprint** | 1 |
| **Creado** | 2026-10-08 |
| **Iniciado** | — |
| **Cerrado** | — |
| **Depende de** | Finan-027, Finan-031 |

## Descripción

Si Ayleen anota un gasto en su iPhone, el PC de Gonzalo lo muestra al instante, sin recargar.

## 1. Tabla

**Nueva migración:** agregar `transactions`, `budget_allocations`, `period_incomes`, `categories`, `accounts`, `settlements` y `goal_contributions` a la publicación `supabase_realtime`. Realtime respeta la RLS: nadie recibe cambios de otro hogar ni lo privado de otro miembro.

## 2. Consumo desde el backend

- `useHouseholdRealtime(householdId)`: un canal por hogar con `postgres_changes` filtrado por `household_id`, que invalida solo las queries del dominio tocado (gastos → Movimientos e Inicio; asignaciones → Presupuesto e Inicio…). Se reconecta al volver a la app.

## 3. Interfaz de usuario

- Sin pantallas nuevas: las existentes se actualizan solas.
- Indicador discreto "sincronizado" en la barra lateral del escritorio (maqueta: "Gonzalo y Ayleen · sincronizado").

## Criterios de aceptación

- [ ] Un gasto creado en una sesión aparece en la otra en menos de 2 segundos
- [ ] Un gasto privado no dispara cambios visibles en la sesión del otro miembro
- [ ] Al volver a la app después de un rato, los datos se refrescan

## Cómo probarlo (Gonzalo)

1. Abrir la app en el PC (tú) y en el iPhone de Ayleen (ella), en Movimientos.
2. Ayleen anota un gasto → aparece en tu PC sin recargar.
3. Ella anota uno privado → a ti no te aparece.

## Notas técnicas

- D-003. Realtime en el plan Free: 200 conexiones simultáneas, de sobra para el hogar.

## Resultado

_Se completa al cerrar el ticket._
