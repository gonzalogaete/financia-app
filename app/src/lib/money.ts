/**
 * Dinero: siempre enteros en unidad mínima (D-006).
 * CLP exponente 0, USD 2, CLF (UF) 4 — igual que ISO 4217 y que la DB.
 */
export type Currency = 'CLP' | 'USD' | 'CLF'

export const CURRENCY_EXPONENT: Record<Currency, number> = { CLP: 0, USD: 2, CLF: 4 }

const DEFAULT_DISPLAY_DECIMALS: Record<Currency, number> = { CLP: 0, USD: 2, CLF: 2 }

export interface FormatMoneyOptions {
  /** Decimales a mostrar. Por defecto: CLP 0, USD 2, UF 2. */
  decimals?: number
}

/**
 * Formatea un monto en unidad mínima con convención chilena:
 * `$1.234.567`, `US$1.234,56`, `449,96 UF`.
 * La división a unidades mayores ocurre solo aquí, para mostrar; nunca para calcular.
 */
export function formatMoney(
  amountMinor: number,
  currency: Currency,
  options: FormatMoneyOptions = {},
): string {
  if (!Number.isSafeInteger(amountMinor)) {
    throw new RangeError(`Monto inválido (debe ser entero en unidad mínima): ${amountMinor}`)
  }
  const decimals = options.decimals ?? DEFAULT_DISPLAY_DECIMALS[currency]
  const major = Math.abs(amountMinor) / 10 ** CURRENCY_EXPONENT[currency]
  const number = new Intl.NumberFormat('es-CL', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
    useGrouping: 'always',
  }).format(major)
  const sign = amountMinor < 0 ? '-' : ''

  switch (currency) {
    case 'CLP':
      return `${sign}$${number}`
    case 'USD':
      return `${sign}US$${number}`
    case 'CLF':
      return `${sign}${number} UF`
  }
}
