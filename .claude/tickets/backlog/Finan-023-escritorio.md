# Finan-023 — Vista de escritorio

| Campo | Valor |
|---|---|
| **Estado** | backlog |
| **Tipo** | feat |
| **Sprint** | 1 |
| **Creado** | 2026-10-08 |
| **Iniciado** | — |
| **Cerrado** | — |
| **Depende de** | Finan-032, Finan-014 |

## Descripción

En el PC, Inicio se muestra como el escritorio de la maqueta: tarjetas de resumen, dona, gráfico de gasto acumulado vs. esperado con proyección, tabla de sobres y resumen de metas, con navegación entre meses.

## 1. Tabla

No requiere tablas nuevas.

## 2. Consumo desde el backend

- Motor (D-022): serie diaria de gasto acumulado del libre, esperado por día y proyección hasta fin de mes.
- `usePeriodSummary` para cualquier período (anterior / siguiente), no solo el actual.

## 3. Interfaz de usuario

- Desde 1024 px: 4 tarjetas (libre, usado vs. esperado, proyección al cierre, obligatorios), dona, gráfico diario (real, proyección, sobre el libre, línea de esperado y línea del libre; D-025), tabla de sobres y metas.
- Flechas ‹ › para cambiar de período.
- Por debajo de 1024 px, el Inicio móvil queda igual.

## Criterios de aceptación

- [ ] Tests de la serie diaria con los datos de la maqueta
- [ ] Layout de escritorio desde 1024 px, sin scroll horizontal
- [ ] Ir a septiembre muestra los datos de septiembre (si existen)

## Cómo probarlo (Gonzalo)

1. Abrir la app en el PC a pantalla completa → ver el escritorio.
2. Pasar el mouse por las barras del gráfico → ver el monto del día y el esperado.
3. ‹ para ir al mes anterior y › para volver.
4. Achicar la ventana → vuelve el Inicio móvil.

## Notas técnicas

- D-018, D-022, D-025.

## Resultado

_Se completa al cerrar el ticket._
