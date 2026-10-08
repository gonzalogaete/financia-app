# Finan-032 — Inicio: libre, ritmo, proyección y dona

| Campo | Valor |
|---|---|
| **Estado** | backlog |
| **Tipo** | feat |
| **Sprint** | 1 |
| **Creado** | 2026-10-08 |
| **Iniciado** | — |
| **Cerrado** | — |
| **Depende de** | Finan-031 |

## Descripción

La pantalla principal de la maqueta, calculada con los datos reales del período: "Libre para el día a día", la dona "¿Dónde está el sueldo?", el aviso de proyección, los sobres del día a día con su marcador de ritmo, los obligatorios y el sobre personal.

## 1. Tabla

No requiere tablas nuevas: usa las de Finan-013 (sobres, asignaciones, ingresos y movimientos del período).

## 2. Consumo desde el backend

- Motor del presupuesto en TypeScript puro (`features/budget/engine/`, D-022): libre, usado, esperado del día, proyección (D-018), estado de cada sobre y de los obligatorios, y los 6 trozos de la dona.
- `usePeriodSummary(periodo)`: reúne sobres, asignaciones, ingresos y gastos del período y se los pasa al motor.

## 3. Interfaz de usuario

- **Inicio** como en la maqueta: tarjeta morada del libre con su barra y marcador del esperado, dona con leyenda, aviso de proyección, "Día a día" (barras con marcador de ritmo y estado), "Obligatorios" (pagado, por pagar, excedido) y "Mi sobre personal".
- Reemplaza el inicio provisorio de Finan-010.

## Criterios de aceptación

- [ ] Tests del motor con los números exactos de la maqueta: libre $573.410 de $870.000, usado 34%, esperado 33% al día 7, proyección ≈ $914.400 (pasarse por $44.400) y dona de $3.250.000
- [ ] La pantalla muestra lo que calcula el motor con los datos cargados en Finan-030 y Finan-031
- [ ] Registrar un gasto en "+" actualiza Inicio sin recargar
- [ ] Accesible: barras con `role="progressbar"`, contraste AA y objetivos táctiles de 44 px

## Cómo probarlo (Gonzalo)

1. Con el presupuesto de octubre y algunos gastos cargados, abrir Inicio.
2. Revisar que el libre, la dona y las barras cuadren con lo que asignaste y gastaste.
3. Registrar un gasto grande en "Comida fuera" → la barra se pone naranja ("sobre su ritmo") y cambia la proyección.
4. Pasarte en "Suscripciones" → aparece "Excedido · sale del libre".

## Notas técnicas

- D-018, D-022, D-025. El personal calculado y la parte del reparto se completan en Finan-033.

## Resultado

_Se completa al cerrar el ticket._
