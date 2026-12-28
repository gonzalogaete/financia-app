# Financia · App

App web de finanzas del hogar: presupuesto por sobres, movimientos, metas de ahorro, tarjetas de crédito con cuotas y aportes a un hogar compartido. Se usa la misma app en el celular y en el PC, y los datos se sincronizan al instante.

Este repo es el **frontend**. El backend (base de datos, reglas de acceso y cálculos) está en [financia-api](https://github.com/gonzalogaete/financia-api).

> Proyecto personal en uso real: mi familia lo usa en producción desde octubre de 2026.

## Qué resuelve

Una pareja necesita ver la misma información financiera, sincronizada entre PCs con Windows e iPhones, sin pagar una app ni depender de un Mac para publicar en iOS. Por eso es una app web responsiva y no una app nativa.

## Funcionalidades

| Módulo | Qué hace |
|---|---|
| **Inicio** | Resume todos los módulos: lo que queda del mes, curva del saldo, gasto por sobre (dona), últimos 6 meses, ritmo del presupuesto y pagos pendientes |
| **Presupuesto** | Sobres de gasto con monto mensual, agrupables y ordenables (drag & drop); sobres de pago único con botón "Pagar"; histórico para ver si te pasaste |
| **Movimientos** | Gastos, ingresos y transferencias, filtrados por mes; clasificación rápida de los gastos sin sobre |
| **Cuentas y tarjetas** | Débito, crédito y cuentas de seguimiento; compras en cuotas asignadas al mes de facturación; cupo y proyección de pagos |
| **Ahorros** | Metas en CLP o UF, ligadas a una cuenta (depositar o retirar) o con apartados; proyección de la fecha de llegada |
| **Hogar** | Espacios personales y compartidos; invitaciones; reparto proporcional al sueldo o con % fijo, sin que nadie vea el sueldo del otro |
| **Exportar** | Planilla Excel del mes con estilos |

Cada módulo tiene una ayuda (ⓘ) que explica cómo funciona.

## Stack

| Capa | Tecnología |
|---|---|
| UI | React 19, TypeScript 6 (strict), Tailwind CSS 4 |
| Routing y datos | TanStack Router, TanStack Query |
| Formularios | react-hook-form + zod |
| Backend | Supabase (Auth + funciones de Postgres vía `supabase-js`) |
| Build y tests | Vite 8, Vitest, Testing Library |
| CI/CD | GitHub Actions → Cloudflare Pages |

## Decisiones de diseño

- **El frontend no calcula reglas de negocio.** Lo disponible, el ritmo, la proyección, el reparto y las conversiones de moneda llegan ya calculados desde la API. La app los muestra.
- **Un solo contrato con el backend.** Toda lectura y escritura pasa por funciones del esquema `api` (`supabase.schema('api').rpc(...)`); nunca se consultan tablas directamente. Los tipos se generan desde la base (`npm run db:types`).
- **Una capa de datos por dominio.** Cada llamada vive en un hook de `src/features/<dominio>/api.ts`, nunca suelta en un componente.
- **El dinero nunca es `float`.** Los montos viajan como enteros en la unidad mínima (CLP 0 decimales, UF 4) y se formatean con `lib/money.ts`.
- **Sin secretos en el cliente.** Solo existen la URL y la publishable key de Supabase, que son públicas por diseño; la protección real es la seguridad a nivel de fila (RLS) en la base.

## Estructura

```
app/
├── src/
│   ├── routes/          # Una página por ruta (Home, Presupuesto, Movimientos, Ahorros…)
│   ├── features/        # Lógica por dominio: api.ts (hooks) + components/
│   │   ├── accounts/  budget/  cards/  contributions/  export/
│   │   ├── goals/  help/  home/  household/  space/  transactions/  auth/
│   ├── components/ui/   # Sistema de diseño propio (Button, Card, Amount, ProgressBar, Donut…)
│   ├── lib/             # Dinero, meses, ritmo, cuotas, cliente de Supabase y tipos generados
│   └── test/            # Supabase falso y helpers de render
design/maqueta-v1/       # Maqueta visual de referencia
docs/HOW_WE_WORK.md      # Forma de trabajo (tickets, ramas, QA)
```

## Ambientes y despliegue

| Rama | Ambiente | Base de datos |
|---|---|---|
| `develop` | Preview en Cloudflare Pages | Supabase dev |
| `main` | Producción | Supabase prod |

Cada push corre typecheck, lint, formato, tests y build; si todo pasa, se despliega al ambiente de la rama ([ci.yml](.github/workflows/ci.yml)). Todo se aloja en planes gratuitos (Supabase Free, Cloudflare Pages).

## Correr en local

Requiere Node 24 (ver `app/.nvmrc`) y un proyecto de Supabase con el esquema de [financia-api](https://github.com/gonzalogaete/financia-api).

```bash
cp .env.example .env     # completar VITE_SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY
cd app
npm ci
npm run dev
```

| Comando | Para qué |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm test` | Tests (Vitest) |
| `npm run typecheck` / `npm run lint` / `npm run format:check` | Verificaciones de CI |
| `npm run build` | Build de producción |
| `npm run db:types` | Regenera los tipos de TypeScript desde Supabase |

## Forma de trabajo

Tickets verticales (tabla → backend → interfaz), una rama por ticket desde `develop` y un PR que pasa por QA manual antes del merge. Las decisiones de producto y arquitectura (`DECISIONS.md`) y las lecciones aprendidas (`LESSONS.md`) están en el repo [financia-api](https://github.com/gonzalogaete/financia-api/tree/develop/docs).

## Autor

Gonzalo Gaete, ingeniero civil en informática.
