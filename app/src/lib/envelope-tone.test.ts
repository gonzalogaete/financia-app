import { envelopeTone } from './envelope-tone'

describe('envelopeTone', () => {
  it('es estable para el mismo sobre, gris sin sobre y reparte varios tonos', () => {
    const id = '11111111-1111-4111-8111-111111111111'
    expect(envelopeTone(id)).toBe(envelopeTone(id))
    expect(envelopeTone(null)).toBe('gray')
    const ids = Array.from(
      { length: 30 },
      (_, i) => `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`,
    )
    const tones = new Set(ids.map(envelopeTone))
    expect(tones.size).toBeGreaterThanOrEqual(6)
    expect(tones.has('gray')).toBe(false)
  })
})
