# TODO.md — Estado del proyecto

_Última actualización: 2026-10-08_

---

## Sprint 1 — Producto según la maqueta ⏳ (actual)

Objetivo (D-021): las 6 pantallas de la maqueta funcionando contra la base real de dev, con el modelo de datos completo del núcleo, el motor del presupuesto y la sincronización entre dispositivos. Se trabaja con una **sesión de desarrollo** (usuarios de prueba); el login definitivo va en el Sprint 2.

| Ticket | Título | Estado |
|---|---|---|
| Finan-012 | Replanificación: producto antes que acceso | ✅ done (2026-10-08) |
| Finan-013 | Migración del núcleo: cuentas, sobres, períodos, ingresos y movimientos | ✅ done (2026-10-08) · solo dev |
| Finan-014 | Migración de metas y aportes | backlog |
| Finan-015 | Sesión de desarrollo y datos semilla de octubre | backlog |
| Finan-016 | Motor del presupuesto: libre, ritmo, proyección, dona, reparto y balance | backlog |
| Finan-017 | Shell de la app: navegación, hogar y período activos | backlog |
| Finan-018 | Pantalla Inicio | backlog |
| Finan-019 | Agregar movimiento: gasto, ingreso y transferencia | backlog |
| Finan-020 | Movimientos: lista, filtros, edición, balance y saldar | backlog |
| Finan-021 | Presupuesto y reparto | backlog |
| Finan-022 | Metas | backlog |
| Finan-023 | Vista de escritorio | backlog |
| Finan-024 | Configuración: cuentas, sobres, hogar y días de pago | backlog |
| Finan-025 | Sincronización en tiempo real entre dispositivos | backlog |
| Finan-026 | Tasas UF y USD automáticas desde la CMF | backlog |

Pendientes de Gonzalo:
- [ ] Confirmar cuándo aplicar en prod las migraciones nuevas (por ahora solo dev)
- [ ] ¿Borrar `client_secret_….json` de Descargas? (ya está en `.env`)

---

## Sprint 2 — Acceso y cierre

Objetivo: Gonzalo y Ayleen **instalan la app en sus iPhones y PCs, inician sesión con Google y usan el mismo hogar**. Recién aquí se publica producción.

| Ticket | Título | Estado |
|---|---|---|
| Finan-009 | Tests pgTAP de aislamiento entre hogares en CI | backlog |
| Finan-005 | PWA instalable (manifest, service worker, íconos) | backlog |
| Finan-010 | Login con Google y magic link (reemplaza la sesión de desarrollo) | backlog |
| Finan-027 | Invitar a Ayleen al hogar | backlog |
| — | Onboarding: crear hogar, cuentas, sobres y días de pago al primer ingreso | por crear |
| — | Migraciones a prod + primer deploy de `main` (con confirmación de Gonzalo) | por crear |

---

## Sprint 0 — Fundaciones ✅ (cerrado el 2026-10-08)

| Ticket | Título | Estado |
|---|---|---|
| Finan-001 | Repositorio git y publicación en GitHub | ✅ done (2026-10-08) |
| Finan-002 | Scaffold de la PWA (Vite + React + TS) | ✅ done (2026-10-08) |
| Finan-003 | CI en GitHub Actions (lint, typecheck, test, build) | ✅ done (2026-10-08) |
| Finan-004 | Deploy en Cloudflare Pages (dev y prod) | ✅ done (2026-10-08) · dev: develop.financia-bp3.pages.dev |
| Finan-006 | Design tokens y componentes base desde la maqueta v1 | ✅ done (2026-10-08) |
| Finan-007 | Proyectos Supabase dev/prod + CLI + tipos generados | ✅ done (2026-10-08) |
| Finan-008 | Migración base: perfiles, hogares, miembros y RLS | ✅ done (2026-10-08) · aplicada en dev y prod |
| Finan-011 | Maqueta: libre tras obligatorios, ritmo por perfil, dona | ✅ done (2026-10-08) |

Finan-005, Finan-009 y Finan-010 pasaron al Sprint 2 (D-021).

---

## Sprints futuros (alto nivel)

### Sprint 3 — Avisos y automatizaciones
- Notificaciones push (VAPID, suscripciones, Edge Function `push-dispatch`)
- Alertas de proyección de sobregasto (reutiliza el motor de Finan-016, D-022)
- Gastos recurrentes
- Perfil de ritmo `learned`

### Sprint 4 — Ingesta automática
- Edge Function `ingest-email` + tokens de ingesta por usuario
- Google Apps Script instalable + guía de configuración del filtro de Gmail
- Parsers por banco (requiere ejemplos de correos reales con datos tapados)
- Reglas de comercio → categoría sugerida; bandeja "Por confirmar" (la UI ya existe desde Finan-020)
- Importación de cartolas (Excel/CSV) por banco + conciliación por fingerprint
- Recordatorio mensual push para subir la cartola

### Sprint 5 — Tarjetas de crédito (cuando existan)
- Cuentas de crédito con fecha de facturación y fecha de pago
- Estados de cuenta, cuotas y vista de liquidez
- Pago de tarjeta como transferencia

### Backlog sin sprint
- Modo offline (outbox en IndexedDB)
- Passkeys / Face ID
- Sign in with Apple (requiere Apple Developer)
- Modo oscuro
- Estadísticas históricas y comparativas mes a mes
- Cumplimiento de la Ley 21.719 antes de cualquier apertura pública
- Empaquetar con Capacitor si se publica en tiendas
- Fijar `wranglerVersion` en el workflow de deploy

---

## Sprints completados

- **Sprint 0 — Fundaciones** (2026-10-07 → 2026-10-08)
