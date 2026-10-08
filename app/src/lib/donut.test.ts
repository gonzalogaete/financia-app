import { buildConicGradient, percentLabel } from './donut'

// Distribución de octubre de la maqueta v1: suma $3.250.000
const october = [
  { label: 'Obligatorio pagado', amount: 749200, color: 'a' },
  { label: 'Obligatorio por pagar', amount: 115800, color: 'b' },
  { label: 'Ahorro y metas', amount: 1350000, color: 'c' },
  { label: 'Personales', amount: 165000, color: 'd' },
  { label: 'Gastado día a día', amount: 296590, color: 'e' },
  { label: 'Libre', amount: 573410, color: 'f' },
]

describe('buildConicGradient', () => {
  it('reparte los segmentos de forma contigua y termina en 100%', () => {
    const g = buildConicGradient(october)
    expect(g.startsWith('conic-gradient(a 0.00% 23.05%, b 23.05% 26.62%')).toBe(true)
    expect(g.endsWith('f 82.36% 100.00%)')).toBe(true)
  })

  it('con total 0 dibuja un anillo vacío', () => {
    expect(buildConicGradient([])).toContain('var(--color-line)')
  })
})

describe('percentLabel', () => {
  it('formatea con coma decimal', () => {
    expect(percentLabel(573410, 3250000)).toBe('17,6%')
    expect(percentLabel(1, 0)).toBe('0%')
  })
})
