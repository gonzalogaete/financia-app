import { CURRENCY_EXPONENT, type Currency } from './money'

/**
 * Convierte lo que escribe el usuario a un entero en unidad mínima, sin pasar por `float` (D-006).
 * Acepta la convención chilena: puntos de miles y coma decimal ("1.234.567", "1.234,56"), y
 * también el punto decimal si hay hasta `exponente` dígitos después ("12.5" en USD).
 * Devuelve `null` si el texto no es un monto válido para la moneda.
 */
export function parseMoneyInput(text: string, currency: Currency): number | null {
  const exponent = CURRENCY_EXPONENT[currency]
  let value = text.trim().replace(/\s|\$|US\$/g, '')
  if (value === '') return null

  let sign = ''
  if (value.startsWith('-')) {
    sign = '-'
    value = value.slice(1)
  }

  let integerPart: string
  let fractionPart = ''
  if (value.includes(',')) {
    const [int = '', frac = '', ...rest] = value.split(',')
    if (rest.length > 0) return null
    integerPart = int
    fractionPart = frac
  } else {
    const groups = value.split('.')
    const last = groups[groups.length - 1] ?? ''
    // "12.5" o "12.50" (USD): el punto es decimal. "1.500" o "1.500.000": puntos de miles.
    if (exponent > 0 && groups.length === 2 && last.length > 0 && last.length <= exponent) {
      integerPart = groups[0] ?? ''
      fractionPart = last
    } else {
      integerPart = value
    }
  }

  // Puntos de miles: grupos de 3 dígitos.
  if (integerPart.includes('.')) {
    if (!/^\d{1,3}(\.\d{3})+$/.test(integerPart)) return null
    integerPart = integerPart.replaceAll('.', '')
  }
  if (!/^\d+$/.test(integerPart)) return null
  if (fractionPart !== '' && !/^\d+$/.test(fractionPart)) return null
  if (fractionPart.length > exponent) return null

  const digits = integerPart + fractionPart.padEnd(exponent, '0')
  const minor = Number(sign + digits)
  return Number.isSafeInteger(minor) ? (Object.is(minor, -0) ? 0 : minor) : null
}

/** Monto en unidad mínima → texto editable ("1.500.000", "1.234,56"), sin símbolo. */
export function formatMoneyInput(amountMinor: number, currency: Currency): string {
  const exponent = CURRENCY_EXPONENT[currency]
  const sign = amountMinor < 0 ? '-' : ''
  const digits = String(Math.abs(amountMinor)).padStart(exponent + 1, '0')
  const integer = digits.slice(0, digits.length - exponent)
  const fraction = exponent > 0 ? digits.slice(-exponent) : ''
  const grouped = integer.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return sign + grouped + (fraction ? `,${fraction}` : '')
}
