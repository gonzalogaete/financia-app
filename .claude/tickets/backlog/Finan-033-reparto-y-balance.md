# Finan-033 — Reparto entre Gonzalo y Ayleen, y balance

| Campo | Valor |
|---|---|
| **Estado** | backlog |
| **Tipo** | feat |
| **Sprint** | 1 |
| **Creado** | 2026-10-08 |
| **Iniciado** | — |
| **Cerrado** | — |
| **Depende de** | Finan-027, Finan-032 |

## Descripción

Con Ayleen en el hogar: elegir cómo se reparte lo compartido (igual, proporcional al sueldo o personalizado), ver cuánto aporta cada uno y cuánto le queda de personal, y saber quién le debe a quién con la opción "Saldar".

## 1. Tabla

Ya existen en dev (Finan-013): `households.split_mode` / `custom_split`, `split_mode_override` en sobres y movimientos, y `settlements`. Se valida a través de las pantallas.

## 2. Consumo desde el backend

- Motor (D-022): reparto con restos mayores, aporte y personal por miembro (D-024) y balance del período descontando los saldos registrados.
- `useUpdateSplitMode`, `useSettlements` y `useCreateSettlement`.

## 3. Interfaz de usuario

- Presupuesto → "Reparto de lo compartido": selector Igual / Proporcional / Personalizado (con ±5%), aporte de cada uno, "Le quedan $X personales" y el aviso si alguien aportaría más que su ingreso.
- Agregar: vista previa "Gonzalo $X · Ayleen $Y" bajo el monto.
- Movimientos: tarjeta "Ayleen le debe $23.400 a Gonzalo" con el botón "Saldar".
- Inicio: "Mi sobre personal $X de $Y" con el monto calculado.

## Criterios de aceptación

- [ ] Tests del motor con la maqueta: proporcional 56,9% / 43,1% → personales $93.900 y $71.100 (suma $165.000)
- [ ] Cambiar el modo se guarda en el hogar y lo ven ambos
- [ ] El balance excluye lo privado y descuenta los saldos registrados
- [ ] "Saldar" registra el pago y el balance queda en $0

## Cómo probarlo (Gonzalo)

1. Con Ayleen en el hogar y los sueldos confirmados, abrir Presupuesto y alternar entre los tres modos.
2. Registrar gastos pagados por cada uno → ver el balance en Movimientos → "Saldar".
3. Ayleen revisa lo mismo desde su iPhone.

## Notas técnicas

- D-009 (reparto), D-024.

## Resultado

_Se completa al cerrar el ticket._
