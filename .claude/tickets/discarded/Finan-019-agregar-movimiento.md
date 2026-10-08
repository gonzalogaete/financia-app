# Finan-019 — Agregar movimiento: gasto, ingreso y transferencia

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

Ingreso rápido como en la maqueta: teclado numérico, sobre, cuenta, quién pagó, compartido o privado, y fecha. Guarda con actualización optimista.

## Criterios de aceptación

- [ ] Gasto, ingreso y transferencia entre cuentas
- [ ] Vista previa del reparto ("Gonzalo $X · Ayleen $Y") según el modo del hogar
- [ ] Privado → va al sobre personal propio y no entra al reparto (D-024)
- [ ] Moneda CLP o USD (el equivalente en CLP lo calcula la DB)
- [ ] Al guardar, Inicio refleja el gasto sin recargar

## Resultado

**Descartado el 2026-10-08 (D-026: tickets verticales tabla → backend → interfaz).** Reemplazado por Finan-031 (registrar gastos y ver los movimientos).
