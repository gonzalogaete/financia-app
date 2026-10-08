# Finan-017 — Shell de la app: navegación, hogar y período activos

| Campo | Valor |
|---|---|
| **Estado** | discarded |
| **Tipo** | feat |
| **Sprint** | 1 |
| **Creado** | 2026-10-08 |
| **Iniciado** | — |
| **Cerrado** | 2026-10-08 |
| **Depende de** | Finan-015 |

## Descripción

Estructura común a todas las pantallas: barra inferior en el celular, barra lateral en el escritorio, carga del hogar y del período actual (vía `ensure_period`) y capa de datos con TanStack Query.

## Criterios de aceptación

- [ ] Rutas `/`, `/movimientos`, `/agregar`, `/presupuesto`, `/metas` y `/ajustes`
- [ ] Navegación móvil (barra inferior con botón central "+") y de escritorio (barra lateral), según el ancho
- [ ] Hooks de datos por dominio (`features/*/api.ts`) con claves de query consistentes
- [ ] Estados de carga y error amables; sin hogar, un mensaje con la acción para crearlo

## Resultado

**Descartado el 2026-10-08 (D-026: tickets verticales tabla → backend → interfaz).** El armazón de la app (navegación y rutas protegidas) se construye dentro de Finan-010 (entrar y crear el hogar).
