# DECISIONS.md — Registro de decisiones

Reglas:
- Las entradas pasadas **no se editan**. Para cambiar una decisión se agrega una entrada nueva que la revisa, y la anterior se marca como `Superada por D-XXX` (único cambio permitido en ella).
- Estados posibles: **Firme** | **En revisión** | **Superada**.

---

### D-001 — La plataforma es una PWA, no una app nativa
- **Fecha:** 2026-10-07 · **Estado:** Firme
- **Decisión:** una sola aplicación web progresiva, instalable en iPhone ("Agregar a inicio"), Android y Windows (Edge/Chrome).
- **Alternativas:** Flutter (con iOS compilado en Codemagic o GitHub Actions); Expo/React Native + EAS Build.
- **Razón:** no hay Mac, y los dispositivos principales son iPhones y PCs con Windows. Flutter sin Mac implica builds en la nube para cada prueba, sin hot reload en el dispositivo. Tanto Flutter como Expo exigen la cuenta Apple Developer (USD 99 al año) para instalar de forma estable en iPhone. La PWA cuesta USD 0, se actualiza al instante y los familiares la usan con una URL. Lo que se pierde (widgets, hápticos en iOS) no es crítico para una app de presupuesto. Las notificaciones push funcionan en iOS 16.4+ con la PWA instalada.
- **Salida futura:** si se publica en tiendas, se envuelve con Capacitor o se migra la UI a Expo, reutilizando backend y lógica.

### D-002 — Stack de frontend
- **Fecha:** 2026-10-07 · **Estado:** Firme
- **Decisión:** Vite + React 18 + TypeScript strict; Tailwind + Radix (shadcn/ui) + Framer Motion; TanStack Query + TanStack Router; react-hook-form + zod; Recharts; vite-plugin-pwa.
- **Alternativas:** Next.js (descartado: no hace falta SSR en una app privada detrás de login, y complica la PWA); React Router (válido; se elige TanStack Router por su tipado de rutas y parámetros).
- **Razón:** SPA liviana, ecosistema maduro, que Gonzalo domina y que sirve tal cual si se migra a Capacitor.

### D-003 — Backend en Supabase
- **Fecha:** 2026-10-07 · **Estado:** Firme
- **Decisión:** Supabase (Postgres + Auth + Realtime + Edge Functions + pg_cron/pg_net + Storage).
- **Alternativas:** Firebase (NoSQL, peor para un modelo contable relacional); backend propio (más mantención sin beneficio a esta escala); PocketBase (sin Realtime filtrado ni RLS al mismo nivel).
- **Razón:** el modelo es relacional y contable. La RLS de Postgres da aislamiento real entre hogares, Realtime resuelve la sincronización y el plan gratis alcanza.

### D-004 — Multitenancy: el hogar es el tenant, aislado por RLS
- **Fecha:** 2026-10-07 · **Estado:** Firme
- **Decisión:** toda tabla de dominio lleva `household_id`. Las políticas RLS usan `is_household_member(household_id)` (función `security definer`, `search_path` vacío). Dentro del hogar, las filas `private` solo las ve su dueño. Cada tabla tiene tests pgTAP de aislamiento que corren en CI.
- **Alternativas:** un schema por hogar (sobredimensionado); filtrar solo en el frontend (inaceptable).
- **Razón:** la app se expandirá a varias familias y la información financiera es sensible. El aislamiento tiene que estar garantizado por la DB y verificado automáticamente.

### D-005 — Autenticación: Google + magic link; Apple diferido
- **Fecha:** 2026-10-07 · **Estado:** Firme
- **Decisión:** Supabase Auth con Google OAuth (cliente en GCP, gratis) y magic link por correo como alternativa universal. Más adelante, passkeys para desbloquear con Face ID.
- **Alternativas:** Sign in with Apple desde el día 1.
- **Razón:** "Sign in with Apple", incluso en web, requiere un Services ID del Apple Developer Program (USD 99 al año). Se agrega sin cambios de modelo si algún día se paga la cuenta.

### D-006 — Representación del dinero
- **Fecha:** 2026-10-07 · **Estado:** Firme
- **Decisión:** `bigint` en unidad mínima + `currency` ISO 4217 (`CLP` exponente 0, `USD` 2, `CLF` = UF exponente 4). Cada transacción guarda además `amount_clp` y `fx_rate` **congelados a su fecha**. El reparto usa el método de restos mayores.
- **Alternativas:** `numeric` con decimales; `float` (prohibido).
- **Razón:** exactitud, sin errores de redondeo acumulados, y un histórico que no cambia cuando se mueven el dólar o la UF.

### D-007 — Fuente de tasas: API CMF
- **Fecha:** 2026-10-07 · **Estado:** Firme
- **Decisión:** API de la CMF como fuente primaria (key gratuita, ya obtenida y verificada), mindicador.cl como respaldo. Un job diario (`pg_cron` → Edge Function `fx-sync`) llena `exchange_rates`. La UF futura conocida (hasta el día 9 del mes siguiente) también se guarda, para proyectar metas.
- **Razón:** los valores son oficiales y exactos, y el servicio es gratis.

### D-008 — Presupuesto base cero por sobres, con período configurable
- **Fecha:** 2026-10-07 · **Estado:** Firme
- **Decisión:** cada período reparte los ingresos en sobres hasta que "Por asignar" quede en $0. El hogar define `cycle_start_day`. Cada ingreso se asigna al período **que financia** (`funds_period_id`): si llega en los últimos `income_lookahead_days` del período, se sugiere el siguiente, y es editable. Cada miembro tiene una regla de pago (`fixed_day | last_business_day | variable`) editable, que sirve para estimar ingresos esperados. La barra de progreso compara el avance con el ritmo del período y la app proyecta el gasto al cierre.
- **Razón:** los sueldos llegan en días distintos (uno variable, el otro el último día hábil) y el presupuesto tiene que poder armarse antes de que llegue todo el dinero.

### D-009 — Tarjetas de crédito: impacto en la fecha de compra
- **Fecha:** 2026-10-07 · **Estado:** Firme (la implementación espera a que existan las tarjetas)
- **Decisión:** el gasto con crédito descuenta del presupuesto en la fecha de compra. Las cuotas se cargan cada una en el período de su facturación. Cada tarjeta guarda `statement_day` (facturación) y `due_day` (pago), y una vista de liquidez separada muestra cuándo sale la plata de la cuenta. Pagar la tarjeta es una **transferencia**, no un gasto.
- **Razón:** así se sabe si se están pasando en el momento en que se gasta, sin contar el gasto dos veces.

### D-010 — Reparto de gastos compartidos
- **Fecha:** 2026-10-07 · **Estado:** Firme
- **Decisión:** `split_mode` a nivel de hogar (`equal | proportional | custom`), con override por sobre y por transacción. El modo proporcional usa los ingresos del período (`period_incomes`). La app calcula el aporte de cada miembro, el remanente personal y el balance ("quién le debe a quién"), que se salda con `settlements`. Compartido o privado es una elección libre y modificable.
- **Razón:** requisito explícito. El reparto igual puede dejar a un miembro aportando más que su ingreso, y la app debe advertirlo.

### D-011 — Ingesta automática vía Gmail + Apps Script
- **Fecha:** 2026-10-07 · **Estado:** Firme
- **Decisión:** cada usuario crea un filtro en Gmail que etiqueta los correos de compra de sus bancos e instala un Google Apps Script (trigger cada 10–15 min) que envía asunto, remitente, fecha y texto plano a la Edge Function `ingest-email`, autenticado con un token personal (guardado como hash). El parser por banco vive en el servidor y crea una transacción `pending`. El correo crudo no se persiste. Respaldo: cartola mensual con recordatorio push.
- **Alternativas:** Cloudflare Email Routing con reenvío (requiere dominio propio, unos USD 10 al año; queda como evolución); Gmail API con OAuth (el scope es restringido: en modo de prueba los tokens vencen cada 7 días y publicarlo exige una auditoría de seguridad).
- **Razón:** es completamente gratis, no requiere dominio y deja los parsers centralizados en el servidor.

### D-012 — Sincronización: online-first con Realtime
- **Fecha:** 2026-10-07 · **Estado:** Firme
- **Decisión:** escrituras online con updates optimistas, más suscripción Realtime por `household_id` que invalida queries de TanStack Query. Todas las tablas llevan `updated_at` y soft delete para habilitar más adelante un outbox offline (IndexedDB) sin migrar el modelo.
- **Razón:** cubre el 95% del uso con poca complejidad. Lo offline queda en el backlog.

### D-013 — Hosting, entornos y CI
- **Fecha:** 2026-10-07 · **Estado:** Firme
- **Decisión:** Cloudflare Pages para la PWA (`develop` → preview/dev, `main` → prod). Dos proyectos Supabase (`financia-dev`, `financia-prod`). GitHub Actions corre lint, typecheck, tests y pgTAP en cada push. Las migraciones se aplican a dev desde CI y a prod solo con confirmación manual. El repo es privado, en la cuenta personal de Gonzalo.
- **Alternativas:** Vercel (equivalente; se elige Cloudflare porque además ofrece Email Routing y Workers si se adopta la alternativa de D-011).
- **Razón:** costo USD 0 y separación clara entre dev y prod, según HOW_WE_WORK.

### D-014 — Privacidad en la etapa familiar
- **Fecha:** 2026-10-07 · **Estado:** Firme hasta que la app se haga pública
- **Decisión:** el administrador (Gonzalo) tiene acceso técnico a todos los datos, y esto se informa a quienes usen la app. No se cifra en el cliente por ahora. Antes de una apertura pública se abre un sprint de cumplimiento de la Ley 21.719.
- **Razón:** cifrar los montos en el cliente rompería los cálculos del servidor (proyecciones, reparto), y el riesgo es aceptable en un círculo familiar.

### D-015 — Estructura del repo y herramientas
- **Fecha:** 2026-10-07 · **Estado:** Firme
- **Decisión:** un solo repo con `app/` (PWA), `supabase/` (migraciones, funciones y tests) e `integrations/` (Apps Script), con npm como gestor de paquetes. Sin herramienta de monorepo por ahora.
- **Razón:** simplicidad. Si aparece código compartido entre la app y las funciones (por ejemplo, `money`), se evalúan npm workspaces.

### D-016 — Diseño visual base
- **Fecha:** 2026-10-07 · **Estado:** Superada por D-017
- **Decisión:** look propio inspirado en la experiencia de Buddy, sin copiar sus assets ni su marca. Fondo `#F4F2FA`, acento `#5B3FD9`, tarjetas blancas de radio 22–28 px, un color por sobre, tipografías Bricolage Grotesque + Manrope, íconos de trazo. Barras con marcador de ritmo y tres estados (ok, warn, over).
- **Referencia:** https://claude.ai/artifact/PtrLeHY6ebYxPrsBNETGRF

### D-017 — Maqueta v1 aprobada como dirección visual
- **Fecha:** 2026-10-08 · **Estado:** Firme
- **Decisión:** se confirma D-016. La maqueta v1 (https://claude.ai/artifact/PtrLeHY6ebYxPrsBNETGRF, con el código fuente en `design/maqueta-v1/`) es la referencia visual y funcional para Finan-006 y el Sprint 1. Gonzalo: "me gusta mucho lo que veo, tiene mucho potencial".
- **Ajuste:** el segundo miembro del hogar se llama **Ayleen** (no "Pareja") en la maqueta y en los datos de ejemplo.

### D-018 — "Libre después de lo obligatorio" y ritmo por perfil de sobre
- **Fecha:** 2026-10-08 · **Estado:** Firme
- **Revisa:** la parte de ritmo y proyección de D-008 (el resto de D-008 sigue vigente).
- **Contexto (Gonzalo):** un ritmo diario lineal no sirve, porque a principio de mes se paga casi todo. Uno se mueve con lo que queda después de pagar lo obligatorio. También pidió un gráfico de la distribución total que se lea más rápido que las barras.
- **Decisión:**
  1. El número principal de la app es **"Libre para el día a día"** = ingresos del período − obligatorios (sobres `fixed`) − ahorro y metas − personales − lo gastado de los sobres variables − los excesos de obligatorios. Los obligatorios **no** participan del ritmo.
  2. Cada sobre variable tiene un **perfil de ritmo** (`pace_profile`):
     - `linear`: parejo durante el período.
     - `front_loaded`: un X% se espera al inicio del período (configurable) y el resto es parejo. Ejemplo: la compra grande del supermercado.
     - `eventual`: sin ritmo. Solo avisa si se excede, y no se extrapola (se proyecta con su monto asignado completo).
     - `learned` (futuro): curva aprendida del propio historial del hogar, después de 3 períodos con datos.
  3. **Esperado(día)** = Σ asignado × perfil(día). La alerta se compara contra eso, no contra días/días_totales.
  4. **Proyección** por sobre = gastado / esperado_fracción × asignado (los `eventual` aportan su asignado). Proyección total = Σ sobres + excesos.
  5. Inicio y escritorio muestran un **gráfico de dona "¿Dónde está el sueldo?"** con el total del período dividido en: obligatorio pagado, obligatorio por pagar, ahorro y metas, personales, gastado del día a día, y **libre**.
- **Alternativas:** ritmo lineal sobre todo el presupuesto (descartado: castiga el inicio de mes); excluir solo los gastos fijos pero mantener lineal el resto (descartado: el supermercado igual se ve mal al inicio).
- **Referencia:** maqueta v1, pantallas Inicio y Escritorio (versión del 2026-10-08).

### D-019 — React 19 en lugar de React 18; versiones base de las herramientas
- **Fecha:** 2026-10-08 · **Estado:** Firme
- **Revisa:** la versión de React indicada en D-002 (el resto de D-002 sigue vigente).
- **Decisión:** React 19 (versión estable actual). Herramientas al crear el proyecto (Finan-002): Vite 8, TypeScript 6, Vitest 5, ESLint 10 (flat config con `defineConfig`), TanStack Router 1 y TanStack Query 5. Node 24 LTS (`.nvmrc`).
- **Razón:** "React 18" en D-002 fue un descuido. Para un proyecto nuevo en octubre de 2026, React 19 es lo estable y todo el stack lo soporta.
- **Nota:** TypeScript 6 deja obsoleto `baseUrl`, así que el alias `@/` se define solo con `paths`.

### D-020 — Deploy de Pages desde GitHub Actions (wrangler) y config de Auth versionada
- **Fecha:** 2026-10-08 · **Estado:** Firme
- **Revisa:** el mecanismo de deploy de D-013 (Cloudflare Pages sigue siendo el hosting).
- **Decisión:**
  1. El proyecto de Pages `financia` (subdominio `financia-bp3.pages.dev`, porque `financia` ya estaba tomado) es de tipo *Direct Upload*. El job `deploy` de `ci.yml` construye y publica con `wrangler pages deploy`, solo si el job `app` pasó: `develop` → `develop.financia-bp3.pages.dev` (Supabase dev) y `main` → `financia-bp3.pages.dev` (Supabase prod).
  2. Las variables públicas del build (`SUPABASE_URL_*`, `SUPABASE_PUBLISHABLE_KEY_*`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_PAGES_PROJECT`) son **variables** de GitHub Actions. El único **secret** es `CLOUDFLARE_API_TOKEN`.
  3. La configuración de Auth de Supabase vive en `supabase/config.toml` y se aplica con `supabase config push`: la base es dev y `[remotes.production]` define los overrides de prod. Los secretos se leen con `env(...)` desde `financia/.env`. **Siempre se revisa `config diff` antes de un push**, porque el push compara toda la sección y puede debilitar valores remotos.
- **Alternativas:** integración Git nativa de Cloudflare (descartada: no se puede usar con un proyecto creado por API, y deja el build fuera del CI); configurar Auth a mano en el dashboard (descartado: no queda versionado y no es reproducible).
- **Razón:** un solo pipeline versionado, en el que nada se publica si los tests fallan, y una configuración de Auth reproducible para ambos entornos.

### D-021 — Producto antes que acceso; sesión de desarrollo temporal
- **Fecha:** 2026-10-08 · **Estado:** Superada por D-026
- **Revisa:** el orden del Sprint 0 en TODO.md (D-005 sigue vigente: el login definitivo será Google + magic link).
- **Contexto (Gonzalo):** "lo que me importa más que el login es que construyas lo que maqueteamos, y que la aplicación esté funcionable, escalable, el backend armado… el login y deploy deberían ser lo último".
- **Decisión:**
  1. El Sprint 1 pasa a ser **"Producto según la maqueta"**: modelo de datos completo del núcleo, motor del presupuesto y las 6 pantallas funcionando contra Supabase dev. El login (Finan-010), la PWA instalable (Finan-005) y pgTAP en CI (Finan-009) pasan al **Sprint 2 "Acceso y cierre"**, junto con las invitaciones.
  2. Mientras tanto, la app usa una **sesión de desarrollo**: usuarios de prueba (`Gonzalo (dev)` y `Ayleen (dev)`) creados por script en `financia-dev`, con contraseña. En `npm run dev` la app inicia sesión sola con `VITE_DEV_LOGIN_EMAIL` / `VITE_DEV_LOGIN_PASSWORD` del `.env`. En el deploy de `develop` se muestra un formulario mínimo "Acceso de desarrollo" (correo y contraseña).
  3. Todo el desarrollo pasa por **la misma RLS que producción**: no hay atajos con la secret key en el frontend.
  4. Producción no recibe deploy de la app hasta que exista el login definitivo (Finan-010).
- **Alternativas:** Supabase local con Docker (descartado: no hay Docker en el PC y suma peso); una capa de datos falsa en memoria (descartado: el pedido es tener el backend real armado, y duplicaría trabajo).
- **Riesgo aceptado:** las credenciales de los usuarios de prueba viven en el `.env` local y solo dan acceso a datos sintéticos de dev.

### D-022 — Motor del presupuesto en TypeScript puro; la DB garantiza integridad
- **Fecha:** 2026-10-08 · **Estado:** Firme
- **Decisión:** los cálculos de D-018 (libre, ritmo, proyección, dona), el reparto (D-009) y el balance entre miembros viven en un módulo TypeScript **sin dependencias de React ni Supabase** (`app/src/features/budget/engine/`), probado con los números de la maqueta. La base de datos se encarga de la integridad: constraints, RLS, triggers (conversión a CLP, reglas de privacidad) y RPC (crear períodos).
- **Alternativas:** calcular todo en SQL con RPC (más difícil de probar, y la UI optimista igual necesitaría recalcular en el cliente); vistas materializadas (innecesario a esta escala).
- **Razón:** una sola implementación, tests rápidos, y el mismo módulo se puede importar desde una Edge Function (Deno) para las alertas push del Sprint 3.

### D-023 — Integridad multi-tenant con llaves foráneas compuestas
- **Fecha:** 2026-10-08 · **Estado:** Firme
- **Decisión:** cada tabla padre de dominio declara `unique (household_id, id)` y las hijas referencian `(household_id, <padre>_id)`. Los usuarios se referencian como `(household_id, user_id) → household_members`. Así, una transacción nunca puede apuntar a la cuenta, el sobre o el miembro de otro hogar, aunque una política de RLS tuviera un error.
- **Razón:** defensa en profundidad (la RLS protege la lectura; las FK compuestas protegen la coherencia de lo que se escribe).

### D-024 — Privacidad: sobres personales y movimientos privados
- **Fecha:** 2026-10-08 · **Estado:** Firme
- **Decisión:**
  1. Cada hogar tiene 4 grupos de sobres: `fixed` (Obligatorios), `variable` (Día a día), `savings` (Ahorro y metas) y `personal` (Personales). Se crean solos al crear el hogar.
  2. Cada miembro tiene **un sobre personal** propio y privado (lo crea un trigger al unirse al hogar). Su monto no se asigna: se calcula como `ingreso del miembro − su aporte a lo compartido` según el modo de reparto (maqueta: "Personales · privados · calculados").
  3. Un movimiento `private` solo puede ir al sobre personal de quien lo crea (o sin sobre). No entra al reparto ni a los sobres compartidos, y solo lo ve su autor (RLS). Un trigger lo valida.
  4. Las cuentas son visibles para todo el hogar; `owner_id` indica de quién son. La columna `visibility` de cuentas queda reservada.
- **Razón:** respeta "compartido o privado lo elige cada usuario" sin que lo privado de uno descuadre los sobres del otro.

### D-025 — Gráficos con CSS y SVG propios; Recharts se pospone
- **Fecha:** 2026-10-08 · **Estado:** Firme
- **Revisa:** la elección de Recharts en D-002 (el resto sigue vigente).
- **Decisión:** la dona (`conic-gradient`) y el gráfico de gasto acumulado del escritorio se dibujan con CSS y elementos propios, como en la maqueta. Recharts se incorpora solo si aparece un gráfico que lo justifique (por ejemplo, estadísticas históricas).
- **Razón:** la maqueta ya resuelve ambos gráficos sin librería; ahorra unos 100 KB de JavaScript en una PWA que se usa desde el celular.

### D-026 — Desarrollo por funcionalidades verticales: tabla → backend → interfaz
- **Fecha:** 2026-10-08 · **Estado:** Firme
- **Revisa:** D-021 (orden del trabajo y sesión de desarrollo).
- **Contexto (Gonzalo):** "Vamos a ligar desarrollos backend con una contraparte en front end para poder probarlo… cosa de poder desarrollar y testear sin tener un mega monstruo que deba testear finalmente, iremos paso a paso". Y: "antes de subir un commit o pasar a otro ticket, vamos a seguir la lógica del desarrollo. Tabla – consumo backend – interfaz de usuario".
- **Decisión:**
  1. Cada ticket es una **funcionalidad vertical**: la tabla (o la parte que le toca), su consumo desde la app (queries, mutaciones, RPC) y la pantalla que la expone. Así cada ticket se prueba en el navegador.
  2. **El login va primero** (Finan-010): el backend de auth ya está listo y es lo que se usará de verdad. Se descarta la **sesión de desarrollo** con usuarios de prueba (punto 2 de D-021); Gonzalo prueba con su propia cuenta de Google contra dev.
  3. Cada ticket termina **en validación**: Gonzalo lo prueba y, recién con su visto bueno, se commitea y se empieza el siguiente (AGENT.md §5).
  4. Lo ya construido se reutiliza: las tablas de Finan-013 (aplicadas en dev) son la capa "tabla" de los tickets de cuentas, sobres, presupuesto, gastos y reparto, y se validan a través de sus pantallas. La migración de metas (escrita y aplicada en dev, sin commit) se incorpora al ticket de Metas (Finan-014).
- **Se mantiene de D-021:** todo pasa por la misma RLS que producción, y producción no recibe deploy de la app sin confirmación de Gonzalo.
- **Razón:** entregas pequeñas que Gonzalo puede probar una a una, en vez de una gran entrega imposible de revisar al final.

### D-027 — Login solo con Google (sin magic link)
- **Fecha:** 2026-10-08 · **Estado:** Firme
- **Revisa:** D-005 (que incluía magic link por correo).
- **Contexto (Gonzalo):** "el login no usará magic link. Solo google".
- **Decisión:** el único método de acceso es Google OAuth. El proveedor de correo de Supabase se desactiva (`[auth.email] enable_signup = false`) en dev y prod, para que no quede habilitado un método que no se usa. Apple sigue diferido (D-005).
- **Consecuencia:** quien no tenga cuenta de Google no puede entrar. Si un familiar lo necesita, se revisa esta decisión.
- **Razón:** menos superficie de ataque, sin correos transaccionales que configurar y un solo flujo que probar en el iPhone.
