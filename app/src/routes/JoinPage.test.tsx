import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  fake,
  fakeRpc,
  fakeSession,
  household,
  personalSpace,
  resetFake,
} from '@/test/fake-supabase'
import { renderApp } from '@/test/render-app'

vi.mock('@/lib/supabase', () => import('@/test/fake-supabase'))

const preview = (status = 'pending') => ({
  household_name: 'Casa de Ayleen',
  inviter_name: 'Ayleen',
  expires_at: '2026-10-16T15:00:00Z',
  status,
})

beforeEach(() => {
  resetFake({ session: fakeSession(), invitePreview: preview() })
  sessionStorage.clear()
  localStorage.clear()
})

describe('/unirse/:token', () => {
  it('sin sesión va al login y guarda la invitación como destino', async () => {
    resetFake({ invitePreview: preview() })
    const { router } = renderApp('/unirse/abc123')

    await screen.findByRole('button', { name: 'Continuar con Google' })
    expect(router.state.location.search).toEqual({ redirect: '/unirse/abc123' })
    expect(fakeRpc).not.toHaveBeenCalledWith('invite_preview', expect.anything())
  })

  it.each([
    ['expired', 'venció'],
    ['accepted', 'ya se usó'],
    ['revoked', 'fue revocada'],
  ])('invitación %s: explica el motivo y no ofrece unirse', async (status, text) => {
    fake.invitePreview = preview(status)
    renderApp('/unirse/abc123')

    expect(await screen.findByText(new RegExp(text))).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ir al inicio' })).toHaveAttribute('href', '/')
    expect(screen.queryByRole('button', { name: 'Unirme' })).not.toBeInTheDocument()
  })

  it('token inexistente (P0001): lo explica sin ofrecer reintentar', async () => {
    fake.invitePreview = null
    renderApp('/unirse/no-existe')

    expect(await screen.findByText(/La invitación no existe/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Reintentar' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Unirme' })).not.toBeInTheDocument()
  })

  it('si ya pertenece a un hogar, no deja unirse a otro', async () => {
    fake.spaces = [personalSpace(), household({ name: 'Mi casa' })]
    renderApp('/unirse/abc123')

    expect(await screen.findByText(/Ya perteneces a un hogar \(“Mi casa”\)/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Unirme' })).not.toBeInTheDocument()
  })

  it('si la API rechaza al aceptar (P0001), muestra su mensaje y no sale de la página', async () => {
    const user = userEvent.setup()
    const { router } = renderApp('/unirse/abc123')
    await screen.findByRole('heading', { name: 'Ayleen te invita a “Casa de Ayleen”' })
    fake.householdError = { message: 'Esta invitación ya se usó.', code: 'P0001' }

    await user.click(screen.getByRole('button', { name: 'Unirme' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Esta invitación ya se usó.')
    expect(router.state.location.pathname).toBe('/unirse/abc123')
  })

  it('al unirse entra a Inicio con el Hogar como espacio activo', async () => {
    const user = userEvent.setup()
    const { router } = renderApp('/unirse/abc123')

    await user.click(await screen.findByRole('button', { name: 'Unirme' }))

    expect(await screen.findByRole('heading', { name: 'Casa de Ayleen' })).toBeInTheDocument()
    expect(fakeRpc).toHaveBeenCalledWith('accept_invite', { p_token: 'abc123' })
    expect(router.state.location.pathname).toBe('/')
    const [switcher] = screen.getAllByRole('group', { name: 'Espacio' })
    expect(within(switcher!).getByRole('button', { name: 'Hogar' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })
})
