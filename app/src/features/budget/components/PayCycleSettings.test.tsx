import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { fakeRpc, fakeSession, household, personalSpace, resetFake } from '@/test/fake-supabase'
import { renderApp } from '@/test/render-app'

vi.mock('@/lib/supabase', () => import('@/test/fake-supabase'))

beforeEach(() => {
  sessionStorage.clear()
  localStorage.clear()
})

it('un miembro no ve el ciclo; "Último día hábil" guarda la regla sin día', async () => {
  resetFake({
    session: fakeSession(),
    spaces: [personalSpace(), household({ role: 'member' })],
  })
  localStorage.setItem('financia.activeSpace.u1', 'h1')
  const user = userEvent.setup()
  renderApp('/ajustes')

  const form = await screen.findByRole('form', { name: 'Mi regla de pago' })
  expect(screen.queryByRole('form', { name: 'Ciclo del presupuesto' })).not.toBeInTheDocument()

  await user.type(screen.getByLabelText('Día del mes'), '15')
  await user.selectOptions(screen.getByLabelText('Cuándo me pagan'), 'last_business_day')
  expect(screen.queryByLabelText('Día del mes')).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Guardar día de pago' }))

  await waitFor(() =>
    expect(fakeRpc).toHaveBeenCalledWith('set_pay_rule', {
      p_space_id: 'h1',
      p_rule: 'last_business_day',
      p_day: null,
      p_label: 'Aporte',
      p_expected_amount: 0,
    }),
  )
  expect(form).toHaveTextContent('Próximo pago esperado: 30 oct')
})
