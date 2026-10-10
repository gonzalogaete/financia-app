import { screen, waitFor, within } from '@testing-library/react'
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

const gonzalo = { user_id: 'u1', display_name: 'Gonzalo Gaete', avatar_url: null }
const ayleen = { user_id: 'u2', display_name: 'Ayleen', avatar_url: null }

/** Ajustes con el Hogar `h1`; por defecto, Gonzalo es el owner y Ayleen miembro. */
function setup(role: 'owner' | 'member' = 'owner', withAyleen = true) {
  resetFake({
    session: fakeSession(),
    spaces: [personalSpace(), household({ role, member_count: withAyleen ? 2 : 1 })],
    members: {
      h1: withAyleen
        ? [
            { ...gonzalo, role },
            { ...ayleen, role: role === 'owner' ? 'member' : 'owner' },
          ]
        : [{ ...gonzalo, role: 'owner' }],
    },
  })
  const user = userEvent.setup()
  const app = renderApp('/ajustes')
  /** La sección del Hogar, ya con los miembros cargados. */
  const section = async () => {
    const region = await screen.findByRole('region', { name: 'Hogar' })
    await within(region).findByText('Gonzalo Gaete')
    return region
  }
  return { user, section, ...app }
}

const dialog = () => screen.getByRole('dialog')

beforeEach(() => {
  sessionStorage.clear()
  localStorage.clear()
})

describe('Ajustes → Hogar', () => {
  it('un miembro no ve las acciones del owner, pero puede salir', async () => {
    const { section } = setup('member')
    const region = await section()

    expect(within(region).getByText('Ayleen')).toBeInTheDocument()
    for (const name of [/Cambiar nombre/, /Invitar/, /Quitar/, /Hacer propietario/]) {
      expect(within(region).queryByRole('button', { name })).not.toBeInTheDocument()
    }
    expect(within(region).getByRole('button', { name: 'Salir del hogar' })).toBeEnabled()
    expect(fakeRpc).not.toHaveBeenCalledWith('list_invites', expect.anything())
  })

  it('el owner con otros miembros no puede salir sin transferir', async () => {
    const { section } = setup('owner')
    const region = await section()

    const leave = within(region).getByRole('button', { name: 'Salir del hogar' })
    expect(leave).toBeDisabled()
    expect(leave).toHaveAccessibleDescription(/antes de salir, haz propietario a otro miembro/)
  })

  it('el único miembro sale y elimina el hogar: vuelve a Personal sin selector', async () => {
    const { user, section, queryClient } = setup('owner', false)
    const region = await section()

    await user.click(within(region).getByRole('button', { name: 'Salir y eliminar el hogar' }))
    await user.click(within(dialog()).getByRole('button', { name: 'Salir y eliminar' }))

    expect(await screen.findByRole('link', { name: 'Crear un hogar' })).toBeInTheDocument()
    expect(fakeRpc).toHaveBeenCalledWith('leave_household', { p_space_id: 'h1' })
    expect(screen.queryAllByRole('group', { name: 'Espacio' })).toHaveLength(0)
    expect(localStorage.getItem('financia.activeSpace.u1')).toBe('p1')
    expect(queryClient.getQueryCache().findAll({ queryKey: ['space', 'h1'] })).toHaveLength(0)
  })

  it('el enlace de invitación se muestra una sola vez', async () => {
    const { user, section } = setup()
    const region = await section()

    await user.click(within(region).getByRole('button', { name: 'Invitar a alguien' }))
    await user.click(within(dialog()).getByRole('button', { name: 'Crear enlace' }))
    expect(await within(dialog()).findByDisplayValue(/\/unirse\/secreto-1$/)).toBeInTheDocument()
    expect(dialog()).toHaveTextContent(/no se volverá a mostrar/)

    await user.click(within(dialog()).getByRole('button', { name: 'Listo' }))
    expect(await within(region).findByText('Enlace de Gonzalo Gaete')).toBeInTheDocument()

    await user.click(within(region).getByRole('button', { name: 'Invitar a alguien' }))
    expect(within(dialog()).getByRole('button', { name: 'Crear enlace' })).toBeInTheDocument()
    expect(document.body).not.toHaveTextContent('secreto-1')
  })

  it('sin navigator.share, "Compartir" abre WhatsApp con el texto y el enlace', async () => {
    const { user, section } = setup()
    const region = await section()

    await user.click(within(region).getByRole('button', { name: 'Invitar a alguien' }))
    await user.click(within(dialog()).getByRole('button', { name: 'Crear enlace' }))

    const share = await within(dialog()).findByRole('link', { name: 'Compartir' })
    const text = `Únete a "Nuestro hogar" en Financia: ${window.location.origin}/unirse/secreto-1`
    expect(share).toHaveAttribute('href', `https://wa.me/?text=${encodeURIComponent(text)}`)
    expect(share).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('con navigator.share, "Compartir" usa la hoja del sistema', async () => {
    const share = vi.fn(async () => {
      throw new DOMException('Cancelado', 'AbortError')
    })
    Object.defineProperty(navigator, 'share', { value: share, configurable: true })
    try {
      const { user, section } = setup()
      const region = await section()

      await user.click(within(region).getByRole('button', { name: 'Invitar a alguien' }))
      await user.click(within(dialog()).getByRole('button', { name: 'Crear enlace' }))
      await user.click(await within(dialog()).findByRole('button', { name: 'Compartir' }))

      expect(share).toHaveBeenCalledWith(
        expect.objectContaining({ url: `${window.location.origin}/unirse/secreto-1` }),
      )
      // Cancelar la hoja de compartir no es un error.
      expect(within(dialog()).queryByRole('alert')).not.toBeInTheDocument()
    } finally {
      Reflect.deleteProperty(navigator, 'share')
    }
  })

  it('el máximo de invitaciones pendientes (P0001) se explica en la hoja', async () => {
    const { user, section } = setup()
    const region = await section()
    fake.householdError = { message: 'Ya hay 5 invitaciones pendientes.', code: 'P0001' }

    await user.click(within(region).getByRole('button', { name: 'Invitar a alguien' }))
    await user.click(within(dialog()).getByRole('button', { name: 'Crear enlace' }))

    expect(await within(dialog()).findByRole('alert')).toHaveTextContent(
      'Ya hay 5 invitaciones pendientes.',
    )
  })

  it('si la API niega el permiso (42501), lo explica sin texto técnico', async () => {
    const { user, section } = setup()
    const region = await section()
    fake.householdError = { message: 'permission denied for function', code: '42501' }

    await user.click(within(region).getByRole('button', { name: 'Quitar a Ayleen del hogar' }))
    await user.click(within(dialog()).getByRole('button', { name: 'Quitar del hogar' }))

    expect(await within(dialog()).findByRole('alert')).toHaveTextContent(
      /No tienes permiso para hacer esto/,
    )
  })

  it('revocar una invitación la saca de las pendientes', async () => {
    const { user, section } = setup()
    const invite = {
      id: 'inv-9',
      created_by_name: 'Gonzalo Gaete',
      created_at: '2026-10-09T15:00:00Z',
      expires_at: '2026-10-16T15:00:00Z',
      status: 'pending',
    }
    fake.invites = [invite, { ...invite, id: 'inv-8', status: 'accepted' }]
    const region = await section()

    expect(await within(region).findAllByText(/^Enlace de/)).toHaveLength(1)
    await user.click(within(region).getByRole('button', { name: /Revocar la invitación/ }))
    await user.click(within(dialog()).getByRole('button', { name: 'Revocar' }))

    await waitFor(() => expect(within(region).queryByText(/^Enlace de/)).not.toBeInTheDocument())
    expect(fakeRpc).toHaveBeenCalledWith('revoke_invite', { p_invite_id: 'inv-9' })
  })
})
