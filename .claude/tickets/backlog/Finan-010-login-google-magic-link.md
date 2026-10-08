# Finan-010 — Login con Google y magic link

| Campo | Valor |
|---|---|
| **Estado** | backlog |
| **Tipo** | feat |
| **Sprint** | 2 (antes 0; movido por D-021) |
| **Creado** | 2026-10-07 |
| **Iniciado** | — |
| **Cerrado** | — |
| **Depende de** | Finan-005, Finan-006, Finan-008 |

## Descripción

Pantalla de login con "Continuar con Google" y "Enviarme un enlace por correo", manejo de sesión y rutas protegidas. Tras el primer login, si el usuario no tiene hogar, se le ofrece crear uno (`create_household`).

## Criterios de aceptación

- [x] Proyecto en GCP con pantalla de consentimiento (scopes `openid email profile`) y cliente OAuth web; redirect URIs de Supabase dev y prod — *hecho por Gonzalo el 2026-10-08*
- [x] Proveedor Google activo en Supabase dev **y prod** — *adelantado en Finan-004 vía `config push` (D-020)*
- [ ] Magic link funcionando, con plantilla de correo en español
- [ ] Rutas protegidas: sin sesión → `/login`
- [ ] Sin hogar → pantalla "Crea tu hogar" → queda como owner
- [ ] **Verificado en la PWA instalada en iPhone:** el flujo OAuth vuelve a la app y la sesión persiste al cerrarla y abrirla
- [ ] Cerrar sesión limpia la caché de TanStack Query

## Notas técnicas

- D-005. Ojo con iOS: en una PWA instalada el redirect de OAuth puede abrirse fuera del contexto standalone. Probar el flujo PKCE y documentar lo que se encuentre en LESSONS.md.
- Apple Sign In queda fuera (requiere Apple Developer).

## Resultado

_Se completa al cerrar el ticket._
