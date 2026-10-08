# Finan-003 — CI en GitHub Actions (lint, typecheck, test, build)

| Campo | Valor |
|---|---|
| **Estado** | done |
| **Tipo** | chore |
| **Sprint** | 0 |
| **Creado** | 2026-10-07 |
| **Iniciado** | 2026-10-08 |
| **Cerrado** | 2026-10-08 |
| **Depende de** | Finan-002 |

## Descripción

Workflow `ci.yml` que en cada push y PR a `develop` y `main` instala dependencias de `app/` y corre lint, typecheck, tests y build.

## Criterios de aceptación

- [x] `.github/workflows/ci.yml` con caché de npm y Node LTS
- [x] El workflow corre en verde en un push a `develop`
- [x] Un test que falla a propósito hace fallar el workflow (verificado y revertido antes del commit)

## Notas técnicas

- D-013. Los minutos de Actions en repo privado (plan Free: 2.000 min/mes en Linux) alcanzan de sobra.
- El job de pgTAP se agrega en Finan-009.

## Resultado

- **Qué se hizo:** `.github/workflows/ci.yml`, que se dispara en push y PR a `develop` y `main`, y también a mano (`workflow_dispatch`). Usa `concurrency`, para cancelar un run anterior de la misma rama, `permissions: contents: read` y un timeout de 15 min. Pasos sobre `app/`: `npm ci` → `typecheck` → `lint` → `format:check` → `test` → `build`, con Node tomado de `app/.nvmrc` y caché de npm.
- **Bloqueo resuelto:** el token de `gh` no tenía el scope `workflow` (L-004). Gonzalo ejecutó `gh auth refresh -s workflow`.
- **Verificación del fallo:** en la rama desechable `ci-check`:
  - Run `37727667702`: falló en `format:check`, porque el test roto no tenía formato Prettier. De paso confirmó que el chequeo de formato funciona.
  - Run `37727740153`: con el test roto bien formateado, falló **exactamente en `npm run test`** (`falla a proposito`) y `build` quedó en *skipped*.
  - La rama se borró local y remotamente; el test roto nunca llegó a `develop`.
- **Dato útil:** `npm ci` en Linux funciona con el `package-lock.json` generado en Windows (incluye los binarios opcionales de rolldown/Vite 8).
- **Archivos tocados:** `.github/workflows/ci.yml`, `.claude/TODO.md`.
- **Commit:** `chore(Finan-003): CI en GitHub Actions para la app`.
- **Cómo se verificó:** los runs de arriba, más el run `37727928878` del push de este commit a `develop` (`8502303`): **success** en los 6 pasos.
