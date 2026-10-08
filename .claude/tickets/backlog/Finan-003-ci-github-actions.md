# Finan-003 — CI en GitHub Actions (lint, typecheck, test, build)

| Campo | Valor |
|---|---|
| **Estado** | backlog |
| **Tipo** | chore |
| **Sprint** | 0 |
| **Creado** | 2026-10-07 |
| **Iniciado** | — |
| **Cerrado** | — |
| **Depende de** | Finan-002 |

## Descripción

Workflow `ci.yml` que en cada push y PR a `develop` y `main` instala dependencias de `app/` y corre lint, typecheck, tests y build.

## Criterios de aceptación

- [ ] `.github/workflows/ci.yml` con caché de npm y Node LTS
- [ ] El workflow corre en verde en un push a `develop`
- [ ] Un test que falla a propósito hace fallar el workflow (verificado y revertido antes del commit)

## Notas técnicas

- D-013. Los minutos de Actions en repo privado (plan Free: 2.000 min/mes en Linux) alcanzan de sobra.
- El job de pgTAP se agrega en Finan-009.

## Resultado

_Se completa al cerrar el ticket._
