# Finan-010 — Entrar con Google y crear el hogar

| Campo | Valor |
|---|---|
| **Estado** | backlog |
| **Tipo** | feat |
| **Sprint** | 1 (antes 2; reordenado por D-026) |
| **Creado** | 2026-10-07 |
| **Iniciado** | — |
| **Cerrado** | — |
| **Depende de** | Finan-006, Finan-008 |

## Descripción

Primer ticket vertical (D-026): Gonzalo entra a la app con su cuenta de Google, ve su perfil y crea el hogar. Incluye el armazón de la app (barra de navegación y rutas protegidas) sobre el que se montan las pantallas siguientes.

## 1. Tabla

Ya existe (Finan-008, aplicada en dev y prod): `profiles` (se crea sola al registrarse, con nombre y avatar de Google), `households`, `household_members` y la RPC `create_household`. El proveedor Google está activo en Supabase dev y prod (Finan-004).

**Cambio de configuración (D-027):** solo Google. Se desactiva el proveedor de correo y contraseña en `supabase/config.toml` (`[auth.email] enable_signup = false`) y se aplica con `config push` en dev y prod, previa revisión de `config diff` (D-020). Así nadie puede registrarse ni entrar con correo y contraseña.

## 2. Consumo desde el backend

- Sesión con `supabase.auth`: `signInWithOAuth({ provider: 'google' })` con PKCE, escucha de `onAuthStateChange` y `signOut`.
- Hooks `useSession`, `useProfile` y `useMyHouseholds` (TanStack Query); mutación `useCreateHousehold` → RPC `create_household`.
- Cerrar sesión limpia la caché de TanStack Query.

## 3. Interfaz de usuario

- `/login`: logo, un solo botón "Continuar con Google" y texto de privacidad.
- Rutas protegidas: sin sesión → `/login`; con sesión y sin hogar → `/bienvenida` ("Crea tu hogar", con nombre editable, por defecto "Nuestro hogar").
- Armazón: barra inferior en el celular y barra lateral en el escritorio (Inicio, Movimientos, +, Presupuesto, Metas). Las pantallas sin construir muestran "Próximamente".
- Inicio provisorio: saludo con nombre y avatar, nombre del hogar y botón "Cerrar sesión".

## Criterios de aceptación

- [x] Proyecto en GCP con pantalla de consentimiento (scopes `openid email profile`) y cliente OAuth web — *hecho por Gonzalo el 2026-10-08*
- [x] Proveedor Google activo en Supabase dev **y prod** — *Finan-004 (D-020)*
- [ ] Solo Google: el registro y el acceso por correo quedan desactivados en dev y prod (verificado contra la API)
- [ ] Login con Google funciona en local (`http://127.0.0.1:5173`) y en `develop.financia-bp3.pages.dev`
- [ ] Sin sesión, cualquier ruta lleva a `/login`; después del login se vuelve a donde se iba
- [ ] Sin hogar → "Crea tu hogar" → queda como owner, con sus 4 grupos de sobres y su sobre personal (triggers de Finan-013)
- [ ] La sesión persiste al recargar; "Cerrar sesión" vuelve a `/login` y limpia la caché
- [ ] Navegación móvil y de escritorio según el ancho, con objetivos táctiles de 44 px
- [ ] Tests de componentes y rutas (sesión simulada); typecheck, lint y build en verde

## Cómo probarlo (Gonzalo)

1. Abrir `http://127.0.0.1:5173` → debe llevar a `/login`.
2. "Continuar con Google" → elegir tu cuenta → vuelve a la app.
3. Ver "Crea tu hogar" → crear "Nuestro hogar" → aparece el inicio provisorio con tu nombre y foto.
4. Recargar la página: sigues dentro. Achicar la ventana: la navegación pasa de lateral a barra inferior.
5. "Cerrar sesión" → vuelve a `/login`.
6. (Opcional) Lo mismo en el iPhone, en `https://develop.financia-bp3.pages.dev` después del push.

## Notas técnicas

- D-005, D-026, **D-027** (solo Google; sin magic link, definido por Gonzalo el 2026-10-08).
- El nombre del archivo conserva "magic-link" por historial; el alcance es solo Google.
- La verificación dentro de la PWA instalada en el iPhone (el redirect de OAuth en modo standalone) se hace en Finan-005.
- Apple Sign In queda fuera (requiere Apple Developer).

## Resultado

_Se completa al cerrar el ticket._
