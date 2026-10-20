import { describe, expect, it } from 'vitest'
import type { Installment } from '@/features/transactions/api'
import { installmentForecast } from './forecast'

const plan = (total: number, installments: number, from: string) =>
  ({ total, installments, installments_from: from }) as Installment

describe('cuotas de los próximos meses (Finan-043)', () => {
  it('suma cada compra solo en sus meses: una termina a mitad y otra parte después', () => {
    const forecast = installmentForecast(
      [plan(300000, 3, '2026-09'), plan(100001, 3, '2026-12')],
      '2026-10',
      5,
    )
    expect(forecast).toEqual([
      { month: '2026-10', amount: 100000 },
      { month: '2026-11', amount: 100000 },
      { month: '2026-12', amount: 33333 },
      { month: '2027-01', amount: 33333 },
      { month: '2027-02', amount: 33335 },
    ])
  })
})
