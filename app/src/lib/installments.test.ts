import { describe, expect, it } from 'vitest'
import { firstInstallmentMonth, installmentAmount, installmentNumber } from './installments'

describe('cuotas (Finan-038)', () => {
  it('reparte el total en partes iguales y la última absorbe el redondeo', () => {
    const cuotas = [1, 2, 3].map((k) => installmentAmount(100001, 3, k))
    expect(cuotas).toEqual([33333, 33333, 33335])
    expect(cuotas.reduce((a, b) => a + b, 0)).toBe(100001)
    expect(installmentAmount(100001, 3, 0)).toBe(0)
    expect(installmentAmount(100001, 3, 4)).toBe(0)
  })

  it('la primera cuota cae en el mes si se compró hasta el día de facturación; si no, en el siguiente', () => {
    expect(firstInstallmentMonth(20, '2026-10-20')).toBe('2026-10')
    expect(firstInstallmentMonth(20, '2026-10-21')).toBe('2026-11')
    expect(firstInstallmentMonth(null, '2026-10-05')).toBe('2026-11')
  })

  it('un día de facturación 31 cubre todo febrero, y diciembre pasa al año siguiente', () => {
    expect(firstInstallmentMonth(31, '2027-02-28')).toBe('2027-02')
    expect(firstInstallmentMonth(10, '2026-12-15')).toBe('2027-01')
    expect(installmentNumber('2026-11', '2027-02')).toBe(4)
  })
})
