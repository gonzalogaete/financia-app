# Finan-016 — Motor del presupuesto: libre, ritmo, proyección, dona, reparto y balance

| Campo | Valor |
|---|---|
| **Estado** | discarded |
| **Tipo** | feat |
| **Sprint** | 1 |
| **Creado** | 2026-10-08 |
| **Iniciado** | — |
| **Cerrado** | 2026-10-08 |
| **Depende de** | — |

## Descripción

Módulo TypeScript puro (D-022) que, a partir de los sobres, asignaciones, gastos e ingresos del período, calcula todo lo que muestran Inicio, Presupuesto y Escritorio.

## Criterios de aceptación

- [ ] Libre, usado, esperado del día y proyección según D-018 (incluye los excesos de obligatorios)
- [ ] Estado por sobre (ok / warn / over) y estado de obligatorios (pagado, por pagar, excedido)
- [ ] Dona de 6 trozos que suma el total de ingresos
- [ ] Reparto igual, proporcional y personalizado con restos mayores; personal = ingreso − aporte (D-024)
- [ ] Balance entre miembros (quién le debe a quién), descontando los saldos registrados
- [ ] Serie diaria de gasto acumulado vs. esperado para el escritorio
- [ ] Tests con los números exactos de la maqueta ($573.410 libre, 33% esperado, proyección ≈ $914.400, dona de $3.250.000)

## Resultado

**Descartado el 2026-10-08 (D-026: tickets verticales tabla → backend → interfaz).** El motor del presupuesto se construye dentro de los tickets verticales que lo usan: Finan-032 (Inicio) y Finan-033 (reparto y balance).
