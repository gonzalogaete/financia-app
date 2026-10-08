# Financia — CLAUDE.md

> La constitución del proyecto. Es lo primero que lee el agente en cada sesión.
> Si algo de aquí choca con lo que el agente "cree que sería mejor", gana este archivo.
> Para cambiarlo, primero se agrega una entrada en DECISIONS.md.

---

## Qué es

Financia es una app de finanzas del hogar, inspirada en la experiencia de Buddy (presupuestos por sobres, barras de progreso, colores) pero con marca propia. Resuelve un problema concreto: una pareja que necesita **la misma información financiera, sincronizada al instante**, entre sus PCs con Windows y sus iPhones.

Lo que hace (visión completa; el alcance por sprint está en TODO.md):
- Reparte los ingresos del período en **sobres** (presupuesto base cero) y muestra en vivo cuánto queda en cada uno.
- Compara el gasto con el **ritmo del período** y **proyecta** si se va a pasar del presupuesto.
- Reparte los gastos compartidos entre los miembros (igual, proporcional a los ingresos o personalizado) y calcula quién le debe a quién.
- Lleva **metas de ahorro** en CLP, USD o UF, con tasas oficiales de la CMF.
- **Ingesta automática** de gastos desde los correos de compra de los bancos, y cartola mensual como respaldo.
- (Futuro) Tarjetas de crédito con fecha de facturación, fecha de pago y cuotas.

Nombre provisorio: "Financia" (puede cambiar). Prefijo de tickets: `Finan-NNN`.

---

## Stack (fijo salvo cambio vía DECISIONS.md)

| Capa | Elección | Decisión |
|---|---|---|
| Plataforma | **PWA**, una sola app web instalable en iPhone, Android y Windows | D-001 |
| Frontend | Vite 8 + React 19 + TypeScript 6 (strict) | D-002, D-019 |
| UI | Tailwind CSS + Radix UI (vía shadcn/ui) + Framer Motion | D-002 |
| Datos en cliente | TanStack Query + TanStack Router | D-002 |
| Formularios | react-hook-form + zod | D-002 |
| Gráficos | Recharts | D-002 |
| PWA | vite-plugin-pwa (Workbox) | D-001 |
| Backend | Supabase: Postgres, Auth, Realtime, Edge Functions (Deno), pg_cron + pg_net | D-003 |
| Auth | Solo Google OAuth (proveedor de correo desactivado); Apple diferido | D-005, D-027 |
| Hosting web | Cloudflare Pages | D-013 |
| CI/CD | GitHub Actions + Supabase CLI | D-013 |
| Tests | Vitest + Testing Library (front), pgTAP (DB), Playwright (e2e, más adelante) | D-004 |
| Tasas | API CMF (primaria) + mindicador.cl (respaldo) | D-007 |

---

## Estructura del repositorio (objetivo)

```
financia/
├── .claude/                    ← sistema de trabajo (este archivo y compañía)
├── app/                        ← PWA
│   ├── public/                 ← íconos, manifest assets
│   └── src/
│       ├── features/           ← un dominio por carpeta
│       │   ├── auth/
│       │   ├── household/
│       │   ├── accounts/
│       │   ├── budget/         ← períodos, sobres, ritmo, proyección
│       │   ├── transactions/
│       │   ├── split/          ← reparto y balances
│       │   ├── goals/
│       │   └── ingest/         ← pendientes por confirmar, cartolas
│       ├── components/ui/      ← componentes base (Button, Card, ProgressBar…)
│       ├── lib/                ← supabase client, money, dates, fx
│       └── routes/
├── supabase/
│   ├── migrations/             ← SQL versionado; nunca editar uno ya aplicado
│   ├── functions/              ← Edge Functions: fx-sync, ingest-email, push-dispatch, reminders
│   ├── tests/                  ← pgTAP
│   └── seed.sql                ← datos de desarrollo (nunca datos reales)
├── integrations/
│   └── gmail-apps-script/      ← script que cada usuario instala en su Gmail
└── .github/workflows/
```

---

## Modelo de datos

Convenciones globales:
- PK `id uuid default gen_random_uuid()`.
- Toda tabla de dominio lleva `household_id` (el tenant), `created_at`, `updated_at` (trigger) y, si es editable por usuarios, `deleted_at` (soft delete).
- **Dinero:** `bigint` en unidad mínima + `currency char(3)`. Exponentes ISO 4217: `CLP` = 0, `USD` = 2, `CLF` (UF) = 4. Nunca `float` ni `numeric` sin control. Ver D-006.
- Tasas: `numeric(14,4)`, expresadas en CLP por unidad.
- Fechas contables (`occurred_on`, `starts_on`) son `date` en hora de Chile (`America/Santiago`). Los instantes son `timestamptz`.
- `visibility`: `shared | private`. Lo `private` lo ve solo su `owner_id`/`created_by`.

### Núcleo (Finan-008 y Finan-013)

```
profiles            id (= auth.users.id), display_name, avatar_url
households          id, name, base_currency='CLP', cycle_start_day (1–28),
                    income_lookahead_days (def. 5), split_mode (equal|proportional|custom),
                    custom_split jsonb
household_members   household_id, user_id, role (owner|member), joined_at
household_invites   id, household_id, email, token_hash, expires_at, accepted_at

member_pay_rules    household_id, user_id (PK compuesta), rule (fixed_day|last_business_day|variable),
                    day, label, expected_amount, currency
holidays            date, name, kind (legal|bank)    -- feriados de Chile (días hábiles); global
exchange_rates      date, currency (USD|CLF), value_clp, source (cmf|mindicador|manual)  PK(date,currency)

accounts            id, household_id, owner_id (titular; NULL = compartida), visibility (reservada:
                    siempre shared, D-024), bank, type (debit|credit|cash|savings), name, currency,
                    initial_balance, credit_limit, statement_day, due_day, sort, archived_at
category_groups     id, household_id, name, kind (fixed|variable|savings|personal), sort
                    -- un grupo por kind y hogar; se crean solos con el hogar (D-024)
categories          id, household_id, group_id, name, icon, color (tono de la paleta env-*),
                    visibility, owner_id, split_mode_override,
                    pace_profile (linear|front_loaded|eventual|learned), pace_params jsonb,
                    sort, archived_at                -- ritmo solo aplica a grupos variable (D-018)
                    -- privado ⇔ sobre personal; uno por miembro, creado al unirse (D-024)

budget_periods      id, household_id, starts_on, ends_on   -- solo vía RPC ensure_period
period_incomes      id, household_id, period_id, user_id, label, expected_amount,
                    received_amount, received_on, transaction_id   -- esperado vs confirmado
budget_allocations  household_id, period_id, category_id (PK period+category), amount,
                    rollover_mode (none|carry|to_goal)   -- los sobres personales no se asignan

transactions        id, household_id, kind (expense|income|transfer), account_id,
                    transfer_account_id, category_id, created_by (lo fija la DB), paid_by,
                    amount, currency (CLP|USD), amount_clp (lo calcula la DB), fx_rate,
                    occurred_on, description, merchant, visibility, split_mode_override,
                    funds_period_id, source (manual|email|import|recurring), fingerprint,
                    status (pending|confirmed), created_at, updated_at, deleted_at
                    -- cuotas/estados de cuenta se agregan en el Sprint 5
recurring_rules     id, household_id, template jsonb, rrule, next_run_on      (Sprint 3)
settlements         id, household_id, period_id, from_user, to_user, amount, settled_on, created_by
```

Integridad (D-023): toda referencia entre tablas de dominio es una FK compuesta `(household_id, …)`; los usuarios se referencian como `(household_id, user_id) → household_members`.
RPC: `create_household(name)`, `ensure_period(household_id, date)` (crea el período, copia asignaciones del anterior e ingresos esperados de las reglas de pago).

### Metas (Finan-014)

```
goals               id, household_id, name, icon, target_amount, target_currency,
                    target_date, account_id, visibility, owner_id
goal_contributions  id, goal_id, amount, currency, amount_clp, occurred_on, transaction_id
```

### Ingesta y notificaciones (Sprint 4)

```
ingest_addresses    user_id, token_hash, created_at, revoked_at   -- el token se muestra una sola vez
merchant_rules      household_id, pattern, category_id, priority
import_batches      id, household_id, account_id, bank, period, file_name, rows, created_by
push_subscriptions  user_id, endpoint, p256dh, auth, device_label, created_at
reminders           user_id, kind (cartola|budget_alert|…), rrule, next_run_at, payload jsonb
```

### Tarjetas de crédito (Sprint 5, cuando existan)

```
card_statements     id, account_id, closes_on (facturación), due_on (pago), total, paid_tx_id
installment_plans   id, household_id, total_amount, n_installments, installment_amount,
                    first_statement_id
```

---

## Flujos críticos

1. **Login y onboarding:** Google → `profiles` → crear hogar (owner) o aceptar invitación (`household_invites`) → configurar reglas de pago y cuentas.
2. **Registrar gasto:** update optimista en TanStack Query → `insert` → Realtime (canal filtrado por `household_id`) → los demás dispositivos invalidan sus queries.
3. **Período de presupuesto:** cada hogar tiene `cycle_start_day`. Un ingreso que llega dentro de los últimos `income_lookahead_days` del período **financia el siguiente** (sugerido y editable vía `funds_period_id`). "Por asignar" separa lo confirmado de lo esperado.
4. **Libre, ritmo y proyección (D-018):**
   ```
   libre          = ingresos − obligatorios − ahorro − personales − gastado_variable − excesos_obligatorios
   perfil(d)      = linear: d/D
                    front_loaded(p, k): d ≤ k ? p·d/k : p + (1−p)·(d−k)/(D−k)   (p=0.4, k=3 por defecto)
                    eventual: sin ritmo
   esperado(d)    = Σ_sobres_con_ritmo asignado × perfil(d)
   estado sobre   = over si gastado > asignado; warn si gastado/asignado > perfil(d) + 0,03; ok en otro caso
   proyección     = Σ gastado/perfil(d) (con tope inferior en lo gastado) + Σ asignado de eventuales + excesos
   ```
   Los obligatorios no tienen ritmo: se muestran como pagados o por pagar. Si la proyección supera el libre: alerta en la app + push.
   Inicio muestra además la dona **"¿Dónde está el sueldo?"** (obligatorio pagado / por pagar, ahorro, personales, gastado, libre).
5. **Reparto:** `split_mode` del hogar (o el override del sobre o la transacción). En modo proporcional se usan los `period_incomes` del período. El redondeo usa **restos mayores** para que la suma cuadre al peso. El balance del período genera `settlements`.
6. **Tasas:** `pg_cron` diario → Edge Function `fx-sync` → CMF (`/uf`, `/dolar`) → `exchange_rates`. La CMF devuelve los valores como **texto con formato chileno** (`"41.114,54"`); hay que parsearlo. Si la CMF falla, se usa mindicador.cl.
7. **Ingesta por correo:** filtro de Gmail (etiqueta) → Google Apps Script del usuario (trigger cada 10–15 min) → `POST` a la Edge Function `ingest-email` con el token del usuario → parser por banco → transacción `pending` + categoría sugerida por `merchant_rules` → push "¿Confirmas?". **El correo crudo no se persiste.**
8. **Cartola mensual:** recordatorio push (`reminders`) → subir Excel/CSV → parser por banco → conciliación por `fingerprint` (fecha + monto + comercio normalizado) para no duplicar lo que llegó por correo.
9. **Crédito (futuro):** el gasto impacta el presupuesto en la fecha de compra; cada cuota, en el período de su facturación. La vista de liquidez usa `card_statements.due_on`.

---

## Lo que ya existe (no reconstruir)

- Sistema de trabajo en `.claude/`.
- **Maqueta v1** (6 pantallas: inicio, agregar gasto, presupuesto y reparto, movimientos, metas y escritorio): https://claude.ai/artifact/PtrLeHY6ebYxPrsBNETGRF. Es la referencia visual hasta que existan los design tokens en código (Finan-006).
- API key de la CMF en `financia/.env` (`CMF_API_KEY`), verificada el 2026-10-07.
- Base de la PWA en `app/` (Finan-002): router con TanStack Router (código, sin generación de archivos), TanStack Query, `lib/money.ts` con `formatMoney` y tests.
- Sistema visual (Finan-006): tokens en el `@theme` de `app/src/styles.css` (fuente única de verdad, con test de contraste AA), fuentes auto-hospedadas y componentes en `app/src/components/ui/` (`Button`, `Card`, `Amount`, `SegmentedControl`, `Chip`, `Icon`, `CategoryIcon`, `ProgressBar`, `DistributionDonut`). Lógica de ritmo en `lib/pace.ts` (D-018). Catálogo en `/dev/ui` (solo en desarrollo).
- Supabase (Finan-007): proyectos `financia-dev` (`tftxngfkzevgaejtxcte`) y `financia-prod` (`lityigwgckenirueblao`), `supabase/` inicializado y CLI enlazado a dev.
- Deploy (Finan-004, D-020): `ci.yml` publica `develop` → https://develop.financia-bp3.pages.dev y `main` → https://financia-bp3.pages.dev. Headers de seguridad en `app/public/_headers`. Auth de Supabase versionado en `supabase/config.toml` (Google activo en dev y prod; `[remotes.production]` para los overrides).
- Núcleo del presupuesto (Finan-013), **aplicado solo en dev**: tasas, feriados 2026–2027, reglas de pago, cuentas, grupos y sobres, períodos (RPC `ensure_period`), ingresos, asignaciones, movimientos (`amount_clp` y reglas de privacidad por trigger) y saldos. `rls-smoke.mjs` cubre estas tablas (47 verificaciones).
- Migración base (Finan-008), **aplicada en dev y prod**: `profiles`, `households`, `household_members`, helpers `is_household_member` / `is_household_owner` / `shares_household_with`, RPC `create_household`, trigger de perfil. Prueba de humo end-to-end del RLS: `supabase/scripts/rls-smoke.mjs` (solo dev). Cliente tipado en `app/src/lib/supabase.ts`; tipos con `npm run db:types`.

---

## Variables de entorno

Archivo `financia/.env` (local, **nunca** en git). La plantilla está en `.env.example`.

| Variable | Dónde se usa | Notas |
|---|---|---|
| `CMF_API_KEY` | Edge Function `fx-sync` | En producción va como secret de Supabase |
| `VITE_SUPABASE_URL` | Frontend | Pública por diseño |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Frontend | Pública por diseño (antes "anon key"); la protección real es RLS |
| `SUPABASE_SECRET_KEY` | Edge Functions y CI | **Nunca** en el frontend (antes "service_role") |
| `SUPABASE_ACCESS_TOKEN` | CI (Supabase CLI) | Secret de GitHub |
| `SUPABASE_PROJECT_REF_DEV` / `_PROD` | CI, scripts | No son secretos |
| `SUPABASE_DB_PASSWORD_DEV` / `_PROD` | Local (`supabase link`, `db push`) | Solo en `.env`, nunca en CI salvo como secret |
| `GOOGLE_OAUTH_CLIENT_ID` / `_SECRET` | Panel de Supabase Auth | Cliente OAuth de GCP |
| `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` | Push (frontend: solo la pública) | |

---

## Reglas de seguridad (nunca se rompen)

1. **RLS activado en toda tabla** del esquema `public`. Una migración que cree una tabla sin RLS y sin sus políticas no pasa CI.
2. Las políticas autorizan con `is_household_member(household_id)` (función `security definer`) basada en `auth.uid()`. **Nunca** se confía en un `household_id` o `user_id` enviado por el cliente para autorizar.
3. Las filas `private` solo las ve y edita su dueño, también dentro del mismo hogar.
4. Cada tabla nueva lleva un **test pgTAP de aislamiento**: un usuario del hogar A no puede leer ni escribir datos del hogar B, y un miembro no ve lo privado de otro miembro.
5. La secret key de Supabase y la key de la CMF viven solo en Edge Functions y secrets de CI.
6. Los correos bancarios crudos no se guardan: se parsean en memoria y se descartan.
7. Los tokens (ingesta, invitaciones) se guardan como hash SHA-256 y se muestran una sola vez.
8. El dinero jamás se maneja como `float`, ni en SQL ni en TypeScript.
9. Las validaciones de negocio viven en la DB (constraints, RLS, RPC) o en Edge Functions, no solo en el frontend.

## ROLES
Financia-app será quien se encargue de todo lo visual y funcionalidades también de empaquetar y enviar al backend
Financia-API, será el encargado de logins, accesos, tokens, y encapsular reuqest HTTPS en conjunto del CRUD y funcionalidades, calculos, etc. El frontend debe ser lo más limpio posible el backend se ecarga de escalabilidad y protocolos de construcción de aplicaciones.