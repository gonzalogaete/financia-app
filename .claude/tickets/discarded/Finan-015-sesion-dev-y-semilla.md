# Finan-015 — Sesión de desarrollo y datos semilla de octubre

| Campo | Valor |
|---|---|
| **Estado** | discarded |
| **Tipo** | chore |
| **Sprint** | 1 |
| **Creado** | 2026-10-08 |
| **Iniciado** | — |
| **Cerrado** | 2026-10-08 |
| **Depende de** | Finan-013, Finan-014 |

## Descripción

Usuarios de prueba en `financia-dev` y un hogar con los datos de la maqueta (octubre 2026), para desarrollar y probar todas las pantallas contra la base real (D-021).

## Criterios de aceptación

- [ ] Script `supabase/scripts/seed-dev.mjs` (se niega a correr contra prod) que crea o reutiliza `Gonzalo (dev)` y `Ayleen (dev)`, el hogar, cuentas, sobres, período, ingresos, asignaciones, movimientos, metas y tasas
- [ ] Idempotente: correrlo de nuevo deja los mismos datos
- [ ] Credenciales en `.env` (`VITE_DEV_LOGIN_EMAIL`, `VITE_DEV_LOGIN_PASSWORD` y las de Ayleen para pruebas), nunca en git
- [ ] La app inicia sesión sola en `npm run dev`; en otros builds muestra "Acceso de desarrollo"

## Resultado

**Descartado el 2026-10-08 (D-026: tickets verticales tabla → backend → interfaz).** Se descarta la sesión de desarrollo con usuarios de prueba: el login real va primero (D-026). Gonzalo prueba con su propia cuenta de Google.
