# Finan-004 — Deploy en Cloudflare Pages (dev y prod)

| Campo | Valor |
|---|---|
| **Estado** | done |
| **Tipo** | chore |
| **Sprint** | 0 |
| **Creado** | 2026-10-07 |
| **Iniciado** | 2026-10-08 |
| **Cerrado** | 2026-10-08 |
| **Depende de** | Finan-002; cuenta de Cloudflare de Gonzalo |

## Descripción

Conectar el repo a Cloudflare Pages: `main` → producción y `develop` → preview estable (dev). Así la app queda accesible por HTTPS, requisito para instalar la PWA en iPhone.

## Criterios de aceptación

- [x] Proyecto Pages `financia` con build `npm run build` en `app/` y salida `app/dist`
- [x] Push a `develop` despliega a la URL de dev
- [x] El deploy de `main` existe, pero **no se promueve nada a prod sin confirmación de Gonzalo**
- [x] Fallback de SPA configurado para que las rutas profundas no den 404
- [x] URLs anotadas en CONTEXT.md (Entornos)
- [x] Variables `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` en el build: dev → `financia-dev`, prod → `financia-prod` (viene de Finan-007)

## Notas técnicas

- D-013, **D-020** (deploy desde Actions con wrangler; config de Auth versionada).
- Headers de seguridad en `app/public/_headers`.

## Resultado

- **Proyecto Pages** `financia` creado por API con el token de Gonzalo, con rama de producción `main`. **Subdominio: `financia-bp3.pages.dev`** (`financia.pages.dev` ya estaba tomado).
  - dev (rama `develop`): **https://develop.financia-bp3.pages.dev**
  - prod (rama `main`): **https://financia-bp3.pages.dev**. Todavía no tiene deploy: se publica recién cuando se haga merge a `main`, con confirmación de Gonzalo.
- **Pipeline:** job `deploy` en `ci.yml` (`needs: app`, solo en push a `develop` o `main`, `concurrency` por rama sin cancelar deploys en curso, permisos `contents: read` y `deployments: write`). El build usa las variables públicas según la rama y el deploy usa `cloudflare/wrangler-action@v3`.
- **GitHub:** secret `CLOUDFLARE_API_TOKEN`; variables `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_PAGES_PROJECT`, `SUPABASE_URL_DEV/PROD` y `SUPABASE_PUBLISHABLE_KEY_DEV/PROD`.
- **SPA:** sin `404.html`, Pages sirve `index.html` en cualquier ruta (verificado: `/ruta/que/no/existe` → 200). No se usa `_redirects`, que con `/* /index.html` genera loops.
- **Headers** (`app/public/_headers`): CSP estricta (`script-src 'self'`; `connect-src` solo `*.supabase.co`; `img-src` incluye avatares de Google; `frame-ancestors 'none'`), HSTS, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy` y `X-Robots-Tag: noindex`. Se suma `robots.txt` con `Disallow: /` (app privada). Assets con cache inmutable.
- **Supabase Auth (adelantado de Finan-010):** `config.toml` con Google (credenciales vía `env()`), valores seguros (confirmación de correo, OTP de 8, MFA TOTP activo, contraseña mínima de 8, reenvío cada 60 s), `site_url` y redirects por entorno, y `[remotes.production]`. Aplicado con `config push` en dev y prod, previa revisión de `config diff`. Google verificado en ambos (`/authorize` → 302 a `accounts.google.com` con nuestro client_id).
- **Migración Finan-008 aplicada en prod** (confirmado por Gonzalo el 2026-10-08): `migration list` coincide local/remoto en `20261008041310`; un anónimo recibe 401 al leer `households` en prod.
- **Archivos tocados:** `.github/workflows/ci.yml`, `app/public/_headers`, `app/public/robots.txt`, `supabase/config.toml`, `.claude/{DECISIONS,CONTEXT,CLAUDE,TODO}.md`, `.claude/tickets/backlog/Finan-010-…md`.
- **Commit:** `feat(Finan-004): deploy a Cloudflare Pages desde CI, headers de seguridad y auth por entorno`.
- **Cómo se verificó:** deploy manual previo a `develop` con wrangler → `/`, `/dev/ui` y una ruta inexistente responden 200; los 7 headers presentes; 0 scripts inline (la CSP no rompe la app); Cloudflare no inyecta nada. El deploy automático se confirma con el run de CI de este commit.
- **Post-commit:** el primer run (`37728783828`) falló en `Deploy` porque el secret `CLOUDFLARE_API_TOKEN` estaba vacío (L-008). Se recargó desde `.env` y `gh run rerun --failed` terminó en **success**: deploy publicado en `develop.financia-bp3.pages.dev`. Pendiente menor: fijar `wranglerVersion` en el workflow (el action instala wrangler 3.90 por defecto).
