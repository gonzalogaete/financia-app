import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { passwordProblem } from '@/features/auth/api'
import { fake, resetFake, supabase } from '@/test/fake-supabase'
import { renderApp } from '@/test/render-app'

vi.mock('@/lib/supabase', () => import('@/test/fake-supabase'))

beforeEach(() => {
  resetFake()
  sessionStorage.clear()
})

// Casos borde del acceso con correo y clave (capa 1). El flujo normal lo prueba QA.
describe('login con correo y clave', () => {
  it('la clave exige 8+ caracteres con letras y números', () => {
    expect(passwordProblem('abc123')).toMatch(/8 caracteres/)
    expect(passwordProblem('solamenteletras')).toMatch(/letras y números/)
    expect(passwordProblem('12345678')).toMatch(/letras y números/)
    expect(passwordProblem('clave2026')).toBeNull()
  })

  it('credenciales incorrectas muestran un mensaje en español', async () => {
    fake.authError = {
      message: 'Invalid login credentials',
      code: 'invalid_credentials',
      status: 400,
    }
    renderApp('/login')
    const user = userEvent.setup()

    await user.type(await screen.findByLabelText('Correo'), 'gonzalo@example.com')
    await user.type(screen.getByLabelText('Clave'), 'clave2026')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Correo o clave incorrectos.')
  })

  it('al entrar vuelve al destino que se había pedido', async () => {
    const { router } = renderApp('/ajustes')
    const user = userEvent.setup()

    await user.type(await screen.findByLabelText('Correo'), 'gonzalo@example.com')
    await user.type(screen.getByLabelText('Clave'), 'clave2026')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/ajustes'))
  })

  it('crear cuenta con clave débil no llama a Auth', async () => {
    renderApp('/login')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Crear una cuenta' }))
    await user.type(screen.getByLabelText('Nombre'), 'Ayleen')
    await user.type(screen.getByLabelText('Correo'), 'ayleen@example.com')
    await user.type(screen.getByLabelText('Clave'), 'corta1')
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }))

    expect(screen.getByText('La clave debe tener al menos 8 caracteres.')).toBeInTheDocument()
    expect(supabase.auth.signUp).not.toHaveBeenCalled()
  })

  it('una cuenta que ya existe se informa sin texto técnico', async () => {
    fake.authError = {
      message: 'User already registered',
      code: 'user_already_exists',
      status: 422,
    }
    renderApp('/login')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Crear una cuenta' }))
    await user.type(screen.getByLabelText('Nombre'), 'Ayleen')
    await user.type(screen.getByLabelText('Correo'), 'ayleen@example.com')
    await user.type(screen.getByLabelText('Clave'), 'clave2026')
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /Ya existe una cuenta con ese correo/,
    )
  })
})
