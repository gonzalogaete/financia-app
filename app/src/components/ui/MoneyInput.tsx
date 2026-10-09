import { useLayoutEffect, useRef, useState, type ComponentProps, type Ref } from 'react'
import { cn } from '@/lib/cn'
import type { Currency } from '@/lib/money'
import { formatMoneyInput, formatMoneyTyping, parseMoneyInput } from '@/lib/money-input'

export interface MoneyInputProps extends Omit<
  ComponentProps<'input'>,
  'value' | 'defaultValue' | 'onChange' | 'type' | 'inputMode' | 'ref'
> {
  /** Monto en unidad mínima (CLP en pesos, USD en centavos) o `null` si está vacío. */
  value: number | null
  onChange: (amountMinor: number | null) => void
  currency: Currency
  /** Permite el signo menos (por ejemplo, un saldo inicial negativo). */
  allowNegative?: boolean
  ref?: Ref<HTMLInputElement>
}

const toText = (value: number | null, currency: Currency) =>
  value === null ? '' : formatMoneyInput(value, currency)

/**
 * Campo de monto con formato chileno en vivo ("1.500.000", "US$ 1.234,56" sin el símbolo).
 * Entrega siempre un entero en unidad mínima, sin `float` (D-006). El cursor no salta al final
 * al escribir o borrar en medio, y al pegar acepta montos con o sin puntos ("1500000", "$1.500").
 */
export function MoneyInput({
  value,
  onChange,
  currency,
  allowNegative = true,
  className,
  onPaste,
  ref,
  ...props
}: MoneyInputProps) {
  // Texto visible + el valor y la moneda que representa. Si el padre cambia el valor (reset,
  // cambio de moneda), se vuelve a formatear desde el valor.
  const [state, setState] = useState(() => ({ text: toText(value, currency), value, currency }))
  if (state.value !== value || state.currency !== currency) {
    setState({ text: toText(value, currency), value, currency })
  }

  const input = useRef<HTMLInputElement | null>(null)
  const caret = useRef<number | null>(null)

  useLayoutEffect(() => {
    const element = input.current
    if (caret.current === null || !element || element !== document.activeElement) return
    element.setSelectionRange(caret.current, caret.current)
    caret.current = null
  })

  const commit = (text: string, nextCaret: number) => {
    const amount = parseMoneyInput(text, currency)
    const next = amount !== null && !allowNegative && amount < 0 ? null : amount
    caret.current = nextCaret
    setState({ text, value: next, currency })
    if (next !== value) onChange(next)
  }

  return (
    <input
      {...props}
      ref={(node) => {
        input.current = node
        if (typeof ref === 'function') ref(node)
        else if (ref) ref.current = node
      }}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      value={state.text}
      className={cn(
        'min-h-11 rounded-tile border border-line bg-surface px-3 text-base text-ink tabular-nums aria-invalid:border-over',
        'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent',
        className,
      )}
      onChange={(event) => {
        const { value: raw, selectionStart } = event.target
        const result = formatMoneyTyping(raw, selectionStart ?? raw.length, currency, allowNegative)
        commit(result.text, result.caret)
      }}
      onPaste={(event) => {
        onPaste?.(event)
        if (event.defaultPrevented) return
        const element = event.currentTarget
        const replacesAll =
          element.value === '' ||
          (element.selectionStart === 0 && element.selectionEnd === element.value.length)
        const amount = parseMoneyInput(event.clipboardData.getData('text'), currency)
        // Un monto completo pegado sobre todo el campo se interpreta entero ("1234.56" en USD);
        // si no, se deja que el navegador lo inserte y se formatea como si se hubiera escrito.
        if (!replacesAll || amount === null || (!allowNegative && amount < 0)) return
        event.preventDefault()
        const text = formatMoneyInput(amount, currency)
        commit(text, text.length)
      }}
    />
  )
}
