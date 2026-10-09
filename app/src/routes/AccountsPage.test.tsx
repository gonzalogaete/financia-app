import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  account,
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
const lastCall = (fn: string) =>
  fakeRpc.mock.calls.filter(([name]) => name === fn).at(-1)?.[1] as Record<string, unknown>

beforeEach(() => {
  resetFake({ session: fakeSession() })
  sessionStorage.clear()
  localStorage.clear()
})

async function openNewAccount(user: ReturnType<typeof userEvent.setup>) {
  await user.click((await screen.findAllByRole('button', { name: /Agregar cuenta/ }))[0]!)
  return within(dialog())
}

describe('Cuentas: lista', () => {
  it('estado vacío con "Agregar cuenta"', async () => {
    renderApp('/cuentas')

    expect(await screen.findByText('Aún no tienes cuentas')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Agregar cuenta' })).toBeInTheDocument()
    expect(lastCall('accounts')).toEqual({ p_space_id: 'p1', p_include_archived: false })
  })

  it('en Personal, lista simple con institución, nombre, tipo y moneda', async () => {
    fake.accounts = [
      account(),
      account({ id: 'a2', name: 'Visa', type: 'credit', institution_name: 'Bci', currency: 'USD' }),
    ]
    renderApp('/cuentas')

    const list = await screen.findByRole('region', { name: 'Tus cuentas' })
    expect(within(list).getByText('CuentaRUT')).toBeInTheDocument()
    expect(within(list).getByText('BancoEstado · Débito · CLP')).toBeInTheDocument()
    expect(within(list).getByText('Bci · Crédito · USD')).toBeInTheDocument()
  })

  it('en Hogar, agrupa por titular: tú, los demás y "Conjunta"', async () => {
    resetFake({ session: fakeSession(), spaces: [personalSpace(), household()] })
    localStorage.setItem('financia.activeSpace.u1', 'h1')
    fake.accounts = [
      account({ id: 'j', space_id: 'h1', name: 'Cuenta casa', owner_id: null, owner_name: null }),
      account({
        id: 'a',
        space_id: 'h1',
        name: 'Cuenta Ayleen',
        owner_id: 'u2',
        owner_name: 'Ayleen Pérez',
      }),
      account({ id: 'g', space_id: 'h1', name: 'Cuenta Gonzalo' }),
      account({ id: 'p', space_id: 'p1', name: 'Solo personal' }),
    ]
    renderApp('/cuentas')

    await screen.findByText('Cuenta casa')
    const headings = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
    expect(headings).toEqual(['Gonzalo', 'Ayleen', 'Conjunta'])
    expect(screen.queryByText('Solo personal')).not.toBeInTheDocument()
  })

  it('cambia con el espacio activo', async () => {
    resetFake({ session: fakeSession(), spaces: [personalSpace(), household()] })
    fake.accounts = [
      account({ id: 'p', space_id: 'p1', name: 'Solo personal' }),
      account({ id: 'h', space_id: 'h1', name: 'Cuenta casa', owner_id: null, owner_name: null }),
    ]
    const user = userEvent.setup()
    renderApp('/cuentas')

    expect(await screen.findByText('Solo personal')).toBeInTheDocument()
    const [switcher] = screen.getAllByRole('group', { name: 'Espacio' })
    await user.click(within(switcher!).getByRole('button', { name: 'Hogar' }))

    expect(await screen.findByText('Cuenta casa')).toBeInTheDocument()
    expect(screen.queryByText('Solo personal')).not.toBeInTheDocument()
  })

  it('en el celular se llega desde Ajustes', async () => {
    const user = userEvent.setup()
    const { router } = renderApp('/ajustes')

    await screen.findByRole('heading', { name: 'Ajustes' })
    await user.click(within(screen.getByRole('main')).getByRole('link', { name: 'Cuentas' }))
    expect(await screen.findByRole('heading', { name: 'Cuentas', level: 1 })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/cuentas')
  })
})

describe('Cuentas: formulario', () => {
  it('crea una cuenta en Personal buscando la institución', async () => {
    const user = userEvent.setup()
    renderApp('/cuentas')
    const form = await openNewAccount(user)

    await user.type(form.getByRole('searchbox', { name: 'Buscar institución' }), 'coopeuch')
    expect(form.queryByRole('radio', { name: 'BancoEstado' })).not.toBeInTheDocument()
    await user.click(form.getByRole('radio', { name: 'Coopeuch' }))
    await user.type(form.getByLabelText('Nombre'), 'Cuenta vista')
    await user.type(form.getByLabelText('Saldo inicial (opcional)'), '150.000')
    expect(form.queryByLabelText('Titular')).not.toBeInTheDocument()
    await user.click(form.getByRole('button', { name: 'Agregar cuenta' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(lastCall('create_account')).toEqual({
      p_space_id: 'p1',
      p_type: 'debit',
      p_name: 'Cuenta vista',
      p_institution_id: 'coopeuch',
      p_currency: 'CLP',
      p_initial_balance: 150000,
    })
    expect(await screen.findByText('Coopeuch · Débito · CLP')).toBeInTheDocument()
  })

  it('el buscador encuentra MACH e Itaú (sin tilde); "Otra" permite un nombre libre', async () => {
    const user = userEvent.setup()
    renderApp('/cuentas')
    const form = await openNewAccount(user)
    const search = form.getByRole('searchbox', { name: 'Buscar institución' })

    await user.type(search, 'mach')
    expect(form.getByRole('radio', { name: 'MACH' })).toBeInTheDocument()
    expect(form.getByRole('group', { name: 'Prepago y billeteras' })).toBeInTheDocument()
    await user.clear(search)
    await user.type(search, 'itau')
    expect(form.getByRole('radio', { name: 'Itaú' })).toBeInTheDocument()
    await user.clear(search)
    await user.type(search, 'caja los andes')
    expect(form.getByText(/No encontramos/)).toBeInTheDocument()

    await user.click(form.getByRole('radio', { name: 'Otra (escribir el nombre)' }))
    await user.type(form.getByLabelText('Nombre'), 'Ahorro')
    await user.click(form.getByRole('button', { name: 'Agregar cuenta' }))
    expect(await form.findByText('Escribe el nombre de la institución.')).toBeInTheDocument()

    await user.type(form.getByLabelText('Nombre de la institución'), 'Caja Los Andes')
    await user.click(form.getByRole('button', { name: 'Ahorro' }))
    await user.click(form.getByRole('button', { name: 'Agregar cuenta' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(lastCall('create_account')).toMatchObject({
      p_type: 'savings',
      p_institution_name: 'Caja Los Andes',
    })
    expect(lastCall('create_account')).not.toHaveProperty('p_institution_id')
  })

  it('los campos de crédito aparecen solo con crédito; los días son obligatorios y el cupo no', async () => {
    const user = userEvent.setup()
    renderApp('/cuentas')
    const form = await openNewAccount(user)
    expect(form.queryByLabelText('Cupo (opcional)')).not.toBeInTheDocument()

    await user.click(form.getByRole('radio', { name: 'Bci' }))
    await user.type(form.getByLabelText('Nombre'), 'Visa')
    await user.click(form.getByRole('button', { name: 'Crédito' }))
    expect(form.getByLabelText('Cupo (opcional)')).toBeInTheDocument()
    expect(form.getByLabelText('Día de facturación')).toBeInTheDocument()
    expect(form.getByLabelText('Día de pago')).toBeInTheDocument()

    await user.type(form.getByLabelText('Día de pago'), '32')
    await user.click(form.getByRole('button', { name: 'Agregar cuenta' }))
    expect(await form.findAllByText('Usa un día entre 1 y 31.')).toHaveLength(2)
    expect(form.getByLabelText('Cupo (opcional)')).not.toHaveAttribute('aria-invalid')
    expect(fakeRpc).not.toHaveBeenCalledWith('create_account', expect.anything())

    await user.click(form.getByRole('button', { name: 'USD' }))
    await user.type(form.getByLabelText('Cupo (opcional)'), '2.500,50')
    await user.type(form.getByLabelText('Día de facturación'), '25')
    await user.clear(form.getByLabelText('Día de pago'))
    await user.type(form.getByLabelText('Día de pago'), '5')
    await user.click(form.getByRole('button', { name: 'Agregar cuenta' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(lastCall('create_account')).toMatchObject({
      p_type: 'credit',
      p_currency: 'USD',
      p_credit_limit: 250050,
      p_statement_day: 25,
      p_due_day: 5,
    })
  })

  it('los montos se formatean al escribir y conservan los dígitos al cambiar de moneda', async () => {
    const user = userEvent.setup()
    renderApp('/cuentas')
    const form = await openNewAccount(user)

    await user.click(form.getByRole('radio', { name: 'Bci' }))
    await user.type(form.getByLabelText('Nombre'), 'Cuenta dólares')
    const balance = form.getByLabelText('Saldo inicial (opcional)')
    await user.type(balance, '1500')
    expect(balance).toHaveValue('1.500')
    await user.click(form.getByRole('button', { name: 'USD' }))
    expect(balance).toHaveValue('1.500,00')
    await user.click(form.getByRole('button', { name: 'Agregar cuenta' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(lastCall('create_account')).toMatchObject({
      p_currency: 'USD',
      p_initial_balance: 150000,
    })
  })

  it('si se vuelve a débito, no envía los campos de crédito', async () => {
    const user = userEvent.setup()
    renderApp('/cuentas')
    const form = await openNewAccount(user)

    await user.click(form.getByRole('radio', { name: 'Tenpo' }))
    await user.type(form.getByLabelText('Nombre'), 'Tenpo')
    await user.click(form.getByRole('button', { name: 'Crédito' }))
    await user.type(form.getByLabelText('Cupo (opcional)'), '100.000')
    await user.click(form.getByRole('button', { name: 'Débito' }))
    expect(form.queryByLabelText('Cupo (opcional)')).not.toBeInTheDocument()
    await user.click(form.getByRole('button', { name: 'Agregar cuenta' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(lastCall('create_account')).not.toHaveProperty('p_credit_limit')
  })

  it('en Hogar el titular sale de los miembros del espacio, más "Conjunta"', async () => {
    resetFake({ session: fakeSession(), spaces: [personalSpace(), household()] })
    localStorage.setItem('financia.activeSpace.u1', 'h1')
    fake.members = {
      h1: [
        { user_id: 'u1', display_name: 'Gonzalo Gaete', avatar_url: null, role: 'owner' },
        { user_id: 'u2', display_name: 'Ayleen Pérez', avatar_url: null, role: 'member' },
      ],
    }
    const user = userEvent.setup()
    renderApp('/cuentas')
    const form = await openNewAccount(user)

    const owner = await form.findByLabelText('Titular')
    expect(lastCall('space_members')).toEqual({ p_space_id: 'h1' })
    expect(
      within(owner)
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual(['Gonzalo (tú)', 'Ayleen', 'Conjunta'])
    expect(owner).toHaveValue('u1')
    await user.selectOptions(owner, 'Ayleen')
    await user.click(form.getByRole('radio', { name: 'Banco Santander' }))
    await user.type(form.getByLabelText('Nombre'), 'Cuenta Ayleen')
    await user.click(form.getByRole('button', { name: 'Agregar cuenta' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(lastCall('create_account')).toMatchObject({ p_space_id: 'h1', p_owner_id: 'u2' })
    expect(await screen.findByRole('heading', { name: 'Ayleen' })).toBeInTheDocument()

    const second = await openNewAccount(user)
    await user.selectOptions(await second.findByLabelText('Titular'), 'Conjunta')
    await user.click(second.getByRole('radio', { name: 'Banco Santander' }))
    await user.type(second.getByLabelText('Nombre'), 'Cuenta casa')
    await user.click(second.getByRole('button', { name: 'Agregar cuenta' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(lastCall('create_account')).not.toHaveProperty('p_owner_id')
    expect(await screen.findByRole('heading', { name: 'Conjunta' })).toBeInTheDocument()
  })

  it('en Personal no pide titular ni consulta los miembros', async () => {
    const user = userEvent.setup()
    renderApp('/cuentas')
    const form = await openNewAccount(user)

    expect(form.queryByLabelText('Titular')).not.toBeInTheDocument()
    expect(fakeRpc).not.toHaveBeenCalledWith('space_members', expect.anything())
  })

  it('efectivo no pide institución y acepta saldo inicial negativo', async () => {
    const user = userEvent.setup()
    renderApp('/cuentas')
    const form = await openNewAccount(user)

    await user.click(form.getByRole('button', { name: 'Efectivo' }))
    expect(form.queryByRole('searchbox', { name: 'Buscar institución' })).not.toBeInTheDocument()
    await user.type(form.getByLabelText('Nombre'), 'Billetera')
    await user.type(form.getByLabelText('Saldo inicial (opcional)'), '-35.000')
    await user.click(form.getByRole('button', { name: 'Agregar cuenta' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(lastCall('create_account')).toEqual({
      p_space_id: 'p1',
      p_type: 'cash',
      p_name: 'Billetera',
      p_currency: 'CLP',
      p_initial_balance: -35000,
    })
    expect(await screen.findByText('Efectivo · Efectivo · CLP')).toBeInTheDocument()
  })

  it('edita una cuenta con sus datos precargados', async () => {
    fake.accounts = [account({ initial_balance: 1500000 })]
    const user = userEvent.setup()
    renderApp('/cuentas')

    await user.click(await screen.findByRole('button', { name: 'Editar CuentaRUT' }))
    const form = within(dialog())
    expect(form.getByRole('radio', { name: 'BancoEstado' })).toBeChecked()
    expect(form.getByLabelText('Saldo inicial (opcional)')).toHaveValue('1.500.000')
    const name = form.getByLabelText('Nombre')
    expect(name).toHaveValue('CuentaRUT')

    await user.clear(name)
    await user.type(name, 'CuentaRUT Gonzalo')
    await user.click(form.getByRole('button', { name: 'Guardar cambios' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(lastCall('update_account')).toEqual({
      p_id: 'a1',
      p_type: 'debit',
      p_name: 'CuentaRUT Gonzalo',
      p_institution_id: 'bancoestado',
      p_currency: 'CLP',
      p_initial_balance: 1500000,
    })
    expect(await screen.findByText('CuentaRUT Gonzalo')).toBeInTheDocument()
  })

  it('muestra el error de validación de la API y oculta el texto técnico', async () => {
    fake.accounts = [account()]
    fake.accountError = { message: 'El nombre ya existe en este espacio', code: '22023' }
    const user = userEvent.setup()
    renderApp('/cuentas')

    await user.click(await screen.findByRole('button', { name: 'Editar CuentaRUT' }))
    await user.click(within(dialog()).getByRole('button', { name: 'Guardar cambios' }))
    expect(await within(dialog()).findByRole('alert')).toHaveTextContent(
      'El nombre ya existe en este espacio',
    )

    fake.accountError = { message: 'permission denied for table accounts', code: '42501' }
    await user.click(within(dialog()).getByRole('button', { name: 'Guardar cambios' }))
    await waitFor(() =>
      expect(within(dialog()).getByRole('alert')).toHaveTextContent(
        'No pudimos guardar la cuenta. Revisa los datos e inténtalo de nuevo.',
      ),
    )
    expect(within(dialog()).getByRole('alert')).not.toHaveTextContent('permission')
  })

  it('Cancelar y Escape cierran sin guardar', async () => {
    const user = userEvent.setup()
    renderApp('/cuentas')
    await openNewAccount(user)
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    const form = await openNewAccount(user)
    await user.click(form.getByRole('button', { name: 'Cancelar' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(fakeRpc).not.toHaveBeenCalledWith('create_account', expect.anything())
  })
})

describe('Cuentas: archivar', () => {
  it('archiva con confirmación y se puede desarchivar desde "Ver archivadas"', async () => {
    fake.accounts = [account(), account({ id: 'a2', name: 'Tenpo', institution_name: 'Tenpo' })]
    const user = userEvent.setup()
    renderApp('/cuentas')

    await user.click(await screen.findByRole('button', { name: 'Archivar CuentaRUT' }))
    expect(screen.getByRole('dialog', { name: '¿Archivar CuentaRUT?' })).toBeInTheDocument()
    await user.click(within(dialog()).getByRole('button', { name: 'Cancelar' }))
    expect(screen.getByText('CuentaRUT')).toBeInTheDocument()
    expect(fakeRpc).not.toHaveBeenCalledWith('set_account_archived', expect.anything())

    await user.click(screen.getByRole('button', { name: 'Archivar CuentaRUT' }))
    await user.click(within(dialog()).getByRole('button', { name: 'Archivar' }))
    await waitFor(() => expect(screen.queryByText('CuentaRUT')).not.toBeInTheDocument())
    expect(lastCall('set_account_archived')).toEqual({ p_id: 'a1', p_archived: true })

    await user.click(screen.getByRole('button', { name: 'Ver archivadas' }))
    const archived = await screen.findByRole('region', { name: 'Archivadas' })
    expect(within(archived).getByText('CuentaRUT')).toBeInTheDocument()
    expect(lastCall('accounts')).toEqual({ p_space_id: 'p1', p_include_archived: true })

    await user.click(within(archived).getByRole('button', { name: 'Desarchivar CuentaRUT' }))
    await waitFor(() =>
      expect(
        within(screen.getByRole('region', { name: 'Tus cuentas' })).getByText('CuentaRUT'),
      ).toBeInTheDocument(),
    )
    expect(lastCall('set_account_archived')).toEqual({ p_id: 'a1', p_archived: false })
    expect(
      within(screen.getByRole('region', { name: 'Archivadas' })).getByText(
        'No tienes cuentas archivadas.',
      ),
    ).toBeInTheDocument()
  })
})

describe('rutas heredadas', () => {
  it('/bienvenida redirige a Inicio', async () => {
    const { router } = renderApp('/bienvenida')

    expect(await screen.findByRole('heading', { name: 'Hola, Gonzalo' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/')
  })
})
