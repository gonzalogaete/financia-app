import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  envelope,
  fake,
  fakeRpc,
  fakeSession,
  household,
  income,
  periodId,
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

  it('al editar sin "Fuerte al inicio", update_envelope no recibe porcentaje ni días', async () => {
    const user = userEvent.setup()
    fake.envelopes = [envelope({ pace_profile: 'front_loaded', pace_share: 0.4, pace_days: 3 })]
    renderApp('/presupuesto')

    await user.click(await screen.findByRole('button', { name: /Supermercado/ }))
    await user.click(within(dialog()).getByRole('radio', { name: /Parejo/ }))
    await user.click(within(dialog()).getByRole('button', { name: 'Guardar cambios' }))

    await waitFor(() =>
      expect(fakeRpc).toHaveBeenCalledWith('update_envelope', {
        p_id: 'e1',
        p_group_kind: 'variable',
        p_name: 'Supermercado',
        p_icon: 'cart',
        p_color: 'orange',
        p_pace_profile: 'linear',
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

describe('/presupuesto: presupuesto del mes', () => {
  const october = periodId('p1')

  it('si se asignó de más, la barra lo dice en rojo', async () => {
    fake.envelopes = [envelope()]
    fake.incomes = [income({ expected_amount: 500_000 })]
    fake.allocations = { [october]: { e1: 650_000 } }
    renderApp('/presupuesto')

    const bar = await screen.findByRole('region', { name: 'Por asignar' })
    await waitFor(() => expect(bar).toHaveTextContent('Asignaste $150.000 de más'))
    expect(bar).toHaveAttribute('data-tone', 'over')
  })

  it('asignar es optimista y vuelve atrás si la API falla', async () => {
    const user = userEvent.setup()
    fake.envelopes = [envelope()]
    fake.allocations = { [october]: { e1: 100_000 } }
    renderApp('/presupuesto')
    const input = await screen.findByLabelText('Monto asignado a Supermercado')
    await waitFor(() => expect(input).toHaveValue('100.000'))
    fake.budgetError = { message: 'El sobre está archivado', code: '22023' }

    await user.clear(input)
    await user.type(input, '250000')
    await user.tab()

    expect(await screen.findByRole('alert')).toHaveTextContent('El sobre está archivado')
    await waitFor(() => expect(input).toHaveValue('100.000'))
  })

  it('al salir sin cambios no guarda; vacío guarda 0', async () => {
    const user = userEvent.setup()
    fake.envelopes = [envelope()]
    fake.allocations = { [october]: { e1: 100_000 } }
    renderApp('/presupuesto')
    const input = await screen.findByLabelText('Monto asignado a Supermercado')
    await waitFor(() => expect(input).toHaveValue('100.000'))

    await user.click(input)
    await user.tab()
    expect(fakeRpc).not.toHaveBeenCalledWith('set_allocation', expect.anything())

    await user.clear(input)
    await user.tab()
    await waitFor(() =>
      expect(fakeRpc).toHaveBeenCalledWith('set_allocation', {
        p_period_id: october,
        p_envelope_id: 'e1',
        p_amount: 0,
      }),
    )
  })

  it('› va al período siguiente con su fecha de inicio', async () => {
    const user = userEvent.setup()
    fake.incomes = [income()]
    renderApp('/presupuesto')
    expect(await screen.findByText('Octubre · 1 – 31 oct')).toBeInTheDocument()
    expect(await screen.findByText('Sueldo Gonzalo')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Período siguiente' }))

    expect(await screen.findByText('Noviembre · 1 – 30 nov')).toBeInTheDocument()
    expect(fakeRpc).toHaveBeenCalledWith('period_for', { p_space_id: 'p1', p_date: '2026-11-01' })
    await waitFor(() => expect(screen.queryByText('Sueldo Gonzalo')).not.toBeInTheDocument())
  })

  it('un ingreso que llegó antes del inicio muestra la nota de anticipación', async () => {
    fake.incomes = [
      income({ status: 'confirmed', received_amount: 1_400_000, received_on: '2026-09-30' }),
    ]
    renderApp('/presupuesto')

    expect(
      await screen.findByText(/Llegó en los últimos días de septiembre, así que financia octubre/),
    ).toBeInTheDocument()
    expect(screen.getByText('Confirmado')).toBeInTheDocument()
  })

  it('en el Hogar son aportes y se elige de quién', async () => {
    const user = userEvent.setup()
    fake.spaces = [personalSpace(), household()]
    fake.members = {
      h1: [
        { user_id: 'u1', display_name: 'Gonzalo Gaete', avatar_url: null, role: 'owner' },
        { user_id: 'u2', display_name: 'Ayleen', avatar_url: null, role: 'member' },
      ],
    }
    localStorage.setItem('financia.activeSpace.u1', 'h1')
    renderApp('/presupuesto')

    expect(
      await screen.findByRole('heading', { name: 'Aportes que financian octubre' }),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Agregar aporte' }))
    expect(within(dialog()).getByLabelText('Etiqueta')).toHaveValue('Aporte')
    await within(dialog()).findByRole('option', { name: 'Ayleen' })
    await user.selectOptions(within(dialog()).getByLabelText('De'), 'u2')
    await user.type(within(dialog()).getByLabelText('Monto esperado'), '600000')
    await user.click(within(dialog()).getByRole('button', { name: 'Guardar' }))

    await waitFor(() =>
      expect(fakeRpc).toHaveBeenCalledWith('upsert_income', {
        p_period_id: periodId('h1'),
        p_user_id: 'u2',
        p_label: 'Aporte',
        p_expected_amount: 600_000,
      }),
    )
  })

  it('confirmar llegada exige un monto mayor que 0', async () => {
    const user = userEvent.setup()
    fake.incomes = [income({ expected_amount: 0 })]
    renderApp('/presupuesto')

    await user.click(
      await screen.findByRole('button', { name: 'Confirmar llegada de Sueldo Gonzalo' }),
    )
    await user.click(within(dialog()).getByRole('button', { name: 'Confirmar' }))
    expect(await within(dialog()).findByText('Escribe un monto.')).toBeInTheDocument()

    await user.type(within(dialog()).getByLabelText('Monto recibido'), '0')
    await user.click(within(dialog()).getByRole('button', { name: 'Confirmar' }))
    expect(await within(dialog()).findByText('El monto debe ser mayor que 0.')).toBeInTheDocument()
    expect(fakeRpc).not.toHaveBeenCalledWith('confirm_income', expect.anything())
  })
})
