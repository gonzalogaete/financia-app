# Finan-014 — Migración de metas y aportes

| Campo | Valor |
|---|---|
| **Estado** | backlog |
| **Tipo** | feat |
| **Sprint** | 1 |
| **Creado** | 2026-10-08 |
| **Iniciado** | — |
| **Cerrado** | — |
| **Depende de** | Finan-013 |

## Descripción

Metas de ahorro en CLP, USD o UF (`goals`) y sus aportes (`goal_contributions`), ligadas opcionalmente a un sobre de ahorro y a una cuenta.

## Criterios de aceptación

- [ ] `goals` (objetivo en su moneda, fecha objetivo, sobre y cuenta asociados, visibilidad) y `goal_contributions` (monto, moneda, `amount_clp` congelado), con RLS y FK compuestas
- [ ] Lo privado solo lo ve su dueño
- [ ] Prueba de humo ampliada para las tablas nuevas
- [ ] Migración aplicada en dev; tipos regenerados

## Notas técnicas

- D-006, D-007. El avance se calcula convirtiendo lo ahorrado (en CLP) con la tasa del día.

## Resultado

_Se completa al cerrar el ticket._
