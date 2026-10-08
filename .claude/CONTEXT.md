# CONTEXT.md — El negocio

Contexto que no está en el código. Se actualiza al cerrar cada sprint o cuando cambia algo relevante.

_Última actualización: 2026-10-07_

---

## Usuarios

| Quién | Rol | Dispositivos | Ingreso |
|---|---|---|---|
| Gonzalo | Desarrollador, owner del hogar, data owner | PC Windows, iPhone 15 | Sueldo con **día de pago variable** |
| Ayleen (esposa de Gonzalo) | Miembro del hogar | PC Windows, iPhone 13 | Sueldo el **último día hábil del mes** |

- **Hoy:** un solo hogar con 2 usuarios.
- **Después:** familiares que quieran probarla, cada uno en **su propio hogar** (mezcla de iPhone y Android). Entre hogares no puede haber ningún cruce de información.
- **Futuro lejano:** posible publicación abierta, lo que implicará cumplir la Ley 21.719 (ver Privacidad).

## Forma de manejar la plata

- Moneda base: **CLP**. Conversión a **USD** y **UF** (la UF importa por la compra de una propiedad: pie y dividendo).
- Lo compartido y lo privado lo elige cada usuario y se puede cambiar en cualquier momento.
- Reparto de lo compartido: igual, **proporcional a los sueldos** (lo calcula la app) o personalizado.
- Presupuesto base cero: el sueldo se reparte en sobres, y la app muestra cuánto queda y si el ritmo de gasto los llevará a pasarse.
- Las metas de ahorro son centrales. Las inversiones las manejan ellos; la app solo registra dónde está la plata.

## Cuentas bancarias

| Banco | Producto | Estado |
|---|---|---|
| BancoEstado | Débito (CuentaRUT) | Activa |
| Santander | Débito | Activa |
| Banco de Chile | Débito | Activa |
| Santander | Tarjeta de crédito | Futuro |
| Banco de Chile | Tarjeta de crédito | Futuro |

Las tarjetas de crédito todavía no existen: el Sprint 5 se activa cuando las tengan. Lo que ya está acordado para cuando lleguen:
- **Fecha de facturación (cierre):** las compras hasta esa fecha entran al estado de cuenta.
- **Fecha de pago (vencimiento):** plazo para pagar ese estado de cuenta.
- El gasto con crédito descuenta del presupuesto en la **fecha de compra**. Las cuotas, en el período de su facturación.

## Integraciones externas

| Sistema | Uso | Estado | Particularidades |
|---|---|---|---|
| **API CMF** (`api.cmfchile.cl`) | UF y dólar diarios | Key obtenida y **verificada el 2026-10-07** (UF $41.114,54 · USD $967,79) | Devuelve los valores como texto con formato chileno (`"41.114,54"`). La UF se publica por adelantado hasta el día 9 del mes siguiente. **Una key inválida responde HTTP 421** (no 401). |
| mindicador.cl | Respaldo de tasas | Sin configurar | Gratis, sin key |
| Supabase | Backend completo | Org "gonzalogaete dev" (Free). Proyectos `financia-dev` (`tftxngfkzevgaejtxcte`) y `financia-prod` (`lityigwgckenirueblao`) en `sa-east-1`, Postgres 17. `CMF_API_KEY` cargada como secret en ambos. Se usan las keys nuevas (publishable/secret) | En el plan gratis los proyectos se **pausan tras 7 días sin uso**: dev puede pausarse, prod se usa a diario |
| Google Cloud (OAuth) | Login con Google | Proyecto `financia-data-lake` (el nombre es solo por costumbre; se usa **únicamente para el login**). Facturación **desvinculada** y saldo en $0, confirmado por Gonzalo el 2026-10-08. Cliente OAuth web `869044721476-…` creado (redirects a los callbacks de dev y prod; origen `localhost:5173`); credenciales en `.env`. **Google activo en Supabase dev y prod** (2026-10-08) | Gratis. Los scopes básicos (`openid email profile`) no requieren verificación de Google |
| Gmail + Apps Script | Ingesta de correos de compra | Por diseñar | Gratis. Cada usuario instala el script en su cuenta. **Pendiente: confirmar que los 3 bancos envían un correo por compra** y conseguir ejemplos con datos tapados |
| Cloudflare Pages | Hosting de la PWA | Proyecto `financia` → `financia-bp3.pages.dev` (cuenta `bebbff9b…`). Deploy desde GitHub Actions con un API token (permiso Pages: Edit), guardado como secret de GitHub y en `.env` | El conector de Cloudflare de Claude requiere autorización en claude.ai si se quiere que el agente lo opere |
| GitHub | Repositorio | Pendiente de `gh auth login` | Cuenta personal de Gonzalo, repo privado |

## Entornos

| Entorno | Rama | Supabase | URL |
|---|---|---|---|
| dev | `develop` | `financia-dev` · https://tftxngfkzevgaejtxcte.supabase.co | **https://develop.financia-bp3.pages.dev** |
| prod | `main` | `financia-prod` · https://lityigwgckenirueblao.supabase.co | **https://financia-bp3.pages.dev** (sin deploy hasta el primer merge a `main`) |

Ambas bases tienen la migración base (Finan-008) y Google activo en Auth. El deploy es automático desde CI (D-020).

## Privacidad

- Gonzalo, como administrador de la infraestructura, técnicamente puede ver los datos de todos los hogares. Esto se acepta mientras la app sea de uso familiar, con transparencia hacia quienes la usen (SEC-001 en LESSONS.md).
- La RLS aísla a los usuarios entre sí; no protege del administrador.
- Antes de cualquier apertura pública: cumplimiento de la **Ley 21.719** de protección de datos personales (base de licitud, derechos ARCO+, seudonimización y cifrado de campos sensibles, registro de tratamiento).

## Diseño

- Maqueta v1: https://claude.ai/artifact/PtrLeHY6ebYxPrsBNETGRF
- Look: fondo lavanda claro, acento violeta `#5B3FD9`, tarjetas blancas muy redondeadas, sobres con color propio, tipografías Bricolage Grotesque (títulos y montos) + Manrope (texto).
- Barras de progreso con **marcador de ritmo** y tres estados: en ritmo (acento), sobre el ritmo (ámbar), excedido (rojo).

## Pendientes de negocio

- [ ] Nombre definitivo de la app (decide también su esposa)
- [ ] Revisar si BancoEstado, Santander y Banco de Chile mandan correo por compra y conseguir ejemplos
- [ ] Definir el día de inicio del ciclo de presupuesto (propuesta: día 1, con ventana de 5 días para los sueldos de fin de mes)
