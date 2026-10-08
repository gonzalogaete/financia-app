# Finan-026 — Tasas UF y USD automáticas desde la CMF

| Campo | Valor |
|---|---|
| **Estado** | backlog |
| **Tipo** | feat |
| **Sprint** | 1 |
| **Creado** | 2026-10-08 |
| **Iniciado** | — |
| **Cerrado** | — |
| **Depende de** | Finan-013 |

## Descripción

Edge Function `fx-sync` que trae la UF y el dólar desde la CMF (con mindicador.cl de respaldo) y los guarda en `exchange_rates`, con ejecución diaria.

## Criterios de aceptación

- [ ] Parseo del formato chileno ("41.114,54") con tests
- [ ] Ejecución diaria (pg_cron o workflow programado; costo USD 0)
- [ ] `CMF_API_KEY` solo como secret de Supabase

## Resultado

_Se completa al cerrar el ticket._
