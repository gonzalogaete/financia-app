import { describe, expect, it } from 'vitest'
import type { Goal } from './api'
import { projectionLines, targetText } from './projection'

const goal = (overrides: Partial<Goal> = {}): Goal => ({
  id: 'g1',
  name: 'Meta',
  currency: 'CLP',
  target_amount: null,
  target_date: null,
  monthly_amount: null,
  account_id: null,
  account_name: null,
  saved: 0,
  my_saved: 0,
  target_clp: null,
  progress: null,
  months_left: null,
  needed_monthly: null,
  months_to_goal: null,
  pace_monthly: null,
  months_at_pace: null,
  projected_at_date: null,
  created_at: '2026-10-01T00:00:00Z',
  ...overrides,
})

describe('projectionLines', () => {
  it('una meta cumplida solo felicita (en plural si es del Hogar)', () => {
    const done = goal({ target_amount: 100, target_clp: 100, saved: 120, months_to_goal: 0 })
    expect(projectionLines(done)).toEqual(['¡Llegaste a la meta!'])
    expect(projectionLines(done, true)).toEqual(['¡Llegaron a la meta!'])
  })

  it('con objetivo pero sin monto mensual ni historia, pide el monto', () => {
    const lines = projectionLines(goal({ target_amount: 1000000, target_clp: 1000000 }))
    expect(lines).toEqual(['Define cuánto destinas al mes para saber cuándo llegas.'])
  })

  it('en el mes de la fecha, dice cuánto falta en vez de una cuota', () => {
    const lines = projectionLines(
      goal({
        target_amount: 500000,
        target_clp: 500000,
        saved: 300000,
        target_date: '2026-10-31',
        months_left: 0,
        needed_monthly: 200000,
      }),
    )
    expect(lines).toEqual(['Para llegar este mes te faltan $200.000.'])
  })

  it('sin objetivo y con fecha, proyecta cuánto tendrán (Hogar)', () => {
    const lines = projectionLines(
      goal({ target_date: '2027-03-15', months_left: 5, projected_at_date: 1250000 }),
      true,
    )
    expect(lines).toEqual(['A este ritmo, para marzo de 2027 tendrán $1.250.000.'])
  })
})

describe('targetText', () => {
  it('en UF muestra también el equivalente en pesos, si hay UF del día', () => {
    expect(targetText(goal({ currency: 'UF', target_amount: 1200.5, target_clp: 49000000 }))).toBe(
      '1.200,50 UF (≈ $49.000.000)',
    )
    expect(targetText(goal({ currency: 'UF', target_amount: 1200, target_clp: null }))).toBe(
      '1.200,00 UF',
    )
  })
})
