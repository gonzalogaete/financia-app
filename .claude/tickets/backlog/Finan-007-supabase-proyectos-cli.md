# Finan-007 — Proyectos Supabase dev/prod + CLI + tipos generados

| Campo | Valor |
|---|---|
| **Estado** | backlog |
| **Tipo** | chore |
| **Sprint** | 0 |
| **Creado** | 2026-10-07 |
| **Iniciado** | — |
| **Cerrado** | — |
| **Depende de** | Finan-002; cuenta de Supabase de Gonzalo |

## Descripción

Crear los proyectos `financia-dev` y `financia-prod` (región São Paulo, la más cercana a Chile), inicializar `supabase/` en el repo, enlazar el CLI con dev y dejar el cliente de Supabase en `app/src/lib/supabase.ts`.

## Criterios de aceptación

- [ ] Ambos proyectos creados, con 2FA activo en la cuenta de Supabase
- [ ] `npx supabase init` + `link` a dev; `supabase/config.toml` commiteado
- [ ] Script `npm run db:types` que genera `app/src/lib/database.types.ts`
- [ ] Cliente tipado en `lib/supabase.ts` que lee `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY`
- [ ] Variables configuradas en Cloudflare Pages (dev → proyecto dev; prod → proyecto prod)
- [ ] Secrets de GitHub: `SUPABASE_ACCESS_TOKEN`, `SUPABASE_PROJECT_REF_DEV`, `SUPABASE_PROJECT_REF_PROD`
- [ ] `CMF_API_KEY` cargada como secret en ambos proyectos (`supabase secrets set`)

## Notas técnicas

- D-003, D-013. En el plan gratis los proyectos inactivos 7 días se pausan (CONTEXT.md).
- Nunca usar la secret key en el frontend.

## Resultado

_Se completa al cerrar el ticket._
