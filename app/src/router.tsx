import type { QueryClient } from '@tanstack/react-query'
import {
  createRootRouteWithContext,
  createRoute,
  createRouter,
  lazyRouteComponent,
  Outlet,
  redirect,
  type RouterHistory,
} from '@tanstack/react-router'
import { AppShell } from './components/layout/AppShell'
import { PageLoading } from './components/layout/PageStatus'
import { RootLayout, RouteError } from './components/layout/RootLayout'
import { sessionQueryOptions } from './features/auth/api'
import { consumeRedirect, safeRedirect } from './features/auth/redirect'
import { meQueryOptions } from './features/household/api'
import { mySpacesQueryOptions } from './features/space/api'
import { currentMonth } from './lib/month'
import { AccountsPage } from './routes/AccountsPage'
import { AddPage, type AddSearch } from './routes/AddPage'
import { BudgetPage } from './routes/BudgetPage'
import { CardPage } from './routes/CardPage'
import { ClassifyPage } from './routes/ClassifyPage'
import { ContributionsPage } from './routes/ContributionsPage'
import { EnvelopePage } from './routes/EnvelopePage'
import { GoalPage } from './routes/GoalPage'
import { HomePage } from './routes/HomePage'
import { JoinPage } from './routes/JoinPage'
import { LoginPage } from './routes/LoginPage'
import { MovementsPage, type MovementsSearch } from './routes/MovementsPage'
import { NewHouseholdPage } from './routes/NewHouseholdPage'
import { NewPasswordPage } from './routes/NewPasswordPage'
import { OnboardingPage } from './routes/OnboardingPage'
import { SavingsPage } from './routes/SavingsPage'
import { SettingsPage } from './routes/SettingsPage'

export interface RouterContext {
  queryClient: QueryClient
}

const rootRoute = createRootRouteWithContext<RouterContext>()({ component: RootLayout })

interface LoginSearch {
  redirect?: string
  error?: string
}

// /login: si ya hay sesión, se va al destino pedido (o a Inicio).
const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/login',
  validateSearch: (search: Record<string, unknown>): LoginSearch => ({
    redirect: safeRedirect(search.redirect),
    error: typeof search.error === 'string' ? search.error : undefined,
  }),
  beforeLoad: async ({ context, search }) => {
    const session = await context.queryClient.ensureQueryData(sessionQueryOptions)
    if (session) throw redirect({ href: search.redirect ?? '/' })
  },
  component: LoginPage,
})

// Todo lo que cuelga de aquí exige sesión. Al volver de Google se retoma el destino guardado.
const authedRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'authed',
  beforeLoad: async ({ context, location }) => {
    const session = await context.queryClient.ensureQueryData(sessionQueryOptions)
    const search = location.search as Record<string, unknown>
    if (!session) {
      // Google o Supabase devolvieron un error (por ejemplo, el usuario canceló).
      const oauthError = search.error_description ?? search.error
      throw redirect({
        to: '/login',
        search:
          typeof oauthError === 'string'
            ? { error: 'No se pudo iniciar sesión. Inténtalo de nuevo.' }
            : { redirect: safeRedirect(location.href) },
      })
    }
    const pending = consumeRedirect()
    if (pending && pending !== location.href) throw redirect({ href: pending })
    // Limpia el `?code=` que deja el retorno de Google (PKCE) en la URL.
    if ('code' in search) throw redirect({ href: location.pathname })
  },
  component: Outlet,
})

// La app. Tener hogar es opcional (D-030): se entra directo al espacio Personal. La primera vez
// pasa por /primeros-pasos (sueldo, cuentas y sobres; D-035).
const appRoute = createRoute({
  getParentRoute: () => authedRoute,
  id: 'app',
  beforeLoad: async ({ context }) => {
    const [me] = await Promise.all([
      context.queryClient.ensureQueryData(meQueryOptions),
      context.queryClient.ensureQueryData(mySpacesQueryOptions),
    ])
    if (!me.onboarding_completed_at) throw redirect({ to: '/primeros-pasos' })
  },
  component: AppShell,
})

const homeRoute = createRoute({ getParentRoute: () => appRoute, path: '/', component: HomePage })
const accountsRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/cuentas',
  component: AccountsPage,
})
const budgetRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/presupuesto',
  component: BudgetPage,
})
const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/
const UUID_RE = /^[0-9a-f-]{36}$/i
const uuidParam = (value: unknown) =>
  typeof value === 'string' && UUID_RE.test(value) ? value : undefined

// /movimientos?mes=&cuenta=&sobre=: los filtros viven en la URL, así el "+" sabe desde dónde se
// entró y el registro llega con ese sobre o cuenta.
const movementsRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/movimientos',
  validateSearch: (search: Record<string, unknown>): MovementsSearch => ({
    mes: typeof search.mes === 'string' && MONTH_RE.test(search.mes) ? search.mes : undefined,
    cuenta: uuidParam(search.cuenta),
    sobre: uuidParam(search.sobre),
  }),
  component: function MovementsRoute() {
    return <MovementsPage search={movementsRoute.useSearch()} />
  },
})

// /agregar: registro rápido. ?tipo=income&monto=…&de=… lo rellena (aviso del sueldo).
const addRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/agregar',
  validateSearch: (search: Record<string, unknown>): AddSearch => ({
    tipo:
      search.tipo === 'income' || search.tipo === 'expense' || search.tipo === 'transfer'
        ? search.tipo
        : undefined,
    monto:
      typeof search.monto === 'number' && Number.isSafeInteger(search.monto) && search.monto > 0
        ? search.monto
        : undefined,
    de: typeof search.de === 'string' ? search.de.slice(0, 60) : undefined,
    sobre: uuidParam(search.sobre),
    cuenta: uuidParam(search.cuenta),
  }),
  component: function AddRoute() {
    return <AddPage search={addRoute.useSearch()} />
  },
})

const classifyRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/clasificar',
  component: ClassifyPage,
})

// /presupuesto/:sobre?mes=AAAA-MM: detalle e histórico de un sobre.
const envelopeRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/presupuesto/$envelopeId',
  validateSearch: (search: Record<string, unknown>): { mes: string } => ({
    mes: typeof search.mes === 'string' && MONTH_RE.test(search.mes) ? search.mes : currentMonth(),
  }),
  component: function EnvelopeRoute() {
    const { envelopeId } = envelopeRoute.useParams()
    const { mes } = envelopeRoute.useSearch()
    return <EnvelopePage key={envelopeId} envelopeId={envelopeId} month={mes} />
  },
})

// /tarjetas/:cuenta: el "sobre de tarjeta" (Finan-043): cupo, cuotas, movimientos y Pagar.
const cardRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/tarjetas/$accountId',
  component: function CardRoute() {
    const { accountId } = cardRoute.useParams()
    return <CardPage key={accountId} accountId={accountId} />
  },
})

const savingsRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/ahorros',
  component: SavingsPage,
})

const goalRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/ahorros/$goalId',
  component: function GoalRoute() {
    const { goalId } = goalRoute.useParams()
    return <GoalPage key={goalId} goalId={goalId} />
  },
})

const contributionsRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/aportes',
  component: ContributionsPage,
})

const settingsRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/ajustes',
  component: SettingsPage,
})

// /hogar/nuevo: crear el Hogar desde Ajustes. Si ya pertenece a uno, vuelve a Ajustes.
const newHouseholdRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/hogar/nuevo',
  beforeLoad: async ({ context }) => {
    const spaces = await context.queryClient.ensureQueryData(mySpacesQueryOptions)
    if (spaces.some((space) => space.kind === 'shared')) throw redirect({ to: '/ajustes' })
  },
  component: NewHouseholdPage,
})

// /unirse/:token: invitación al Hogar (issue #9). Exige sesión (sin ella, se guarda el destino y
// se vuelve aquí después de Google), pero va fuera del armazón de la app.
const joinRoute = createRoute({
  getParentRoute: () => authedRoute,
  path: '/unirse/$token',
  component: JoinPage,
})

// /primeros-pasos: primer ingreso, fuera del armazón. Si ya lo completó, va a Inicio.
const onboardingRoute = createRoute({
  getParentRoute: () => authedRoute,
  path: '/primeros-pasos',
  beforeLoad: async ({ context }) => {
    const me = await context.queryClient.ensureQueryData(meQueryOptions)
    if (me.onboarding_completed_at) throw redirect({ to: '/' })
  },
  component: OnboardingPage,
})

// /clave-nueva: destino del correo de recuperación de clave (la sesión la abre el enlace).
const newPasswordRoute = createRoute({
  getParentRoute: () => authedRoute,
  path: '/clave-nueva',
  component: NewPasswordPage,
})

// /bienvenida ya no existe (D-030): los enlaces guardados van a Inicio.
const legacyWelcomeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/bienvenida',
  beforeLoad: () => {
    throw redirect({ to: '/' })
  },
})

// Catálogo de componentes: solo en desarrollo. En producción la rama se elimina y el import
// dinámico no llega al bundle.
const devUiRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/dev/ui',
  component: import.meta.env.DEV
    ? lazyRouteComponent(() => import('./routes/DevUiPage'), 'DevUiPage')
    : () => null,
})

const routeTree = rootRoute.addChildren([
  loginRoute,
  authedRoute.addChildren([
    appRoute.addChildren([
      homeRoute,
      movementsRoute,
      addRoute,
      classifyRoute,
      budgetRoute,
      envelopeRoute,
      cardRoute,
      savingsRoute,
      contributionsRoute,
      goalRoute,
      accountsRoute,
      settingsRoute,
      newHouseholdRoute,
    ]),
    joinRoute,
    onboardingRoute,
    newPasswordRoute,
  ]),
  legacyWelcomeRoute,
  devUiRoute,
])

export function createAppRouter(options: { queryClient: QueryClient; history?: RouterHistory }) {
  return createRouter({
    routeTree,
    history: options.history,
    context: { queryClient: options.queryClient },
    defaultPreload: 'intent',
    // Los datos los cachea TanStack Query; el router no guarda copias propias.
    defaultPreloadStaleTime: 0,
    defaultPendingComponent: () => <PageLoading />,
    defaultErrorComponent: RouteError,
  })
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof createAppRouter>
  }
}
