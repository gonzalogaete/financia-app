# Finan-007 — Proyectos Supabase dev/prod + CLI + tipos generados

| Campo | Valor |
|---|---|
| **Estado** | done |
| **Tipo** | chore |
| **Sprint** | 0 |
| **Creado** | 2026-10-07 |
| **Iniciado** | 2026-10-08 |
| **Cerrado** | 2026-10-08 |
| **Depende de** | Finan-002; cuenta de Supabase de Gonzalo |

## Descripción

Crear los proyectos `financia-dev` y `financia-prod` (región São Paulo, la más cercana a Chile), inicializar `supabase/` en el repo, enlazar el CLI con dev y dejar el cliente de Supabase en `app/src/lib/supabase.ts`.

## Criterios de aceptación

- [x] Ambos proyectos creados (2FA de la cuenta: **por confirmar por Gonzalo**)
- [x] `supabase init` + `link` a dev; `supabase/config.toml` commiteado
- [x] Script `npm run db:types` que genera `app/src/lib/database.types.ts`
- [x] Cliente tipado en `lib/supabase.ts` que lee `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY`
- [ ] ~~Variables configuradas en Cloudflare Pages~~ → **movido a Finan-004** (todavía no existe el proyecto de Pages)
- [ ] ~~Secrets de GitHub~~ → **movido a Finan-009** (es el primer workflow que los usa; requiere un access token de Supabase creado por Gonzalo)
- [x] `CMF_API_KEY` cargada como secret en ambos proyectos (`supabase secrets set`)

## Notas técnicas

- D-003, D-013. En el plan gratis los proyectos inactivos 7 días se pausan (CONTEXT.md).
- Nunca usar la secret key en el frontend.

## Resultado

- **Proyectos** (organización "gonzalogaete dev", plan Free, `sa-east-1`, Postgres 17), creados con el CLI **sin `--size`**, para que tomen el cómputo por defecto del plan gratis:
  - `financia-dev` → ref `tftxngfkzevgaejtxcte`
  - `financia-prod` → ref `lityigwgckenirueblao`
- **Contraseñas de la DB:** generadas con CSPRNG (32 caracteres) y guardadas solo en `financia/.env` (`SUPABASE_DB_PASSWORD_DEV/PROD`). Nunca se imprimieron.
- **Keys:** se usan las nuevas (`sb_publishable_…` / `sb_secret_…`), no las legacy `anon` / `service_role`. En `.env` quedaron la URL y la publishable key de **dev**. La secret key no se guardó localmente (no hace falta todavía).
- **Repo:** `supabase/config.toml` y `supabase/.gitignore` (de `supabase init`). CLI enlazado a dev. `supabase` CLI como devDependency de `app/` (versión fijada en el lockfile). Vite lee el `.env` de la raíz (`envDir: '..'`).
- **Cliente:** `lib/supabase.ts` (cliente único tipado con `Database`) + `lib/supabase-env.ts`, que valida las variables: avisa cuáles faltan, rechaza URLs que no son de Supabase y **rechaza una `sb_secret_` en el frontend**. Tiene 4 tests.
- **Incidentes:**
  - El `.env` original no terminaba en salto de línea y la primera contraseña quedó pegada a la línea de `CMF_API_KEY`. Se separó y se verificó que la key de la CMF siguiera funcionando (L-005).
  - Al listar los prefijos de las keys se mostraron 5 caracteres de la secret key de dev. **Corrección (Finan-008):** sin `--reveal`, el CLI devuelve la key enmascarada, así que esos caracteres eran el prefijo público de la máscara. No hubo filtración y no hace falta rotar.
- **Archivos tocados:** `supabase/config.toml`, `supabase/.gitignore`, `app/package.json`, `app/package-lock.json`, `app/vite.config.ts`, `app/eslint.config.js`, `app/.prettierignore`, `app/src/lib/{supabase,supabase-env,supabase-env.test,database.types}.ts`, `.env.example`, `.claude/{CLAUDE,CONTEXT,TODO,LESSONS}.md`.
- **Commit:** `chore(Finan-007): proyectos Supabase dev/prod, CLI enlazado y cliente tipado`.
- **Cómo se verificó:** `projects list` muestra ambos proyectos en `ACTIVE_HEALTHY`; `secrets list` muestra `CMF_API_KEY` en ambos; `GET /auth/v1/health` en dev responde con la publishable key; `npm run db:types` genera los tipos. `typecheck`, `lint`, `format:check`, `test` (9 archivos, 57 tests) y `build` en verde.
