# Finan-020 — Movimientos: lista, filtros, edición, balance y saldar

| Campo | Valor |
|---|---|
| **Estado** | discarded |
| **Tipo** | feat |
| **Sprint** | 1 |
| **Creado** | 2026-10-08 |
| **Iniciado** | — |
| **Cerrado** | 2026-10-08 |
| **Depende de** | Finan-017 |

## Descripción

Lista del período agrupada por día, filtros (todos, compartidos, privados), búsqueda, edición y borrado, bandeja "Por confirmar" y balance entre miembros con la acción "Saldar".

## Criterios de aceptación

- [ ] Agrupado por día con total diario; cada fila muestra sobre, quién pagó y cuenta
- [ ] Editar y borrar (borrado lógico) un movimiento
- [ ] Balance del período y registro de un saldo (`settlements`)
- [ ] Los movimientos `pending` se confirman o cambian de sobre

## Resultado

**Descartado el 2026-10-08 (D-026: tickets verticales tabla → backend → interfaz).** Repartido entre Finan-031 (lista, filtros, edición y borrado) y Finan-033 (balance y "Saldar"). "Por confirmar" llega con la ingesta del Sprint 4.
