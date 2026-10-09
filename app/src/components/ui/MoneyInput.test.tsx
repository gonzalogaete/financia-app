import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import type { Currency } from '@/lib/money'
import { MoneyInput } from './MoneyInput'

/** Envoltorio controlado: guarda el entero que entrega el campo, como lo hace el formulario. */
function Harness(props: {
  initial?: number | null
  currency?: Currency
  allowNegative?: boolean
  onValue?: (value: number | null) => void
}) {
  const [value, setValue] = useState<number | null>(props.initial ?? null)
  return (
    <>
      <MoneyInput
        aria-label="Monto"
        value={value}
        currency={props.currency ?? 'CLP'}
        allowNegative={props.allowNegative}
        onChange={(next) => {
          setValue(next)
          props.onValue?.(next)
        }}
      />
      <button type="button" onClick={() => setValue(null)}>
        Limpiar
      </button>
      <output>{value === null ? 'vacío' : String(value)}</output>
    </>
  )
}

const field = () => screen.getByLabelText<HTMLInputElement>('Monto')
const delivered = () => screen.getByRole('status').textContent

describe('MoneyInput', () => {
  it('formatea en vivo con puntos de miles y entrega el entero (CLP)', async () => {
    const user = userEvent.setup()
    render(<Harness />)

    await user.type(field(), '1500000')
    expect(field()).toHaveValue('1.500.000')
    expect(delivered()).toBe('1500000')
    expect(field()).toHaveAttribute('inputmode', 'decimal')
  })

  it('no pierde los ceros', async () => {
    const user = userEvent.setup()
    render(<Harness />)

    await user.type(field(), '100000')
    expect(field()).toHaveValue('100.000')
    expect(delivered()).toBe('100000')
  })

  it('USD: coma decimal con hasta 2 decimales, en centavos', async () => {
    const user = userEvent.setup()
    render(<Harness currency="USD" />)

    await user.type(field(), '1234,567')
    expect(field()).toHaveValue('1.234,56')
    expect(delivered()).toBe('123456')
  })

  it('acepta el signo menos solo si se permite', async () => {
    const user = userEvent.setup()
    const { unmount } = render(<Harness />)
    await user.type(field(), '-35000')
    expect(field()).toHaveValue('-35.000')
    expect(delivered()).toBe('-35000')
    unmount()

    render(<Harness allowNegative={false} />)
    await user.type(field(), '-35000')
    expect(field()).toHaveValue('35.000')
    expect(delivered()).toBe('35000')
  })

  it('el cursor no salta al final al escribir en medio', async () => {
    const user = userEvent.setup()
    render(<Harness initial={1500000} />)
    expect(field()).toHaveValue('1.500.000')

    await user.type(field(), '2', { initialSelectionStart: 1, initialSelectionEnd: 1 })
    expect(field()).toHaveValue('12.500.000')
    expect(field().selectionStart).toBe(2)
    expect(delivered()).toBe('12500000')
  })

  it('el cursor no salta al final al borrar en medio', async () => {
    const user = userEvent.setup()
    render(<Harness initial={1500000} />)

    await user.type(field(), '{Backspace}', { initialSelectionStart: 3, initialSelectionEnd: 3 })
    expect(field()).toHaveValue('100.000')
    expect(field().selectionStart).toBe(1)
    expect(delivered()).toBe('100000')
  })

  it.each([
    ['1500000', 'CLP', '1.500.000', '1500000'],
    ['1.500.000', 'CLP', '1.500.000', '1500000'],
    ['$ 250.000', 'CLP', '250.000', '250000'],
    ['1234.56', 'USD', '1.234,56', '123456'],
    ['1.234,5', 'USD', '1.234,50', '123450'],
  ] as const)(
    'al pegar "%s" (%s) muestra %s y entrega %s',
    async (pasted, currency, text, value) => {
      const user = userEvent.setup()
      render(<Harness currency={currency} />)

      await user.click(field())
      await user.paste(pasted)
      expect(field()).toHaveValue(text)
      expect(delivered()).toBe(value)
    },
  )

  it('pegar en medio de un monto lo formatea como si se hubiera escrito', async () => {
    const user = userEvent.setup()
    render(<Harness initial={1000} />)

    await user.click(field())
    field().setSelectionRange(1, 1)
    await user.paste('2.000')
    expect(field()).toHaveValue('12.000.000')
    expect(delivered()).toBe('12000000')
  })

  it('borrar todo entrega null; un cambio desde afuera se vuelve a formatear', async () => {
    const user = userEvent.setup()
    const onValue = vi.fn()
    render(<Harness initial={2500} onValue={onValue} />)

    await user.clear(field())
    expect(field()).toHaveValue('')
    expect(onValue).toHaveBeenLastCalledWith(null)

    await user.type(field(), '7')
    await user.click(screen.getByRole('button', { name: 'Limpiar' }))
    expect(field()).toHaveValue('')
    expect(delivered()).toBe('vacío')
  })
})
