# AGENT.md — Manual operativo

Instrucciones concretas para el agente que trabaja en Financia. Se lee antes de tocar código. No es opcional.

---

## 1. Orden de lectura al iniciar sesión

1. `HOW_WE_WORK.md`, solo si es la primera vez en el proyecto
2. `CLAUDE.md`: arquitectura, stack y modelo de datos
3. `DECISIONS.md`: lo decidido no se revisita sin una entrada nueva
4. `TODO.md`: dónde estamos
5. `tickets/inProgress/`: si hay algo a medias, se retoma antes de empezar otra cosa
6. `LESSONS.md`: obligatorio si la tarea toca un área con errores previos
7. `CONTEXT.md`: si la tarea es de negocio, bancos o integraciones

---

## 2. Idioma

- Documentación, tickets, commits y textos de la UI: **español (es-CL)**.
- Identificadores de código (variables, tablas, funciones): **inglés**.
- Formato de montos en UI: `$1.234.567` (CLP), `US$1.234,56`, `1.234,5678 UF` → siempre con `Intl.NumberFormat('es-CL')` a través de `lib/money`.

---

## 3. Convenciones de código

### Frontend (`app/`)
- TypeScript `strict`. Nada de `any` sin un comentario que lo justifique.
- Carpetas por dominio en `src/features/<dominio>/`, cada una con sus `components/`, `hooks/`, `api.ts` (queries y mutations) y `types.ts`.
- Componentes: `PascalCase.tsx`. Resto de archivos: `kebab-case.ts`.
- Datos remotos solo vía TanStack Query. Las query keys se centralizan por feature (`budgetKeys.period(id)`).
- Los tipos de la DB se generan con `supabase gen types typescript` y no se escriben a mano.
- Formularios: react-hook-form + zod. El schema de zod es la fuente de verdad de la validación en el cliente.
- Estilos: Tailwind con los tokens de `tailwind.config` (Finan-006). Los colores no se escriben "hardcodeados" en componentes.
- Accesibilidad: `<button>` y `<a>` reales, `aria-label` en botones de solo ícono, objetivos táctiles de 44 px o más.

### Dinero (`lib/money`)
- Montos como `bigint` en la DB y como `number` entero (unidad mínima) en TS. Si en el futuro se superara `Number.MAX_SAFE_INTEGER`, se migra a `bigint`.
- Prohibido operar montos con decimales flotantes. Las conversiones de moneda redondean una sola vez, al final.
- Reparto proporcional: **método de restos mayores**, para que la suma de las partes sea exactamente el total.

### Fechas
- Zona horaria de negocio: `America/Santiago`. Las fechas contables son `date`; los instantes, `timestamptz`.
- Días hábiles: fines de semana + tabla `holidays`.
- `cycle_start_day` limitado a 1–28. "Último día hábil" es una regla, no un número.

### Base de datos (`supabase/`)
- Cada cambio va en una migración nueva: `npx supabase migration new <nombre_snake_case>`. **Nunca** se edita una migración ya aplicada en dev o prod.
- Tablas en `snake_case` plural; columnas en `snake_case`; enums como `text` + `check` (más fácil de migrar que los tipos enum).
- Funciones `security definer` siempre con `set search_path = ''` y nombres calificados.
- Lógica compleja (proyecciones, balances) en funciones SQL/RPC o vistas, testeadas con pgTAP.

### Edge Functions
- Una carpeta por función en `supabase/functions/<nombre>/`.
- Validan su input con zod, responden JSON y registran logs sin datos personales (sin montos ni comercios en claro).
- Las funciones internas (cron) se autentican con un secreto propio, no con el JWT de usuario.

---

## 4. Checklist: agregar una entidad nueva

1. Migración: tabla + `household_id` + timestamps + `deleted_at` si corresponde.
2. `alter table … enable row level security;` + políticas `select / insert / update / delete`.
3. Trigger de `updated_at`.
4. Test pgTAP de aislamiento (hogar A vs B; privado vs compartido).
5. Regenerar tipos TS.
6. `features/<dominio>/api.ts` con queries y mutations, y suscripción Realtime si aplica.
7. UI + test de componente.
8. Actualizar el modelo en CLAUDE.md si cambió.

---

## 5. Sistema de tickets (obligatorio)

- Commits en Windows: siempre `git commit -F <archivo>` (ver L-003).
- Prefijo: `Finan-NNN`, correlativo. Para saber el próximo, se revisa el número más alto entre todas las carpetas de `tickets/`.
- Archivo: `tickets/<estado>/Finan-NNN-slug-corto.md`, a partir de `_TEMPLATE.md`.
- Flujo: `backlog/ → inProgress/ → done/` (o `discarded/` con razón). Nunca se borra un ticket.
- **Un commit por ticket**: `tipo(Finan-NNN): descripción en imperativo`. Tipos: `feat`, `fix`, `chore`, `test`, `docs`, `refactor`.
- Antes de pasar a `done/`: se cumplen todos los criterios de aceptación, se completa la sección **Resultado** y se actualiza TODO.md.
- **Tickets verticales (D-026):** cada ticket recorre **tabla → consumo desde el backend → interfaz de usuario**, en ese orden, y se prueba en el navegador.
- **Validación de Gonzalo (desde 2026-10-08):** cuando las tres capas están listas y las pruebas del agente pasan, el ticket queda en `inProgress/` con estado **"en validación (Gonzalo)"** y con los pasos de "Cómo probarlo". **No se commitea ni se empieza otro ticket hasta que Gonzalo lo apruebe.** Si encuentra problemas, se corrigen en el mismo ticket. Con su visto bueno: commit, Resultado, `done/` y TODO.md.

---

## 6. Entornos y ramas

- `develop` → entorno **dev** (Supabase `financia-dev` + preview de Cloudflare Pages). El agente despliega aquí libremente.
- `main` → **producción** (Supabase `financia-prod` + dominio de producción). **Siempre** con confirmación explícita de Gonzalo.
- Migraciones en producción: manuales y confirmadas, nunca automáticas.

---

## 7. Cómo correr el proyecto

Requiere Node 24 (`app/.nvmrc`).

```powershell
cd app
npm install
npm run dev           # http://localhost:5173
npm run test          # Vitest, una pasada (test:watch para modo observador)
npm run typecheck     # tsc --noEmit
npm run lint          # ESLint 10 (flat config)
npm run format        # Prettier (format:check para CI)
npm run build         # typecheck + vite build → app/dist
```

Antes de cada commit deben pasar: `typecheck`, `lint`, `format:check`, `test` y `build`.

Estilo de código: Prettier sin punto y coma, comillas simples, 100 columnas. Alias `@/` → `app/src/`.

Supabase: se trabaja contra el proyecto **dev** remoto (`npx supabase link --project-ref <ref>`). Docker Desktop es opcional para `npx supabase start` (stack local).

---

## 8. Entorno del desarrollador

- Windows 11 + PowerShell. VS Code.
- Sin Mac: iOS se prueba instalando la PWA en el iPhone desde la URL de dev (HTTPS).
- Tras instalar herramientas con `winget`, **VS Code debe reiniciarse por completo** para que vea el nuevo PATH (ver LESSONS L-001).

---

## 9. Skills

Todavía no hay skills en `.claude/skills/`. Cuando un patrón se repita (por ejemplo, un parser de banco o una Edge Function de cron), se documenta como skill.
