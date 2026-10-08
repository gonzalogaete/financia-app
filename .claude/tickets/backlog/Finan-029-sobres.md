# Finan-029 — Sobres y su ritmo

| Campo | Valor |
|---|---|
| **Estado** | backlog |
| **Tipo** | feat |
| **Sprint** | 1 |
| **Creado** | 2026-10-08 |
| **Iniciado** | — |
| **Cerrado** | — |
| **Depende de** | Finan-010, Finan-013 |

## Descripción

Crear y ordenar los sobres del hogar en sus grupos (Obligatorios, Día a día, Ahorro y metas), con ícono, color y perfil de ritmo. Es la estructura sobre la que se asigna el presupuesto.

## 1. Tabla

Ya existe en dev (Finan-013): `category_groups` (4 grupos creados con el hogar) y `categories` (nombre, ícono, color, perfil de ritmo `linear` / `front_loaded` / `eventual` con sus parámetros, orden y archivado). El sobre personal de cada miembro lo crea un trigger y no se edita aquí. Se valida a través de la pantalla.

## 2. Consumo desde el backend

- `features/budget/api.ts`: `useCategoryGroups`, `useCategories`, `useCreateCategory`, `useUpdateCategory` y `useArchiveCategory`.
- Plantilla opcional "Sobres sugeridos" (Dividendo, Cuentas básicas, Suscripciones, Supermercado, Comida fuera, Transporte, Ocio, Salud) que se crea con un clic.

## 3. Interfaz de usuario

- Ajustes → **Sobres**: lista por grupo con ícono y color (componente `CategoryIcon`).
- Formulario: nombre, grupo, ícono, color y, solo para Día a día, el ritmo ("parejo", "fuerte al inicio" con su porcentaje y días, "eventual"), con una frase que explica cada uno.
- Archivar (no borrar) y "Ver archivados".

## Criterios de aceptación

- [ ] Crear, editar y archivar sobres; el ritmo solo se ofrece en el grupo Día a día
- [ ] El sobre personal aparece como "Mi sobre personal · privado" y no se puede editar ni ver el del otro miembro
- [ ] "Sobres sugeridos" crea los sobres de la maqueta en un solo paso, sin duplicar si ya existen
- [ ] Tests del formulario y de los hooks; typecheck, lint y build en verde

## Cómo probarlo (Gonzalo)

1. Ajustes → Sobres → "Usar sobres sugeridos" → aparecen los sobres de la maqueta en sus grupos.
2. Editar "Supermercado": ritmo "fuerte al inicio", 40% en 3 días.
3. Crear un sobre propio, cambiarle el color y archivarlo.
4. Ver tu sobre personal marcado como privado.

## Notas técnicas

- D-018 (perfiles de ritmo), D-024 (sobres personales).

## Resultado

_Se completa al cerrar el ticket._
