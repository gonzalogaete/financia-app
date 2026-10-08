# Finan-008 — Migración base: perfiles, hogares, miembros y RLS

| Campo | Valor |
|---|---|
| **Estado** | done |
| **Tipo** | feat |
| **Sprint** | 0 |
| **Creado** | 2026-10-07 |
| **Iniciado** | 2026-10-08 |
| **Cerrado** | 2026-10-08 |
| **Depende de** | Finan-007 |

## Descripción

Primera migración con la base del multitenancy: `profiles`, `households`, `household_members`, la función `is_household_member()`, el trigger de `updated_at` y el trigger que crea el `profile` al registrarse un usuario.

## Criterios de aceptación

- [x] Tablas creadas según CLAUDE.md, con `check` en los campos tipo enum
- [x] RLS activado en las 3 tablas, con políticas:
  - `profiles`: cada usuario lee y edita el suyo, y lee los perfiles de los miembros de sus hogares
  - `households`: solo los miembros leen; solo el owner edita
  - `household_members`: los miembros leen los miembros de su hogar; altas solo vía RPC
- [x] `is_household_member(uuid)`: `security definer`, `stable`, `set search_path = ''`
- [x] RPC `create_household(name)` que crea el hogar y agrega a quien lo llama como owner, de forma atómica
- [x] Trigger `on auth.users insert` → `profiles`
- [x] Migración aplicada en dev; tipos regenerados

## Notas técnicas

- D-004. Las invitaciones van en el Sprint 1.
- Los tests de aislamiento son el ticket Finan-009 (no se cierra Finan-008 sin al menos un test de humo de RLS).

## Resultado

- **Migración** `supabase/migrations/20261008041310_base_households_rls.sql`:
  - Tablas `profiles`, `households` (con `cycle_start_day`, `income_lookahead_days`, `split_mode` y `custom_split` de D-008/D-010, más soft delete) y `household_members` (PK compuesta, índice por `user_id`).
  - Helpers `security definer` + `stable` + `search_path = ''`: `is_household_member`, `is_household_owner` y `shares_household_with`. Usan `(select auth.uid())` para que Postgres lo evalúe una sola vez por consulta.
  - RPC `create_household(p_name)`, atómica, que falla sin sesión (errcode 28000). Trigger `handle_new_user`: crea el perfil desde los metadatos de Google (`full_name` / `name` / `avatar_url`) o desde el correo.
  - **Permisos mínimos explícitos:** `revoke all` a `anon` y `authenticated`. A `authenticated` solo se le da `select` y `update` **por columna** (por ejemplo, no puede cambiar `created_by`, `base_currency` ni `deleted_at`). `execute` de las funciones solo para `authenticated`; `handle_new_user` no lo puede ejecutar nadie.
  - Políticas: `profiles` (propio + quienes comparten hogar; edita solo el propio), `households` (leen los miembros si no está borrado; edita solo el owner), `household_members` (leen los miembros del hogar). Sin políticas de insert/delete: todo pasa por RPC.
- **Prueba de humo** `supabase/scripts/rls-smoke.mjs`: crea 2 usuarios reales en dev, prueba la API REST como cada uno y limpia todo al final. Se niega a correr contra prod. **12/12 PASS:** perfil automático, creación de hogares, A no lee ni modifica el hogar de B, insert directo prohibido, A no puede unirse al hogar de B, A no ve el perfil de B, anónimo sin acceso, y el owner sí puede renombrar su hogar.
- **Tipos regenerados:** `database.types.ts` incluye las 3 tablas y 4 funciones.
- **Aplicación:** `supabase db push` **solo a dev** (`tftxngfkzevgaejtxcte`). **Prod sigue vacío**: se aplicará con confirmación de Gonzalo (AGENT.md §6).
- **Aprendizaje:** `supabase projects api-keys` devuelve la secret key **enmascarada** salvo con `--reveal`. Por eso los "5 caracteres" que se vieron en Finan-007 eran el prefijo público de la máscara, no una filtración.
- **Archivos tocados:** `supabase/migrations/20261008041310_base_households_rls.sql`, `supabase/scripts/rls-smoke.mjs`, `app/src/lib/database.types.ts`, `.claude/{CLAUDE,TODO,LESSONS}.md`, `.claude/tickets/done/Finan-007-…md` (nota corregida).
- **Commit:** `feat(Finan-008): perfiles, hogares y miembros con RLS (migración base)`.
- **Cómo se verificó:** `db push` OK en dev; `rls-smoke.mjs` 12/12; `typecheck`, `lint`, `format:check`, `test` y `build` en verde.
