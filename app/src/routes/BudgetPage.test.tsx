import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  envelope,
  fake,
  fakeRpc,
  fakeSession,
  household,
  personalSpace,
  resetFake,
} from '@/test/fake-supabase'
import { renderApp } from '@/test/render-app'

vi.mock('@/lib/supabase', () => import('@/test/fake-supabase'))

const dialog = () => screen.getByRole('dialog')

beforeEach(() => {
  resetFake({ session: fakeSession() })
  sessionStorage.clear()
  localStorage.clear()
})

describe('/presupuesto', () => {
  it('con sobres solo archivados no ofrece los sugeridos (la API respondería P0001)', async () => {
    fake.envelopes = [envelope({ archived_at: '2026-10-01T00:00:00Z' })]
    renderApp('/presupuesto')

    expect(await screen.findByText(/Tus sobres están archivados/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Usar sobres sugeridos' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Crear sobre' })).toBeInTheDocument()
  })

  it('si los sugeridos fallan (P0001), muestra el mensaje de la API', async () => {
    const user = userEvent.setup()
    fake.envelopeError = { message: 'Este espacio ya tiene sobres', code: 'P0001' }
    renderApp('/presupuesto')

    await user.click(await screen.findByRole('button', { name: 'Usar sobres sugeridos' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Este espacio ya tiene sobres')
  })

  it('el ritmo solo aparece en Día a día; en otro grupo se envía eventual', async () => {
    const user = userEvent.setup()
    renderApp('/presupuesto')

    await user.click(await screen.findByRole('button', { name: 'Crear sobre' }))
    expect(within(dialog()).getByRole('group', { name: 'Ritmo' })).toBeInTheDocument()
    await user.click(within(dialog()).getByRole('radio', { name: /Fuerte al inicio/ }))
    expect(within(dialog()).getByLabelText('% al inicio')).toHaveValue('40')
    expect(within(dialog()).getByLabelText('En los primeros días')).toHaveValue('3')

    await user.click(within(dialog()).getByRole('button', { name: 'Obligatorio' }))
    expect(within(dialog()).queryByRole('group', { name: 'Ritmo' })).not.toBeInTheDocument()
    expect(within(dialog()).queryByLabelText('% al inicio')).not.toBeInTheDocument()

    await user.type(within(dialog()).getByLabelText('Nombre'), 'Arriendo')
    await user.click(within(dialog()).getByRole('radio', { name: 'Casa' }))
    await user.click(within(dialog()).getByRole('radio', { name: 'Azul' }))
    await user.click(within(dialog()).getByRole('button', { name: 'Crear sobre' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(fakeRpc).toHaveBeenCalledWith('create_envelope', {
      p_space_id: 'p1',
      p_group_kind: 'fixed',
      p_name: 'Arriendo',
      p_icon: 'home',
      p_color: 'blue',
      p_pace_profile: 'eventual',
    })
  })

  it('al editar, update_envelope recibe porcentaje y días en null si el ritmo no los usa', async () => {
    const user = userEvent.setup()
    fake.envelopes = [envelope({ pace_profile: 'front_loaded', pace_share: 0.4, pace_days: 3 })]
    renderApp('/presupuesto')

    await user.click(await screen.findByRole('button', { name: /Supermercado/ }))
    await user.click(within(dialog()).getByRole('radio', { name: /Parejo/ }))
    await user.click(within(dialog()).getByRole('button', { name: 'Guardar cambios' }))

    // La función no tiene valores por defecto: si faltara un argumento, PostgREST no la encuentra.
    await waitFor(() =>
      expect(fakeRpc).toHaveBeenCalledWith('update_envelope', {
        p_id: 'e1',
        p_group_kind: 'variable',
        p_name: 'Supermercado',
        p_icon: 'cart',
        p_color: 'orange',
        p_pace_profile: 'linear',
        p_pace_share: null,
        p_pace_days: null,
      }),
    )
  })

  it('un nombre duplicado (22023) deja la hoja abierta con el mensaje', async () => {
    const user = userEvent.setup()
    fake.envelopes = [envelope()]
    fake.envelopeError = { message: 'Ya existe un sobre con ese nombre', code: '22023' }
    renderApp('/presupuesto')

    await user.click(await screen.findByRole('button', { name: 'Nuevo sobre' }))
    await user.type(within(dialog()).getByLabelText('Nombre'), 'supermercado')
    await user.click(within(dialog()).getByRole('button', { name: 'Crear sobre' }))

    expect(await within(dialog()).findByRole('alert')).toHaveTextContent(
      'Ya existe un sobre con ese nombre',
    )
  })

  it('al cambiar de espacio muestra solo los sobres de ese espacio', async () => {
    const user = userEvent.setup()
    fake.spaces = [personalSpace(), household()]
    fake.envelopes = [
      envelope({ id: 'e-p', space_id: 'p1', name: 'Ocio' }),
      envelope({ id: 'e-h', space_id: 'h1', name: 'Cuentas básicas', group_kind: 'fixed' }),
    ]
    renderApp('/presupuesto')

    expect(await screen.findByRole('button', { name: /Ocio/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Cuentas básicas/ })).not.toBeInTheDocument()

    const [switcher] = screen.getAllByRole('group', { name: 'Espacio' })
    await user.click(within(switcher!).getByRole('button', { name: 'Hogar' }))

    expect(await screen.findByRole('button', { name: /Cuentas básicas/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Ocio/ })).not.toBeInTheDocument()
  })

  it('archiva con confirmación; si desarchivar choca con un nombre, lo explica', async () => {
    const user = userEvent.setup()
    fake.envelopes = [
      envelope({ pace_profile: 'front_loaded', pace_share: 0.25, pace_days: 5 }),
      envelope({ id: 'e2', name: 'Ocio' }),
    ]
    renderApp('/presupuesto')

    await user.click(await screen.findByRole('button', { name: /Supermercado/ }))
    expect(within(dialog()).getByLabelText('% al inicio')).toHaveValue('25')
    await user.click(within(dialog()).getByRole('button', { name: 'Archivar sobre' }))
    expect(dialog()).toHaveAccessibleName('¿Archivar Supermercado?')
    await user.click(within(dialog()).getByRole('button', { name: 'Archivar' }))

    await waitFor(() =>
      expect(screen.queryByRole('button', { name: /Supermercado/ })).not.toBeInTheDocument(),
    )
    expect(fakeRpc).toHaveBeenCalledWith('set_envelope_archived', { p_id: 'e1', p_archived: true })

    await user.click(screen.getByRole('button', { name: 'Ver archivados' }))
    fake.envelopeError = { message: 'Ya existe un sobre con ese nombre', code: '22023' }
    await user.click(await screen.findByRole('button', { name: 'Desarchivar Supermercado' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Ya existe un sobre con ese nombre')
  })
})
