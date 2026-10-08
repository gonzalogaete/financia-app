# Finan-027 — Ayleen se une al hogar (invitaciones)

| Campo | Valor |
|---|---|
| **Estado** | backlog |
| **Tipo** | feat |
| **Sprint** | 1 (antes 2; reordenado por D-026) |
| **Creado** | 2026-10-08 |
| **Iniciado** | — |
| **Cerrado** | — |
| **Depende de** | Finan-010 |

## Descripción

El owner genera un enlace de invitación; Ayleen lo abre, entra con su Google y queda en el mismo hogar, con su propio sobre personal. Desde ese momento ambos ven lo compartido.

## 1. Tabla

**Nueva migración:** `household_invites` (`household_id`, `email` opcional, `token_hash` SHA-256, `expires_at` a 7 días, `accepted_at`, `accepted_by`, `created_by`), con RLS (solo los miembros ven las invitaciones de su hogar). RPC `create_invite(household)` → devuelve el token **una sola vez** y guarda solo el hash. RPC `accept_invite(token)` → valida el hash, la expiración y el uso único, y agrega al usuario como `member` (el trigger de Finan-013 crea su sobre personal). Se amplía `rls-smoke.mjs` con estos casos.

## 2. Consumo desde el backend

- `useInvites`, `useCreateInvite`, `useRevokeInvite` y `useAcceptInvite`.
- Ruta `/unirse/:token`: si no hay sesión, primero el login y después se acepta la invitación.

## 3. Interfaz de usuario

- Ajustes → **Miembros**: lista de miembros con su rol, "Invitar" (enlace para copiar o compartir con el menú nativo del iPhone) e invitaciones pendientes con "Revocar".
- `/unirse/:token`: "Gonzalo te invitó a *Nuestro hogar*" → "Unirme".
- Cabecera de Inicio con los avatares G y A.

## Criterios de aceptación

- [ ] El token nunca se guarda en claro; sirve una sola vez y expira a los 7 días
- [ ] Un token inválido, usado o expirado muestra un mensaje claro
- [ ] Al unirse, Ayleen ve lo compartido y no lo privado de Gonzalo (y viceversa)
- [ ] `rls-smoke.mjs` cubre las invitaciones (otro hogar no las ve; no se puede aceptar dos veces)

## Cómo probarlo (Gonzalo)

1. Ajustes → Miembros → Invitar → copiar el enlace y mandárselo a Ayleen.
2. Ayleen lo abre en su iPhone (URL de develop), entra con su Google → "Unirme".
3. Ambos ven el mismo presupuesto y los mismos gastos compartidos; tus gastos privados no le aparecen.
4. Abrir el mismo enlace otra vez → "Esta invitación ya se usó".

## Notas técnicas

- Reglas de seguridad 7 (tokens como hash, mostrados una vez). D-024.
- Requiere el deploy de develop (Finan-004) para que Ayleen lo pruebe en su iPhone.

## Resultado

_Se completa al cerrar el ticket._
