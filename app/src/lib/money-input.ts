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
    // "12.5" o "12.50" (USD): el punto es decimal. "1.500" o "1.500.000": puntos de miles. Un
    // grupo de 3 dígitos siempre es de miles, aunque la moneda admita más decimales: "1.200" en
    // UF son mil doscientas, no 1,2.
    if (
      exponent > 0 &&
      groups.length === 2 &&
      last.length > 0 &&
      last.length <= exponent &&
      last.length !== 3
    ) {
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

export interface MoneyTypingResult {
  /** Texto formateado: "-1.234.567" o "1.234,56". */
  text: string
  /** Posición del cursor en `text`, equivalente a la que tenía en lo escrito. */
  caret: number
}

/** Hasta 13 dígitos enteros: con 2 decimales sigue siendo un entero seguro (< 2^53). */
const MAX_INTEGER_DIGITS = 13

/**
 * Formatea en vivo lo que hay en el campo mientras se escribe: puntos de miles, coma decimal
 * (solo si la moneda tiene decimales, hasta su exponente) y el signo menos al inicio. Ignora
 * cualquier otro carácter, incluidos los puntos (los pone de nuevo donde corresponden). Un monto
 * pegado entero se interpreta aparte, con `parseMoneyInput` (ahí "1234.56" sí es decimal).
 *
 * El cursor se conserva contando los caracteres "con significado" (dígitos, coma y menos) que
 * quedan antes de él, así no salta al final al escribir o borrar en medio.
 */
export function formatMoneyTyping(
  raw: string,
  caret: number,
  currency: Currency,
  allowNegative = true,
): MoneyTypingResult {
  const exponent = CURRENCY_EXPONENT[currency]
  let negative = false
  let hasSeparator = false
  let separatorBefore = false
  const integer: { digit: string; before: boolean }[] = []
  let fraction = ''
  let significantBefore = 0

  for (let i = 0; i < raw.length; i++) {
    const char = raw[i] ?? ''
    const before = i < caret
    if (/\d/.test(char)) {
      if (hasSeparator) {
        if (fraction.length < exponent) {
          fraction += char
          if (before) significantBefore++
        }
      } else {
        integer.push({ digit: char, before })
        if (before) significantBefore++
      }
    } else if (char === '-') {
      if (allowNegative && !negative) {
        negative = true
        if (before) significantBefore++
      }
    } else if (char === ',' && exponent > 0 && !hasSeparator) {
      // Coma decimal (convención chilena; el teclado decimal del iPhone en es-CL la usa). Los
      // puntos siempre son de miles: se descartan y se vuelven a poner.
      hasSeparator = true
      separatorBefore = before
      if (before) significantBefore++
    }
  }

  // Sin ceros a la izquierda ("007" → "7"), salvo el cero de "0" o "0,5".
  while (integer.length > 1 && integer[0]?.digit === '0') {
    if (integer.shift()?.before) significantBefore--
  }
  if (integer.length > MAX_INTEGER_DIGITS) integer.length = MAX_INTEGER_DIGITS
  let integerDigits = integer.map((item) => item.digit).join('')
  if (integerDigits === '' && hasSeparator) {
    integerDigits = '0'
    if (separatorBefore) significantBefore++ // el "0" que se agrega va antes de la coma
  }

  const grouped = integerDigits.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  const text = (negative ? '-' : '') + grouped + (hasSeparator ? `,${fraction}` : '')

  let position = 0
  let seen = 0
  while (position < text.length && seen < significantBefore) {
    if (text[position] !== '.') seen++
    position++
  }
  return { text, caret: position }
}

/** Convierte un monto entre monedas manteniendo los dígitos visibles (CLP 1.500 ↔ USD 1.500,00). */
export function rescaleMinor(amountMinor: number, from: Currency, to: Currency): number {
  const diff = CURRENCY_EXPONENT[to] - CURRENCY_EXPONENT[from]
  if (diff >= 0) return amountMinor * 10 ** diff
  const factor = 10 ** -diff
  return (amountMinor - (amountMinor % factor)) / factor
}
