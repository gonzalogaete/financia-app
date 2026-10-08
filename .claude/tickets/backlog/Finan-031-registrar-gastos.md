# Finan-031 — Registrar gastos y ver los movimientos

| Campo | Valor |
|---|---|
| **Estado** | backlog |
| **Tipo** | feat |
| **Sprint** | 1 |
| **Creado** | 2026-10-08 |
| **Iniciado** | — |
| **Cerrado** | — |
| **Depende de** | Finan-028, Finan-030 |

## Descripción

Anotar un gasto, un ingreso o una transferencia en segundos (pantalla "Agregar" de la maqueta) y verlos en la lista de Movimientos, con edición y borrado.

## 1. Tabla

Ya existe en dev (Finan-013): `transactions` (la DB fija el autor, calcula `amount_clp` y valida que lo privado solo vaya al sobre personal propio). Se valida a través de la pantalla.

## 2. Consumo desde el backend

- `features/transactions/api.ts`: `useTransactions(periodo, filtros)`, `useCreateTransaction` (con `id` generado en el cliente para la actualización optimista), `useUpdateTransaction` y `useDeleteTransaction` (borrado lógico con `deleted_at`).
- Al guardar se invalidan las queries del período (Presupuesto y, después, Inicio).

## 3. Interfaz de usuario

- **Agregar** (botón "+"): teclado numérico, Gasto / Ingreso / Transferencia, sobre, cuenta, quién pagó, compartido o privado (privado → tu sobre personal) y fecha ("Hoy" por defecto).
- **Movimientos**: lista del período agrupada por día con su total; cada fila con comercio, sobre, quién pagó y cuenta; filtros Todos / Compartidos / Privados; tocar una fila para editar o borrar.

## Criterios de aceptación

- [ ] Gasto, ingreso y transferencia se guardan y aparecen al instante en Movimientos
- [ ] Privado: no se puede elegir un sobre compartido; Ayleen no lo verá (lo comprueba la DB)
- [ ] Editar y borrar con confirmación; lo borrado desaparece de la lista
- [ ] Si la DB rechaza algo, se muestra un mensaje claro y la lista vuelve a su estado real
- [ ] Tests del teclado numérico, del formulario y de la lista; typecheck, lint y build en verde

## Cómo probarlo (Gonzalo)

1. "+" → $18.490, Supermercado, Banco de Chile, pagó Gonzalo, compartido → Guardar.
2. Movimientos → aparece bajo "Hoy" con su total.
3. Registrar un gasto privado de $15.990 → solo aparece en el filtro "Privados", en tu sobre personal.
4. Editar el monto del primero y borrar el segundo.

## Notas técnicas

- D-006, D-024. Por ahora solo CLP; el dólar llega en Finan-026.
- "Por confirmar" (gastos detectados en correos) llega con la ingesta del Sprint 4.

## Resultado

_Se completa al cerrar el ticket._
