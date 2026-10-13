import { describe, expect, it } from 'vitest'
import { addMonths, currentMonth, fullDateLabel, monthLabel } from './month'

describe('month', () => {
  it('addMonths cruza el año en ambos sentidos', () => {
    expect(addMonths('2026-12', 1)).toBe('2027-01')
    expect(addMonths('2027-01', -1)).toBe('2026-12')
    expect(addMonths('2026-10', -22)).toBe('2024-12')
  })

  it('currentMonth usa la hora de Chile, no UTC', () => {
    // 1 de noviembre 02:00 UTC = 31 de octubre 23:00 en Chile (UTC-3).
    expect(currentMonth(new Date('2026-11-01T02:00:00Z'))).toBe('2026-10')
  })

  it('monthLabel no se corre de mes por zona horaria', () => {
    expect(monthLabel('2026-01')).toBe('enero de 2026')
  })
})

describe('fullDateLabel', () => {
  it('incluye el año y no se corre de día por zona horaria', () => {
    expect(fullDateLabel('2027-03-01')).toBe('1 de marzo de 2027')
  })
})
