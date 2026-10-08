# TODO.md — Estado del proyecto

_Última actualización: 2026-10-08_

---

## Sprint 1 — Funcionalidades de la maqueta, una a una ⏳ (actual)

Forma de trabajo (D-026): cada ticket recorre **tabla → consumo desde el backend → interfaz** y se prueba en el navegador. Gonzalo lo valida y, recién entonces, se commitea y se pasa al siguiente. Los tickets van **en este orden**:

| # | Ticket | Funcionalidad | Tabla | Estado |
|---|---|---|---|---|
| 1 | Finan-010 | Entrar con Google (solo Google, D-027) y crear el hogar, con el armazón de navegación | ya existe (Finan-008) | backlog · **siguiente** |
| 2 | Finan-028 | Cuentas en cualquier institución financiera de Chile | `accounts` en dev + catálogo `institutions` nuevo | backlog |
| 3 | Finan-029 | Sobres y su ritmo | ya existe en dev (Finan-013) | backlog |
| 4 | Finan-030 | Presupuesto del mes: sueldos, días de pago y asignación | ya existe en dev (Finan-013) | backlog |
| 5 | Finan-031 | Registrar gastos y ver los movimientos | ya existe en dev (Finan-013) | backlog |
| 6 | Finan-032 | Inicio: libre, ritmo, proyección y dona | no requiere | backlog |
| 7 | Finan-027 | Ayleen se une al hogar (invitaciones) | nueva | backlog |
| 8 | Finan-033 | Reparto entre Gonzalo y Ayleen, y balance | ya existe en dev (Finan-013) | backlog |
| 9 | Finan-026 | UF y dólar del día (CMF) y gastos en USD | ya existe en dev + Edge Function | backlog |
| 10 | Finan-014 | Metas de ahorro en CLP, USD y UF | escrita y aplicada en dev, sin commit | backlog |
| 11 | Finan-025 | Sincronización en tiempo real | publicación Realtime | backlog |
| 12 | Finan-023 | Vista de escritorio | no requiere | backlog |

Trabajo previo de este sprint:

| Ticket | Título | Estado |
|---|---|---|
| Finan-012 | Replanificación: producto antes que acceso (superada en parte por D-026) | ✅ done (2026-10-08) |
| Finan-013 | Migración del núcleo (capa "tabla" de los tickets 2 a 5 y 8) | 🧪 en validación a través de esos tickets · solo dev |
| Finan-034 | Backlog reorganizado en tickets verticales (D-026) | 🧪 en validación (Gonzalo revisa el backlog) |
| Finan-015 a 022 y 024 | Tickets horizontales reemplazados por los verticales | 🗑️ discarded (razón en cada archivo) |

Pendientes de Gonzalo:
- [ ] Revisar este backlog (Finan-034)
- [x] Login: solo Google, sin magic link (D-027)
- [x] Cuentas: cualquier institución de Chile, no solo los 3 bancos (Finan-028)
- [ ] Confirmar cuándo aplicar en prod las migraciones nuevas (por ahora solo dev)
- [ ] ¿Borrar `client_secret_….json` de Descargas? (ya está en `.env`)

---

## Sprint 2 — Cierre y producción

Objetivo: Gonzalo y Ayleen **instalan la app en sus iPhones y PCs** y empiezan a usarla con datos reales en producción.

| Ticket | Título | Estado |
|---|---|---|
| Finan-005 | PWA instalable (manifest, service worker, íconos) + verificar el login dentro de la app instalada | backlog |
| Finan-009 | Tests pgTAP de aislamiento entre hogares en CI | backlog |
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
