import { DEFAULT_FRONT_LOADED, envelopeState, expectedFraction } from './pace'

// Casos tomados de la maqueta v1 (octubre, día 7 de 31) — design/maqueta-v1/Main.dc.html
const DAY = 7
const DAYS = 31

describe('expectedFraction', () => {
  it('lineal: día 7 de 31 ≈ 22,6%', () => {
    expect(expectedFraction({ kind: 'linear' }, DAY, DAYS)).toBeCloseTo(0.2258, 4)
  })

  it('fuerte al inicio (40% en 3 días): día 7 ≈ 48,6%', () => {
    expect(expectedFraction(DEFAULT_FRONT_LOADED, DAY, DAYS)).toBeCloseTo(0.4857, 4)
  })

  it('fuerte al inicio: dentro de los primeros días crece hasta el 40%', () => {
    expect(expectedFraction(DEFAULT_FRONT_LOADED, 3, DAYS)).toBeCloseTo(0.4, 6)
    expect(expectedFraction(DEFAULT_FRONT_LOADED, 1, DAYS)).toBeCloseTo(0.1333, 4)
  })

  it('llega a 100% el último día y no se pasa', () => {
    expect(expectedFraction(DEFAULT_FRONT_LOADED, DAYS, DAYS)).toBeCloseTo(1, 6)
    expect(expectedFraction({ kind: 'linear' }, 40, DAYS)).toBe(1)
  })

  it('eventual no tiene ritmo', () => {
    expect(expectedFraction({ kind: 'eventual' }, DAY, DAYS)).toBeNull()
  })
})

describe('envelopeState', () => {
  const linear = expectedFraction({ kind: 'linear' }, DAY, DAYS)
  const front = expectedFraction(DEFAULT_FRONT_LOADED, DAY, DAYS)

  it.each([
    ['Supermercado (fuerte al inicio, 42%)', 178300, 420000, front, 'ok'],
    ['Comida fuera (parejo, 35%)', 41500, 120000, linear, 'warn'],
    ['Ocio (parejo, 31%)', 31000, 100000, linear, 'warn'],
    ['Transporte (parejo, 21%)', 29800, 140000, linear, 'ok'],
    ['Salud (eventual, 13%)', 12000, 90000, null, 'ok'],
    ['Suscripciones (excedido)', 38990, 35000, null, 'over'],
    ['Justo en el asignado', 35000, 35000, linear, 'warn'],
    ['Sin asignado y con gasto', 1000, 0, linear, 'over'],
    ['Sin asignado y sin gasto', 0, 0, linear, 'ok'],
  ] as const)('%s → %s', (_name, spent, budget, expected, state) => {
    expect(envelopeState(spent, budget, expected)).toBe(state)
  })
})
