# Finan-008 — Migración base: perfiles, hogares, miembros y RLS

| Campo | Valor |
|---|---|
| **Estado** | backlog |
| **Tipo** | feat |
| **Sprint** | 0 |
| **Creado** | 2026-10-07 |
| **Iniciado** | — |
| **Cerrado** | — |
| **Depende de** | Finan-007 |

## Descripción

Primera migración con la base del multitenancy: `profiles`, `households`, `household_members`, la función `is_household_member()`, el trigger de `updated_at` y el trigger que crea el `profile` al registrarse un usuario.

## Criterios de aceptación

- [ ] Tablas creadas según CLAUDE.md, con `check` en los campos tipo enum
- [ ] RLS activado en las 3 tablas, con políticas:
  - `profiles`: cada usuario lee y edita el suyo, y lee los perfiles de los miembros de sus hogares
  - `households`: solo los miembros leen; solo el owner edita
  - `household_members`: los miembros leen los miembros de su hogar; altas solo vía RPC
- [ ] `is_household_member(uuid)`: `security definer`, `stable`, `set search_path = ''`
- [ ] RPC `create_household(name)` que crea el hogar y agrega a quien lo llama como owner, de forma atómica
- [ ] Trigger `on auth.users insert` → `profiles`
- [ ] Migración aplicada en dev; tipos regenerados

## Notas técnicas

- D-004. Las invitaciones van en el Sprint 1.
- Los tests de aislamiento son el ticket Finan-009 (no se cierra Finan-008 sin al menos un test de humo de RLS).

## Resultado

_Se completa al cerrar el ticket._
