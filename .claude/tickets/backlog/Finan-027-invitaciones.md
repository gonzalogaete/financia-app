# Finan-027 — Invitar a Ayleen al hogar

| Campo | Valor |
|---|---|
| **Estado** | backlog |
| **Tipo** | feat |
| **Sprint** | 2 |
| **Creado** | 2026-10-08 |
| **Iniciado** | — |
| **Cerrado** | — |
| **Depende de** | Finan-010 |

## Descripción

El owner genera una invitación (enlace con token de un solo uso, guardado como hash) y la otra persona, al iniciar sesión, se une al hogar.

## Criterios de aceptación

- [ ] `household_invites` con `token_hash`, expiración y aceptación; RPC para crear y aceptar
- [ ] El token se muestra una sola vez; expira en 7 días
- [ ] Al aceptar se crea el sobre personal del nuevo miembro (trigger de Finan-013)

## Resultado

_Se completa al cerrar el ticket._
