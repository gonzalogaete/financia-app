import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createMemoryHistory, RouterProvider } from '@tanstack/react-router'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createAppRouter } from '@/router'
import { currentMonth } from '@/lib/month'
import {
  fake,
  fakeRpc,
  fakeSession,
  household,
  personalSpace,
  resetFake,
  supabase,
} from '@/test/fake-supabase'

vi.mock('@/lib/supabase', () => import('@/test/fake-supabase'))

function renderApp(path: string) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const router = createAppRouter({
    queryClient,
    history: createMemoryHistory({ initialEntries: [path] }),
  })
  const { unmount } = render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return { router, queryClient, unmount }
}

/** Selectores Personal | Hogar (uno en la barra lateral y otro arriba del contenido). */
const switchers = () => screen.queryAllByRole('group', { name: 'Espacio' })

beforeEach(() => {
  resetFake()
  sessionStorage.clear()
  localStorage.clear()
})

describe('rutas protegidas', () => {
  it('sin sesión manda a /login recordando el destino', async () => {
    const { router } = renderApp('/movimientos')

    expect(await screen.findByRole('button', { name: 'Continuar con Google' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Financia' })).toBeInTheDocument()
    expect(screen.getByLabelText('Correo')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/login')
    expect(router.state.location.search).toEqual({ redirect: '/movimientos' })
  })

  it('"Continuar con Google" inicia OAuth con PKCE y guarda el destino', async () => {
    const user = userEvent.setup()
    renderApp('/login?redirect=%2Fahorros')

    await user.click(await screen.findByRole('button', { name: 'Continuar con Google' }))

    expect(supabase.auth.signInWithOAuth).toHaveBeenCalledWith({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })
    expect(sessionStorage.getItem('financia.postLoginRedirect')).toBe('/ahorros')
  })

  it('ignora destinos externos en ?redirect=', async () => {
    const { router } = renderApp('/login?redirect=%2F%2Fevil.example')

    await screen.findByRole('button', { name: 'Continuar con Google' })
    expect(router.state.location.search).toEqual({})
  })

  it('al volver de Google retoma el destino guardado', async () => {
    resetFake({ session: fakeSession() })
    sessionStorage.setItem('financia.postLoginRedirect', '/ahorros')
    const { router } = renderApp('/?code=abc')

    expect(await screen.findByRole('heading', { name: 'Ahorros' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/ahorros')
  })

  it('sin destino guardado, limpia el ?code= de la URL', async () => {
    resetFake({ session: fakeSession() })
    const { router } = renderApp('/?code=abc')

    expect(await screen.findByRole('heading', { name: 'Hola, Gonzalo' })).toBeInTheDocument()
    expect(router.state.location.search).toEqual({})
  })

  it('si Google devuelve un error, lo muestra en /login', async () => {
    renderApp('/?error=access_denied&error_description=cancelado')

    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo iniciar sesión')
  })

  it('con sesión, /login lleva al destino pedido', async () => {
    resetFake({ session: fakeSession() })
    renderApp('/login?redirect=%2Fpresupuesto')

    expect(await screen.findByRole('heading', { name: 'Presupuesto' })).toBeInTheDocument()
  })
})

describe('espacios Personal | Hogar', () => {
  it('sin hogar entra directo a Personal y no hay selector', async () => {
    resetFake({ session: fakeSession() })
    const { router } = renderApp('/')

    expect(await screen.findByRole('heading', { name: 'Hola, Gonzalo' })).toBeInTheDocument()
    expect(screen.getByText(/^Personal ·/)).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/')
    expect(switchers()).toHaveLength(0)
  })

  it('con hogar muestra el selector, con Personal por defecto', async () => {
    resetFake({ session: fakeSession(), spaces: [personalSpace(), household()] })
    renderApp('/')

    await screen.findByRole('heading', { name: 'Hola, Gonzalo' })
    expect(switchers()).toHaveLength(2)
    for (const group of switchers()) {
      expect(within(group).getByRole('button', { name: 'Personal' })).toHaveAttribute(
        'aria-pressed',
        'true',
      )
      expect(within(group).getByRole('button', { name: 'Hogar' })).toHaveAttribute(
        'aria-pressed',
        'false',
      )
    }
    expect(screen.getByText(/^Personal ·/)).toBeInTheDocument()
  })

  it('cambiar de espacio cambia el contenido y se recuerda al recargar', async () => {
    resetFake({ session: fakeSession(), spaces: [personalSpace(), household()] })
    const user = userEvent.setup()
    const first = renderApp('/')
    await screen.findByRole('heading', { name: 'Hola, Gonzalo' })

    await user.click(within(switchers()[1]!).getByRole('button', { name: 'Hogar' }))

    expect(await screen.findByText(/^Nuestro hogar ·/)).toBeInTheDocument()
    expect(localStorage.getItem('financia.activeSpace.u1')).toBe('h1')

    first.unmount()
    renderApp('/')
    expect(await screen.findByText(/^Nuestro hogar ·/)).toBeInTheDocument()
    expect(within(switchers()[0]!).getByRole('button', { name: 'Hogar' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('si el espacio recordado ya no existe, vuelve a Personal', async () => {
    resetFake({ session: fakeSession() })
    localStorage.setItem('financia.activeSpace.u1', 'h-borrado')
    renderApp('/')

    expect(await screen.findByText(/^Personal ·/)).toBeVisible()
  })

  it('la tarjeta de la barra lateral muestra el espacio activo', async () => {
    resetFake({ session: fakeSession(), spaces: [personalSpace(), household()] })
    const user = userEvent.setup()
    renderApp('/movimientos')
    const aside = await screen.findByRole('complementary')

    await waitFor(() => expect(within(aside).getByText('Gonzalo')).toBeInTheDocument())
    expect(within(aside).getByText('Personal', { selector: 'span' })).toBeInTheDocument()

    await user.click(within(aside).getByRole('button', { name: 'Hogar' }))
    expect(within(aside).getByText('Nuestro hogar')).toBeInTheDocument()
    expect(within(aside).getByText('2 miembros')).toBeInTheDocument()
  })
})

describe('crear hogar desde Ajustes', () => {
  beforeEach(() => resetFake({ session: fakeSession() }))

  it('Ajustes ofrece "Crear un hogar"; al crearlo aparece el selector y cambia al Hogar', async () => {
    const user = userEvent.setup()
    const { router } = renderApp('/ajustes')

    await user.click(await screen.findByRole('link', { name: 'Crear un hogar' }))
    const input = await screen.findByLabelText('Nombre del hogar')
    expect(router.state.location.pathname).toBe('/hogar/nuevo')
    expect(input).toHaveValue('Nuestro hogar')

    await user.clear(input)
    await user.type(input, '  Casa Gaete ')
    await user.click(screen.getByRole('button', { name: 'Crear hogar' }))

    expect(await screen.findByText(/^Casa Gaete ·/)).toBeInTheDocument()
    expect(fakeRpc).toHaveBeenCalledWith('create_household', { p_name: 'Casa Gaete' })
    expect(router.state.location.pathname).toBe('/')
    expect(switchers()).toHaveLength(2)
    expect(within(switchers()[0]!).getByRole('button', { name: 'Hogar' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('valida el nombre con zod antes de llamar a la API', async () => {
    const user = userEvent.setup()
    renderApp('/hogar/nuevo')
    const input = await screen.findByLabelText('Nombre del hogar')

    await user.clear(input)
    await user.type(input, '   ')
    await user.click(screen.getByRole('button', { name: 'Crear hogar' }))
    expect(await screen.findByText('Escribe un nombre para tu hogar.')).toBeInTheDocument()
    expect(input).toHaveAttribute('aria-invalid', 'true')

    await user.clear(input)
    await user.type(input, 'x'.repeat(81))
    await user.click(screen.getByRole('button', { name: 'Crear hogar' }))
    expect(
      await screen.findByText('El nombre puede tener hasta 80 caracteres.'),
    ).toBeInTheDocument()

    expect(fakeRpc).not.toHaveBeenCalledWith('create_household', expect.anything())
  })

  it('muestra el error de la API', async () => {
    fake.createError = { message: 'Ya perteneces a un hogar', code: 'P0001' }
    const user = userEvent.setup()
    renderApp('/hogar/nuevo')

    await user.click(await screen.findByRole('button', { name: 'Crear hogar' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Ya perteneces a un hogar')
    expect(screen.getByRole('heading', { name: 'Crea tu hogar' })).toBeInTheDocument()
  })

  it('con hogar, Ajustes muestra el hogar y /hogar/nuevo vuelve a Ajustes', async () => {
    resetFake({ session: fakeSession(), spaces: [personalSpace(), household()] })
    const { router } = renderApp('/hogar/nuevo')

    expect(await screen.findByRole('heading', { name: 'Ajustes' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/ajustes')
    expect(screen.queryByRole('link', { name: 'Crear un hogar' })).not.toBeInTheDocument()
    const section = screen.getByRole('region', { name: 'Hogar' })
    expect(within(section).getByText('Nuestro hogar')).toBeInTheDocument()
  })
})

describe('navegación', () => {
  beforeEach(() => resetFake({ session: fakeSession() }))

  it('tiene barra lateral (escritorio) y barra inferior con el botón + (celular)', async () => {
    renderApp('/')
    await screen.findByRole('heading', { name: 'Hola, Gonzalo' })

    const [sidebar, bottom] = screen.getAllByRole('navigation', { name: 'Navegación principal' })
    const names = (nav: HTMLElement | undefined) =>
      within(nav!)
        .getAllByRole('link')
        .map((link) => link.getAttribute('aria-label') ?? link.textContent)

    expect(names(sidebar)).toEqual([
      'Inicio',
      'Movimientos',
      'Presupuesto',
      'Ahorros',
      'Cuentas',
      'Ajustes',
    ])
    expect(names(bottom)).toEqual([
      'Inicio',
      'Movimientos',
      'Registrar movimiento',
      'Presupuesto',
      'Ahorros',
    ])
    expect(within(bottom!).getByRole('link', { name: 'Inicio' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  it('Ahorros y el "+" de la barra inferior abren sus pantallas', async () => {
    const user = userEvent.setup()
    renderApp('/')
    await screen.findByRole('heading', { name: 'Hola, Gonzalo' })
    const bottom = screen.getAllByRole('navigation', { name: 'Navegación principal' })[1]!

    await user.click(within(bottom).getByRole('link', { name: 'Ahorros' }))
    expect(await screen.findByRole('heading', { name: 'Ahorros' })).toBeInTheDocument()
    expect(screen.getByText('Aún no tienes metas')).toBeInTheDocument()

    await user.click(within(bottom).getByRole('link', { name: 'Registrar movimiento' }))
    expect(await screen.findByRole('heading', { name: 'Registrar movimiento' })).toBeInTheDocument()
  })

  it('Ajustes muestra al usuario y "Cerrar sesión" vuelve a /login limpiando la caché', async () => {
    const user = userEvent.setup()
    const { router, queryClient } = renderApp('/ajustes')

    expect(await screen.findByText('gonzalo@example.com')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }))

    expect(await screen.findByRole('button', { name: 'Continuar con Google' })).toBeInTheDocument()
    expect(supabase.auth.signOut).toHaveBeenCalled()
    expect(router.state.location.pathname).toBe('/login')
    await waitFor(() => expect(queryClient.getQueryData(['me'])).toBeUndefined())
  })
})

describe('capa 2: primer ingreso y cuentas', () => {
  it('sin primer ingreso, la app lleva a /primeros-pasos', async () => {
    resetFake({ session: fakeSession(), me: { ...fake.me, onboarding_completed_at: null } })
    const { router } = renderApp('/presupuesto')

    expect(await screen.findByLabelText('Sueldo líquido mensual')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/primeros-pasos')
  })

  it('en una tarjeta de crédito, la deuda se guarda en negativo', async () => {
    resetFake({ session: fakeSession() })
    const user = userEvent.setup()
    renderApp('/cuentas')

    await user.click(await screen.findByRole('button', { name: 'Nueva cuenta' }))
    await user.type(screen.getByLabelText('Nombre'), 'Visa')
    await user.click(screen.getByRole('button', { name: 'Crédito' }))
    await user.type(screen.getByLabelText('Deuda de hoy'), '300000')
    await user.click(screen.getByRole('button', { name: 'Guardar' }))

    await waitFor(() =>
      expect(fakeRpc).toHaveBeenCalledWith(
        'create_account',
        expect.objectContaining({ p_type: 'credit', p_opening_balance: -300000 }),
      ),
    )
  })
})

describe('capa 3: movimientos', () => {
  it('"Llegó" registra el sueldo con el monto ya puesto', async () => {
    resetFake({
      session: fakeSession(),
      home: { salary: 1500000, pay_date: '2026-10-01', awaiting_income: true },
    })
    const user = userEvent.setup()
    renderApp('/')

    await user.click(await screen.findByRole('link', { name: 'Llegó: registrarlo' }))
    expect(await screen.findByRole('heading', { name: 'Registrar ingreso' })).toBeInTheDocument()
    expect(screen.getByLabelText('Monto')).toHaveValue('1.500.000')
    expect(screen.getByRole('button', { name: 'Ingreso' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('los gastos sin sobre avisan en el Home y llevan a clasificar', async () => {
    resetFake({ session: fakeSession(), home: { uncategorized_count: 2 } })
    const user = userEvent.setup()
    const { router } = renderApp('/')

    await user.click(await screen.findByRole('link', { name: /Tienes 2 gastos sin sobre/ }))
    expect(await screen.findByRole('heading', { name: 'Clasificar gastos' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/clasificar')
  })
})

describe('capa 3: registro rápido con contexto y sin cuenta', () => {
  const SOBRE = '11111111-1111-4111-8111-111111111111'
  const line = {
    envelope_id: SOBRE,
    group_id: 'g1',
    name: 'Supermercado',
    is_mandatory: false,
    sort_order: 0,
    plan_amount: null,
    plan_currency: null,
    plan_from: null,
    planned: null,
    budgeted: 0,
    is_override: false,
    spent: 0,
    available: 0,
  }

  it('filtrando Movimientos por un sobre, el botón de escritorio registra en ese sobre', async () => {
    resetFake({ session: fakeSession(), budget: [line] })
    const user = userEvent.setup()
    renderApp(`/movimientos?sobre=${SOBRE}`)

    const sidebar = await screen.findByRole('complementary')
    await user.click(within(sidebar).getByRole('link', { name: 'Registrar movimiento' }))
    expect(await screen.findByRole('button', { name: 'Supermercado' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('sin cuentas, el gasto se registra "sin cuenta" en el espacio', async () => {
    resetFake({ session: fakeSession() })
    const user = userEvent.setup()
    renderApp('/agregar')

    expect(await screen.findByLabelText('Cuenta')).toHaveDisplayValue('Sin cuenta')
    await user.type(screen.getByLabelText('Monto'), '4500')
    await user.click(screen.getByRole('button', { name: 'Guardar' }))

    await waitFor(() =>
      expect(fakeRpc).toHaveBeenCalledWith(
        'create_transaction',
        expect.objectContaining({ p_space_id: 'p1', p_account_id: undefined, p_amount: 4500 }),
      ),
    )
  })
})

describe('capa 4: ahorros', () => {
  it('una meta puede crear su cuenta de ahorro sin salir y quedar ligada a ella', async () => {
    resetFake({ session: fakeSession() })
    const user = userEvent.setup()
    renderApp('/ahorros')

    await user.click(await screen.findByRole('button', { name: 'Nueva meta' }))
    await user.type(screen.getByLabelText('Nombre'), 'Fondo')
    await user.selectOptions(
      screen.getByLabelText('Cuenta donde está el ahorro (opcional)'),
      '+ Crear una cuenta de ahorro',
    )
    await user.type(screen.getByLabelText('Nombre de la cuenta'), 'Fintual')
    await user.click(screen.getByRole('button', { name: 'Guardar' }))

    await waitFor(() =>
      expect(fakeRpc).toHaveBeenCalledWith(
        'create_goal',
        expect.objectContaining({ p_name: 'Fondo', p_account_id: 'acc-new' }),
      ),
    )
    expect(fakeRpc).toHaveBeenCalledWith(
      'create_account',
      expect.objectContaining({ p_name: 'Fintual', p_type: 'tracking' }),
    )
  })
})

describe('recordatorio del sueldo', () => {
  it('se cierra y se lleva su botón; no vuelve ese mes', async () => {
    resetFake({
      session: fakeSession(),
      home: { salary: 1500000, pay_date: '2026-10-05', awaiting_income: true },
    })
    const user = userEvent.setup()
    const first = renderApp('/')

    await user.click(await screen.findByRole('button', { name: 'Cerrar recordatorio' }))
    expect(screen.queryByRole('link', { name: 'Llegó: registrarlo' })).not.toBeInTheDocument()

    first.unmount()
    renderApp('/')
    await screen.findByRole('heading', { name: 'Hola, Gonzalo' })
    expect(screen.queryByText('Recordatorio: ¿llegó tu sueldo?')).not.toBeInTheDocument()
  })
})

describe('capa 5: aportes al hogar', () => {
  const row = (overrides: Record<string, unknown>) => ({
    user_id: 'u1',
    display_name: 'Gonzalo Gaete',
    share_bp: 6000,
    is_custom: false,
    required: 600000,
    contributed: 250000,
    is_me: true,
    total_required: 1000000,
    shares_ok: true,
    ...overrides,
  })

  it('"Aportar" propone lo que falta y, sin cuentas, aporta "sin cuenta"', async () => {
    resetFake({
      session: fakeSession(),
      spaces: [personalSpace(), household()],
      householdMonth: [
        row({}),
        row({
          user_id: 'u2',
          display_name: 'Ayleen',
          share_bp: 4000,
          required: 400000,
          contributed: 0,
          is_me: false,
        }),
      ],
    })
    const user = userEvent.setup()
    renderApp('/aportes')

    expect(await screen.findByText(/60%/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Aportar' }))
    expect(screen.getByLabelText('Monto en pesos')).toHaveValue('350.000')
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Aportar' }))

    await waitFor(() =>
      expect(fakeRpc).toHaveBeenCalledWith(
        'record_contribution',
        expect.objectContaining({
          p_amount: 350000,
          p_from_account_id: undefined,
          p_to_account_id: undefined,
        }),
      ),
    )
  })

  it('el menú lateral muestra Aportes solo a quien tiene Hogar', async () => {
    resetFake({ session: fakeSession() })
    const first = renderApp('/')
    const sidebar = await screen.findByRole('complementary')
    expect(
      within(sidebar).queryByRole('link', { name: 'Aportes al hogar' }),
    ).not.toBeInTheDocument()
    first.unmount()

    resetFake({ session: fakeSession(), spaces: [personalSpace(), household()] })
    renderApp('/')
    const withHousehold = await screen.findByRole('complementary')
    expect(
      within(withHousehold).getByRole('link', { name: 'Aportes al hogar' }),
    ).toBeInTheDocument()
  })
})

describe('sobres de pago único', () => {
  const SOBRE = '22222222-2222-4222-8222-222222222222'
  const netflix = {
    envelope_id: SOBRE,
    group_id: 'g1',
    name: 'Netflix',
    is_mandatory: false,
    sort_order: 0,
    plan_amount: 9990,
    plan_currency: 'CLP',
    plan_from: '2026-10',
    planned: 9990,
    budgeted: 9990,
    is_override: false,
    spent: 0,
    available: 9990,
    pays_once: true,
    last_account_id: null,
  }

  it('"Pagar" registra hoy el gasto del sobre por lo que falta', async () => {
    resetFake({ session: fakeSession(), budget: [netflix] })
    const user = userEvent.setup()
    renderApp(`/presupuesto/${SOBRE}`)

    await user.click(await screen.findByRole('button', { name: /^Pagar/ }))
    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByLabelText('Monto')).toHaveValue('9.990')
    await user.click(within(dialog).getByRole('button', { name: 'Pagar' }))

    await waitFor(() =>
      expect(fakeRpc).toHaveBeenCalledWith(
        'create_transaction',
        expect.objectContaining({
          p_kind: 'expense',
          p_amount: 9990,
          p_envelope_id: SOBRE,
          p_payee: 'Netflix',
        }),
      ),
    )
  })

  it('pagado, el sobre ya no ofrece "Pagar"; el Home avisa los pendientes', async () => {
    resetFake({ session: fakeSession(), budget: [{ ...netflix, spent: 9990, available: 0 }] })
    const first = renderApp(`/presupuesto/${SOBRE}`)
    expect(await screen.findByRole('heading', { name: 'Netflix' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Pagar/ })).not.toBeInTheDocument()
    first.unmount()

    resetFake({
      session: fakeSession(),
      home: { envelope_count: 3, pending_payments: 2, pending_amount: 459990 },
    })
    renderApp('/')
    expect(await screen.findByText(/2 pagos pendientes por \$459\.990/)).toBeInTheDocument()
  })
})

describe('fix del QA: sobres fijos, eliminar sobres y saldo al aportar', () => {
  const line = (overrides: Record<string, unknown>) => ({
    envelope_id: '33333333-3333-4333-8333-333333333333',
    group_id: 'g1',
    name: 'Arriendo',
    is_mandatory: true,
    sort_order: 0,
    plan_amount: 300000,
    plan_currency: 'CLP',
    plan_from: '2026-10',
    planned: 300000,
    budgeted: 300000,
    is_override: false,
    spent: 0,
    available: 300000,
    pays_once: false,
    last_account_id: null,
    is_contribution: false,
    movement_count: 0,
    ...overrides,
  })

  it('el Presupuesto del Hogar muestra el total de los sobres fijos', async () => {
    resetFake({
      session: fakeSession(),
      spaces: [personalSpace(), household()],
      budget: [
        line({}),
        line({
          envelope_id: '44444444-4444-4444-8444-444444444444',
          name: 'Gastos comunes',
          budgeted: 80000,
        }),
      ],
    })
    localStorage.setItem('financia.activeSpace.u1', 'h1')
    renderApp('/presupuesto')
    const card = await screen.findByRole('link', { name: /Gastos fijos del hogar/ })
    expect(card).toHaveTextContent('$380.000')
  })

  it('eliminar un sobre con gastos pregunta qué hacer y puede pasarlos a otro sobre', async () => {
    const other = '55555555-5555-4555-8555-555555555555'
    resetFake({
      session: fakeSession(),
      budget: [
        line({ name: 'Error', is_mandatory: false, movement_count: 2 }),
        line({ envelope_id: other, name: 'Supermercado', is_mandatory: false }),
      ],
    })
    const user = userEvent.setup()
    renderApp('/presupuesto/33333333-3333-4333-8333-333333333333')

    await user.click(await screen.findByRole('button', { name: 'Eliminar sobre' }))
    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByText(/Tiene 2 gastos/)).toBeInTheDocument()
    expect(within(dialog).getByLabelText('Sobre de destino')).toHaveDisplayValue('Supermercado')
    await user.click(within(dialog).getByRole('button', { name: 'Eliminar sobre' }))

    await waitFor(() =>
      expect(fakeRpc).toHaveBeenCalledWith('delete_envelope', {
        p_envelope_id: '33333333-3333-4333-8333-333333333333',
        p_movements: 'move',
        p_move_to: other,
      }),
    )
  })

  it('al aportar muestra cómo queda tu dinero y avisa si queda en negativo', async () => {
    resetFake({
      session: fakeSession(),
      spaces: [personalSpace(), household()],
      householdMonth: [
        {
          user_id: 'u1',
          display_name: 'Gonzalo Gaete',
          share_bp: 10000,
          is_custom: false,
          required: 228000,
          contributed: 0,
          is_me: true,
          total_required: 228000,
          shares_ok: true,
        },
      ],
    })
    const user = userEvent.setup()
    renderApp('/aportes')

    await user.click(await screen.findByRole('button', { name: 'Aportar' }))
    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByText('Al confirmar, así quedan')).toBeInTheDocument()
    expect(within(dialog).getByText(/Quedaría en negativo/)).toBeInTheDocument()
  })
})

describe('ayuda de cada módulo', () => {
  it.each([
    ['/', 'Inicio', 'Tu resumen del mes'],
    ['/cuentas', 'Cuentas', 'Dónde está tu dinero'],
    ['/presupuesto', 'Presupuesto', 'Sobres'],
    ['/movimientos', 'Movimientos', 'Clasificar después'],
    ['/ahorros', 'Ahorros', 'Metas'],
    ['/aportes', 'Aportes al hogar', 'La parte de cada uno'],
    ['/ajustes', 'Ajustes', 'Tu sueldo'],
  ])('%s abre las instrucciones de %s', async (path, name, section) => {
    resetFake({ session: fakeSession(), spaces: [personalSpace(), household()] })
    const user = userEvent.setup()
    renderApp(path)

    await user.click(await screen.findByRole('button', { name: `¿Cómo funciona ${name}?` }))
    const dialog = screen.getByRole('dialog', { name: `¿Cómo funciona ${name}?` })
    expect(within(dialog).getByRole('heading', { name: section })).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Entendido' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})

describe('metas ligadas a una cuenta', () => {
  it('"Depositar" registra la transferencia desde tu dinero hacia la cuenta de la meta', async () => {
    const GOAL = '66666666-6666-4666-8666-666666666666'
    resetFake({
      session: fakeSession(),
      goals: [
        {
          id: GOAL,
          name: 'Pie depto',
          currency: 'CLP',
          target_amount: null,
          target_date: null,
          monthly_amount: null,
          account_id: 'fintual',
          account_name: 'Fintual',
          saved: 0,
          my_saved: 0,
          target_clp: null,
          progress: null,
          months_left: null,
          needed_monthly: null,
          months_to_goal: null,
          pace_monthly: null,
          months_at_pace: null,
          projected_at_date: null,
          created_at: '2026-10-01T00:00:00Z',
        },
      ],
    })
    const user = userEvent.setup()
    renderApp(`/ahorros/${GOAL}`)

    await user.click(await screen.findByRole('button', { name: 'Depositar' }))
    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByLabelText('Sale de')).toHaveDisplayValue('Sin cuenta')
    await user.type(within(dialog).getByLabelText('Monto en pesos'), '250000')
    // El primero es la opción del selector; el último, el botón que confirma.
    await user.click(within(dialog).getAllByRole('button', { name: 'Depositar' }).at(-1)!)

    await waitFor(() =>
      expect(fakeRpc).toHaveBeenCalledWith(
        'goal_transfer',
        expect.objectContaining({
          p_goal_id: GOAL,
          p_amount: 250000,
          p_other_account_id: undefined,
          p_withdraw: false,
        }),
      ),
    )
  })
})

describe('registrar un gasto sin tener sobres', () => {
  it('crea el sobre ahí mismo (y su grupo) y lo deja elegido para el gasto', async () => {
    resetFake({ session: fakeSession() })
    const user = userEvent.setup()
    renderApp('/agregar')

    expect(await screen.findByText(/Aún no tienes sobres/)).toBeInTheDocument()
    await user.type(screen.getByLabelText('Monto'), '8500')
    await user.type(screen.getByLabelText('Nombre del gasto (opcional)'), 'Almuerzo')
    await user.click(screen.getByRole('button', { name: '+ Nuevo sobre' }))
    await user.type(screen.getByLabelText('Nombre del sobre'), 'Comida{Enter}')

    await waitFor(() =>
      expect(fakeRpc).toHaveBeenCalledWith(
        'create_envelope',
        expect.objectContaining({
          p_group_id: 'grp-new',
          p_name: 'Comida',
        }),
      ),
    )
    expect(fakeRpc).toHaveBeenCalledWith('create_envelope_group', {
      p_space_id: 'p1',
      p_name: 'Gastos del mes',
    })
    await user.click(screen.getByRole('button', { name: 'Guardar' }))
    await waitFor(() =>
      expect(fakeRpc).toHaveBeenCalledWith(
        'create_transaction',
        expect.objectContaining({ p_amount: 8500, p_envelope_id: 'env-new', p_payee: 'Almuerzo' }),
      ),
    )
  })
})

describe('resumen visual del Home', () => {
  it('muestra el saldo del mes, el flujo de 6 meses y en qué se fue el gasto', async () => {
    resetFake({
      session: fakeSession(),
      home: {
        balance: 568000,
        account_count: 2,
        month_income: 1500000,
        month_expense: 252000,
        envelope_count: 2,
        budgeted: 400000,
        spent: 240000,
        prev_income: 900000,
        prev_expense: 880000,
      },
      dailyBalance: [
        { day: '2026-10-01', income: 0, expense: 0, balance: 820000 },
        { day: '2026-10-02', income: 0, expense: 252000, balance: 568000 },
      ],
      cashFlow: [
        { month: '2026-09', income: 900000, expense: 880000, end_balance: 820000 },
        { month: '2026-10', income: 1500000, expense: 252000, end_balance: 568000 },
      ],
      budget: [
        {
          envelope_id: '77777777-7777-4777-8777-777777777777',
          group_id: 'g1',
          name: 'Supermercado',
          is_mandatory: false,
          sort_order: 0,
          plan_amount: 300000,
          plan_currency: 'CLP',
          plan_from: '2026-10',
          planned: 300000,
          budgeted: 300000,
          is_override: false,
          spent: 240000,
          available: 60000,
          pays_once: false,
          last_account_id: null,
          is_contribution: false,
          movement_count: 3,
        },
      ],
    })
    renderApp('/')

    expect(
      await screen.findByRole('img', { name: /Saldo día a día este mes: hoy \$568\.000/ }),
    ).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Cómo se movió tu dinero' })).toBeInTheDocument()
    expect(screen.getByText('Te sobraron $20.000 en septiembre')).toBeInTheDocument()
    // El gasto sin sobre es lo del mes que no está en ningún sobre: 252.000 − 240.000.
    expect(
      screen.getByRole('img', { name: /Supermercado \$240\.000.*Sin sobre \$12\.000/ }),
    ).toBeInTheDocument()
  })
})

describe('menú del perfil (celular)', () => {
  it('el avatar despliega Perfil, Cuentas y Aportes; elegir uno navega y cierra el menú', async () => {
    resetFake({ session: fakeSession(), spaces: [personalSpace(), household()] })
    const user = userEvent.setup()
    const { router } = renderApp('/')

    const avatar = await screen.findByRole('button', { name: 'Menú del perfil' })
    expect(avatar).toHaveAttribute('aria-expanded', 'false')
    await user.click(avatar)
    const menu = screen.getByRole('navigation', { name: 'Menú del perfil' })
    expect(within(menu).getByRole('link', { name: 'Mi perfil y ajustes' })).toBeInTheDocument()
    expect(within(menu).getByRole('link', { name: 'Aportes al hogar' })).toBeInTheDocument()
    expect(within(menu).getByRole('button', { name: 'Cerrar sesión' })).toBeInTheDocument()

    await user.click(within(menu).getByRole('link', { name: 'Cuentas' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/cuentas'))
    expect(screen.queryByRole('navigation', { name: 'Menú del perfil' })).not.toBeInTheDocument()

    await user.click(avatar)
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('navigation', { name: 'Menú del perfil' })).not.toBeInTheDocument()
    expect(avatar).toHaveFocus()
  })
})

describe('modo oscuro y navegación del celular', () => {
  afterEach(() => {
    delete document.documentElement.dataset.theme
    localStorage.removeItem('financia.theme')
  })

  it('parte en claro aunque el teléfono esté en oscuro; el tema lo elige la persona y se recuerda', async () => {
    resetFake({ session: fakeSession() })
    const user = userEvent.setup()
    renderApp('/')

    await user.click(await screen.findByRole('button', { name: 'Menú del perfil' }))
    const theme = screen.getByRole('group', { name: 'Tema' })
    expect(within(theme).getByRole('button', { name: 'Claro' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await user.click(within(theme).getByRole('button', { name: 'Oscuro' }))
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(localStorage.getItem('financia.theme')).toBe('dark')
    await user.click(within(theme).getByRole('button', { name: 'Teléfono' }))
    expect(localStorage.getItem('financia.theme')).toBe('system')
  })

  it('la barra inferior marca la pestaña en la que estás', async () => {
    resetFake({ session: fakeSession() })
    renderApp('/presupuesto')
    const bottom = (await screen.findAllByRole('navigation', { name: 'Navegación principal' })).at(
      -1,
    )!
    const current = within(bottom).getByRole('link', { name: 'Presupuesto' })
    expect(current).toHaveAttribute('aria-current', 'page')
    expect(within(bottom).getByRole('link', { name: 'Inicio' })).not.toHaveAttribute('aria-current')
  })
})

describe('Finan-038: compras en cuotas', () => {
  const account = (id: string, name: string, type: string, statementDay: number | null) => ({
    id,
    name,
    type,
    institution_id: null,
    institution_name: null,
    on_budget: true,
    closed_at: null,
    sort_order: 0,
    balance: 0,
    opening_balance: null,
    opening_date: null,
    created_at: '2026-10-01T00:00:00Z',
    is_unassigned: false,
    reserved: 0,
    statement_day: statementDay,
  })

  it('solo con tarjeta de crédito ofrece cuotas, y con interés guarda la deuda total', async () => {
    resetFake({
      session: fakeSession(),
      accounts: [
        account('rut', 'Cuenta RUT', 'debit', null),
        account('visa', 'Visa', 'credit', 31),
      ],
    })
    const user = userEvent.setup()
    renderApp('/agregar')

    await user.type(await screen.findByLabelText('Monto'), '600000')
    expect(screen.queryByLabelText('¿En cuotas?')).not.toBeInTheDocument()
    await user.selectOptions(screen.getByLabelText('Cuenta'), 'visa')
    await user.click(screen.getByLabelText('¿En cuotas?'))
    await user.selectOptions(screen.getByLabelText('Cuotas'), '6')
    expect(screen.getByLabelText('Valor de la cuota')).toHaveDisplayValue('100.000')
    await user.clear(screen.getByLabelText('Valor de la cuota'))
    await user.type(screen.getByLabelText('Valor de la cuota'), '110000')
    expect(screen.getByText(/incluye \$60\.000 de interés/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Guardar' }))

    await waitFor(() =>
      expect(fakeRpc).toHaveBeenCalledWith(
        'create_transaction',
        expect.objectContaining({
          p_account_id: 'visa',
          p_amount: 660000,
          p_installments: 6,
          // Día de facturación 31: lo comprado hoy entra en la facturación de este mes.
          p_installments_from: currentMonth(),
        }),
      ),
    )
  })
})

describe('Finan-042: tarjetas de crédito aparte', () => {
  it('la deuda no resta del saldo, se ve el cupo disponible y pagar sale de tu dinero', async () => {
    const base = {
      institution_id: null,
      institution_name: null,
      on_budget: true,
      closed_at: null,
      sort_order: 0,
      opening_balance: null,
      opening_date: null,
      created_at: '2026-10-01T00:00:00Z',
      is_unassigned: false,
      reserved: 0,
      statement_day: null,
    }
    resetFake({
      session: fakeSession(),
      accounts: [
        {
          ...base,
          id: 'rut',
          name: 'Cuenta RUT',
          type: 'debit',
          balance: 800000,
          credit_limit: null,
        },
        {
          ...base,
          id: 'visa',
          name: 'Visa',
          type: 'credit',
          balance: -300000,
          credit_limit: 1000000,
        },
      ],
    })
    const user = userEvent.setup()
    const accountsPage = renderApp('/cuentas')
    expect(await screen.findByText('$800.000', { selector: '.text-4xl' })).toBeInTheDocument()
    accountsPage.unmount()

    // Finan-043: el sobre de la tarjeta está en Presupuesto y abre la tarjeta.
    renderApp('/presupuesto')
    expect(await screen.findByText('Quedan $700.000')).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: /Visa/ }))
    expect(await screen.findByRole('heading', { name: 'Visa', level: 1 })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Pagar' }))
    const dialog = screen.getByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Toda la deuda $300.000' }))
    expect(within(dialog).getByText(/Cuenta RUT queda en/)).toHaveTextContent('$500.000')
    await user.click(within(dialog).getByRole('button', { name: 'Pagar' }))
    await waitFor(() =>
      expect(fakeRpc).toHaveBeenCalledWith(
        'create_transfer',
        expect.objectContaining({
          p_from_account_id: 'rut',
          p_to_account_id: 'visa',
          p_amount: 300000,
          p_notes: 'Pago Visa',
        }),
      ),
    )
  })
})

describe('Finan-037: repartir una cuenta entre metas', () => {
  it('reparte el saldo: la meta del resto recibe lo que falta y no deja asignar de más', async () => {
    resetFake({
      session: fakeSession(),
      accounts: [
        {
          id: 'fintual',
          name: 'Fintual',
          type: 'tracking',
          institution_id: null,
          institution_name: null,
          on_budget: false,
          closed_at: null,
          sort_order: 0,
          balance: 1000000,
          opening_balance: 1000000,
          opening_date: '2026-10-01',
          created_at: '2026-10-01T00:00:00Z',
          is_unassigned: false,
          reserved: 0,
        },
      ],
      allocations: [
        {
          account_id: 'fintual',
          goal_id: 'depto',
          goal_name: 'Depto',
          takes_remainder: true,
          allocated: 0,
        },
        {
          account_id: 'fintual',
          goal_id: 'viaje',
          goal_name: 'Viaje',
          takes_remainder: false,
          allocated: 0,
        },
      ],
    })
    const user = userEvent.setup()
    renderApp('/cuentas')

    expect(await screen.findByText(/2 metas · todo repartido/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Repartir Fintual' }))
    const dialog = screen.getByRole('dialog')
    await user.type(within(dialog).getByLabelText('Asignado a Viaje'), '1200000')
    expect(within(dialog).getByRole('alert')).toHaveTextContent('Asignaste $200.000 más')
    expect(within(dialog).getByRole('button', { name: 'Guardar reparto' })).toBeDisabled()

    await user.clear(within(dialog).getByLabelText('Asignado a Viaje'))
    await user.type(within(dialog).getByLabelText('Asignado a Viaje'), '300000')
    expect(within(dialog).getByText('$700.000')).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Guardar reparto' }))
    await waitFor(() =>
      expect(fakeRpc).toHaveBeenCalledWith('allocate_account', {
        p_account_id: 'fintual',
        p_allocations: { viaje: 300000 },
        p_remainder_goal_id: 'depto',
      }),
    )
  })
})
