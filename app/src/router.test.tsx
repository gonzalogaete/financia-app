import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createMemoryHistory, RouterProvider } from '@tanstack/react-router'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createAppRouter } from '@/router'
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
    resetFake({ session: fakeSession() })
    sessionStorage.setItem('financia.postLoginRedirect', '/metas')
    const { router } = renderApp('/?code=abc')

    expect(await screen.findByRole('heading', { name: 'Metas' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/metas')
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
    expect(screen.getByRole('heading', { name: 'Tus finanzas personales' })).toBeInTheDocument()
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
    expect(screen.getByRole('heading', { name: 'Tus finanzas personales' })).toBeInTheDocument()
  })

  it('cambiar de espacio cambia el contenido y se recuerda al recargar', async () => {
    resetFake({ session: fakeSession(), spaces: [personalSpace(), household()] })
    const user = userEvent.setup()
    const first = renderApp('/')
    await screen.findByRole('heading', { name: 'Hola, Gonzalo' })

    await user.click(within(switchers()[1]!).getByRole('button', { name: 'Hogar' }))

    expect(screen.getByRole('heading', { name: 'Nuestro hogar' })).toBeInTheDocument()
    expect(screen.getByText('2 miembros · Tu rol: Propietario')).toBeInTheDocument()
    expect(localStorage.getItem('financia.activeSpace.u1')).toBe('h1')

    first.unmount()
    renderApp('/')
    expect(await screen.findByRole('heading', { name: 'Nuestro hogar' })).toBeInTheDocument()
    expect(within(switchers()[0]!).getByRole('button', { name: 'Hogar' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('si el espacio recordado ya no existe, vuelve a Personal', async () => {
    resetFake({ session: fakeSession() })
    localStorage.setItem('financia.activeSpace.u1', 'h-borrado')
    renderApp('/')

    expect(await screen.findByRole('heading', { name: 'Tus finanzas personales' })).toBeVisible()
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

    expect(await screen.findByRole('heading', { name: 'Casa Gaete' })).toBeInTheDocument()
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
