import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createMemoryHistory, RouterProvider } from '@tanstack/react-router'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createAppRouter } from '@/router'
import { fake, fakeRpc, fakeSession, household, resetFake, supabase } from '@/test/fake-supabase'

vi.mock('@/lib/supabase', () => import('@/test/fake-supabase'))

function renderApp(path: string) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const router = createAppRouter({
    queryClient,
    history: createMemoryHistory({ initialEntries: [path] }),
  })
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return { router, queryClient }
}

beforeEach(() => {
  resetFake()
  sessionStorage.clear()
})

describe('rutas protegidas', () => {
  it('sin sesión manda a /login recordando el destino', async () => {
    const { router } = renderApp('/movimientos')

    expect(await screen.findByRole('button', { name: 'Continuar con Google' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Financia' })).toBeInTheDocument()
    expect(screen.queryByLabelText(/contraseña|correo/i)).not.toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/login')
    expect(router.state.location.search).toEqual({ redirect: '/movimientos' })
  })

  it('"Continuar con Google" inicia OAuth con PKCE y guarda el destino', async () => {
    const user = userEvent.setup()
    renderApp('/login?redirect=%2Fmetas')

    await user.click(await screen.findByRole('button', { name: 'Continuar con Google' }))

    expect(supabase.auth.signInWithOAuth).toHaveBeenCalledWith({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })
    expect(sessionStorage.getItem('financia.postLoginRedirect')).toBe('/metas')
  })

  it('ignora destinos externos en ?redirect=', async () => {
    const { router } = renderApp('/login?redirect=%2F%2Fevil.example')

    await screen.findByRole('button', { name: 'Continuar con Google' })
    expect(router.state.location.search).toEqual({})
  })

  it('al volver de Google retoma el destino guardado', async () => {
    resetFake({ session: fakeSession(), households: [household()] })
    sessionStorage.setItem('financia.postLoginRedirect', '/metas')
    const { router } = renderApp('/?code=abc')

    expect(await screen.findByRole('heading', { name: 'Metas' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/metas')
  })

  it('sin destino guardado, limpia el ?code= de la URL', async () => {
    resetFake({ session: fakeSession(), households: [household()] })
    const { router } = renderApp('/?code=abc')

    expect(await screen.findByRole('heading', { name: 'Hola, Gonzalo' })).toBeInTheDocument()
    expect(router.state.location.search).toEqual({})
  })

  it('si Google devuelve un error, lo muestra en /login', async () => {
    renderApp('/?error=access_denied&error_description=cancelado')

    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo iniciar sesión')
  })

  it('con sesión y sin hogar manda a /bienvenida', async () => {
    resetFake({ session: fakeSession() })
    const { router } = renderApp('/')

    expect(await screen.findByRole('heading', { name: 'Crea tu hogar' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/bienvenida')
  })

  it('con hogar, /login y /bienvenida llevan a la app', async () => {
    resetFake({ session: fakeSession(), households: [household()] })
    const { router } = renderApp('/bienvenida')
    expect(await screen.findByRole('heading', { name: 'Hola, Gonzalo' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/')

    await router.navigate({ to: '/login', search: { redirect: '/presupuesto' } })
    expect(await screen.findByRole('heading', { name: 'Presupuesto' })).toBeInTheDocument()
  })
})

describe('crear hogar', () => {
  beforeEach(() => resetFake({ session: fakeSession() }))

  it('valida el nombre con zod antes de llamar a la API', async () => {
    const user = userEvent.setup()
    renderApp('/bienvenida')
    const input = await screen.findByLabelText('Nombre del hogar')
    expect(input).toHaveValue('Nuestro hogar')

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

  it('crea el hogar y entra a la app con su nombre', async () => {
    const user = userEvent.setup()
    const { router } = renderApp('/bienvenida')
    const input = await screen.findByLabelText('Nombre del hogar')

    await user.clear(input)
    await user.type(input, '  Casa Gaete ')
    await user.click(screen.getByRole('button', { name: 'Crear hogar' }))

    expect(await screen.findByRole('heading', { name: 'Hola, Gonzalo' })).toBeInTheDocument()
    expect(fakeRpc).toHaveBeenCalledWith('create_household', { p_name: 'Casa Gaete' })
    expect(screen.getByRole('heading', { name: 'Casa Gaete' })).toBeInTheDocument()
    expect(screen.getByText('Tu rol: Propietario')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/')
  })

  it('muestra el error de la API', async () => {
    fake.createError = { message: 'Ya perteneces a un hogar', code: 'P0001' }
    const user = userEvent.setup()
    renderApp('/bienvenida')

    await user.click(await screen.findByRole('button', { name: 'Crear hogar' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Ya perteneces a un hogar')
    expect(screen.getByRole('heading', { name: 'Crea tu hogar' })).toBeInTheDocument()
  })
})

describe('navegación', () => {
  beforeEach(() => resetFake({ session: fakeSession(), households: [household()] }))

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
      'Metas',
      'Cuentas',
      'Ajustes',
    ])
    expect(names(bottom)).toEqual([
      'Inicio',
      'Movimientos',
      'Agregar gasto',
      'Presupuesto',
      'Metas',
    ])
    expect(within(bottom!).getByRole('link', { name: 'Inicio' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  it('las secciones pendientes muestran "Próximamente"', async () => {
    const user = userEvent.setup()
    renderApp('/')
    await screen.findByRole('heading', { name: 'Hola, Gonzalo' })
    const bottom = screen.getAllByRole('navigation', { name: 'Navegación principal' })[1]!

    await user.click(within(bottom).getByRole('link', { name: 'Movimientos' }))
    expect(await screen.findByRole('heading', { name: 'Movimientos' })).toBeInTheDocument()
    expect(screen.getByText('Próximamente')).toBeInTheDocument()

    await user.click(within(bottom).getByRole('link', { name: 'Agregar gasto' }))
    expect(await screen.findByRole('heading', { name: 'Agregar gasto' })).toBeInTheDocument()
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
