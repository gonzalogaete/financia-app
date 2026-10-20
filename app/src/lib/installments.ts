import { addMonths, type Month } from './month'

/** Rango de cuotas que acepta la base. */
export const MIN_INSTALLMENTS = 2
export const MAX_INSTALLMENTS = 48

/**
 * Cuota k (1..n) de un total en n cuotas, igual que `public.installment_amount`: partes iguales y la
 * última absorbe el redondeo. Con interés el total ya es n × cuota y todas quedan iguales.
 */
export function installmentAmount(total: number, n: number, k: number): number {
  if (k < 1 || k > n) return 0
  const base = Math.trunc(total / n)
  return k < n ? base : total - base * (n - 1)
}

/**
 * Mes en que se factura la primera cuota, igual que `public.first_installment_month`: lo comprado
 * hasta el día de facturación entra en la de ese mes; después, en la del mes siguiente. Sin día de
 * facturación, el mes siguiente.
 */
export function firstInstallmentMonth(statementDay: number | null, date: string): Month {
  const month = date.slice(0, 7)
  if (statementDay == null) return addMonths(month, 1)
  const [year = 0, index = 1, day = 1] = date.split('-').map(Number)
  const lastDay = new Date(Date.UTC(year, index, 0)).getUTCDate()
  return day <= Math.min(statementDay, lastDay) ? month : addMonths(month, 1)
}

/** Número de la cuota que se factura en `month` (puede quedar fuera de 1..n). */
export function installmentNumber(from: Month, month: Month): number {
  const index = (m: Month) => {
    const [year = 0, value = 1] = m.split('-').map(Number)
    return year * 12 + value - 1
  }
  return index(month) - index(from) + 1
}
