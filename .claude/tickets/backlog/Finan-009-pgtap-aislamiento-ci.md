# Finan-009 — Tests pgTAP de aislamiento entre hogares en CI

| Campo | Valor |
|---|---|
| **Estado** | backlog |
| **Tipo** | test |
| **Sprint** | 2 (antes 0; movido por D-021) |
| **Creado** | 2026-10-07 |
| **Iniciado** | — |
| **Cerrado** | — |
| **Depende de** | Finan-008, Finan-003 |

## Descripción

Suite pgTAP que prueba el aislamiento entre hogares y que corre en CI contra un Postgres efímero (`supabase start` en el runner, o `supabase db start`). Además, un test "guardián" que falla si existe cualquier tabla de `public` sin RLS.

## Criterios de aceptación

- [ ] Helpers de test para autenticarse como un usuario dado (`set local role authenticated` + `request.jwt.claims`)
- [ ] Usuario del hogar A **no** puede `select`, `insert`, `update` ni `delete` filas del hogar B en `households` y `household_members`
- [ ] Un usuario sin hogar no ve ningún hogar
- [ ] Test guardián: todas las tablas de `public` tienen `relrowsecurity = true`
- [ ] Job `db-tests` en `ci.yml`, en verde
- [ ] Secrets de GitHub `SUPABASE_ACCESS_TOKEN` (token dedicado a CI, creado por Gonzalo en el dashboard), `SUPABASE_PROJECT_REF_DEV` y `SUPABASE_PROJECT_REF_PROD` (viene de Finan-007)
- [ ] AGENT.md documenta cómo correr los tests localmente

## Notas técnicas

- D-004. Esta suite crece con cada tabla nueva (checklist de AGENT.md §4).

## Resultado

_Se completa al cerrar el ticket._
