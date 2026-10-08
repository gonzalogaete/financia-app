# TODO.md — Estado del proyecto

_Última actualización: 2026-10-07_

---

## Sprint 0 — Fundaciones ⏳ (actual)

Objetivo: repo, CI, deploy, PWA instalable, base de datos con aislamiento probado y login con Google. Al cerrar el sprint, Gonzalo y su esposa pueden **instalar la app en sus iPhones y PCs e iniciar sesión**.

| Ticket | Título | Estado |
|---|---|---|
| Finan-001 | Repositorio git y publicación en GitHub | ✅ done (2026-10-08) |
| Finan-002 | Scaffold de la PWA (Vite + React + TS) | ✅ done (2026-10-08) |
| Finan-003 | CI en GitHub Actions (lint, typecheck, test, build) | backlog |
| Finan-004 | Deploy en Cloudflare Pages (dev y prod) | backlog |
| Finan-005 | PWA instalable (manifest, service worker, íconos) | backlog |
| Finan-006 | Design tokens y componentes base desde la maqueta v1 | backlog (maqueta aprobada, D-017) |
| Finan-007 | Proyectos Supabase dev/prod + CLI + tipos generados | backlog |
| Finan-008 | Migración base: perfiles, hogares, miembros y RLS | backlog |
| Finan-009 | Tests pgTAP de aislamiento entre hogares en CI | backlog |
| Finan-010 | Login con Google y magic link | backlog |
| Finan-011 | Maqueta: libre tras obligatorios, ritmo por perfil, dona | ✅ done (2026-10-08) |

Bloqueos y pendientes de Gonzalo:
- [x] Reiniciar VS Code y correr `gh auth login` (L-001)
- [x] Aprobar la maqueta v1 (D-017)
- [x] Cuenta en Cloudflare + `wrangler login`
- [ ] Supabase: cuenta ✅ · CLI con sesión ✅ · **falta crear la organización (plan Free) en el dashboard**
- [ ] GCP (`financia-data-lake`): el aviso de "cuenta de facturación vencida" indica que hay una cuenta de facturación (sin pago válido). Falta **desvincularla del proyecto** (Inhabilitar facturación)

---

## Sprints futuros (alto nivel)

### Sprint 1 — Núcleo del presupuesto
- Onboarding: crear hogar e invitar a Ayleen (invitaciones con token)
- Reglas de pago por miembro (día fijo, último día hábil, variable) y tabla de feriados
- Cuentas (débito y efectivo) y sobres (grupos: fijos, variables, ahorro, personales)
- Períodos de presupuesto, ingresos del período y "Por asignar"
- Registrar gasto, ingreso y transferencia (pantalla de ingreso rápido)
- Inicio: sobres con barra y marcador de ritmo
- Sincronización Realtime entre dispositivos

### Sprint 2 — Ritmo, reparto y avisos
- Perfiles de ritmo por sobre (`linear`, `front_loaded`, `eventual`) y "libre" (D-018)
- Proyección al cierre por sobre y total (RPC + tests con los casos de la maqueta)
- Dona "¿Dónde está el sueldo?" en Inicio y Escritorio
- Modos de reparto igual, proporcional y personalizado; aporte y remanente personal
- Balance "quién le debe a quién" y settlements
- Notificaciones push (VAPID, suscripciones, Edge Function `push-dispatch`)
- Alertas de proyección de sobregasto
- Gastos recurrentes

### Sprint 3 — Multimoneda y metas
- `exchange_rates` + Edge Function `fx-sync` (CMF, respaldo mindicador) + cron diario
- Transacciones en USD con `amount_clp` congelado
- Metas en CLP, USD y UF, con aportes y proyección de fecha de cumplimiento
- Vista escritorio: gráfico de gasto acumulado vs. límite

### Sprint 4 — Ingesta automática
- Edge Function `ingest-email` + tokens de ingesta por usuario
- Google Apps Script instalable + guía de configuración del filtro de Gmail
- Parsers por banco (requiere ejemplos de correos reales con datos tapados)
- Reglas de comercio → categoría sugerida; bandeja "Por confirmar"
- Importación de cartolas (Excel/CSV) por banco + conciliación por fingerprint
- Recordatorio mensual push para subir la cartola

### Sprint 5 — Tarjetas de crédito (cuando existan)
- Cuentas de crédito con fecha de facturación y fecha de pago
- Estados de cuenta, cuotas y vista de liquidez
- Pago de tarjeta como transferencia

### Backlog sin sprint
- Perfil de ritmo `learned` (curva aprendida tras 3 períodos de historial)
- Modo offline (outbox en IndexedDB)
- Passkeys / Face ID
- Sign in with Apple (requiere Apple Developer)
- Modo oscuro
- Estadísticas históricas y comparativas mes a mes
- Cumplimiento de la Ley 21.719 antes de cualquier apertura pública
- Empaquetar con Capacitor si se publica en tiendas

---

## Sprints completados

_(ninguno todavía)_
