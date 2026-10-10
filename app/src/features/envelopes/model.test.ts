import { envelope } from '@/test/fake-supabase'
import { envelopeIcon, envelopeTone, paceLabel } from './model'
import { emptyEnvelopeForm, envelopeFormSchema, toEnvelopeFields } from './schema'

// fake-supabase solo aporta la fábrica de filas; no se usa el cliente.

describe('paceLabel', () => {
  it('describe el ritmo solo en Día a día', () => {
    expect(paceLabel(envelope({ pace_profile: 'linear' }))).toBe('parejo')
    expect(paceLabel(envelope({ pace_profile: 'eventual' }))).toBe('eventual')
    expect(
      paceLabel(envelope({ pace_profile: 'front_loaded', pace_share: 0.4, pace_days: 3 })),
    ).toBe('fuerte al inicio · 40% en 3 días')
    expect(
      paceLabel(envelope({ pace_profile: 'front_loaded', pace_share: 0.125, pace_days: 1 })),
    ).toBe('fuerte al inicio · 12,5% en 1 día')
    expect(paceLabel(envelope({ group_kind: 'fixed', pace_profile: 'front_loaded' }))).toBe(
      undefined,
    )
  })
})

it('un ícono o color desconocido de la API cae en billetera y violeta', () => {
  expect(envelopeIcon('rocket')).toBe('wallet')
  expect(envelopeIcon('toString')).toBe('wallet')
  expect(envelopeIcon('settings')).toBe('settings')
  expect(envelopeTone('fucsia')).toBe('violet')
})

describe('formulario de sobre', () => {
  const frontLoaded = (sharePct: string, days: string) => ({
    ...emptyEnvelopeForm(),
    name: 'Supermercado',
    pace: 'front_loaded' as const,
    sharePct,
    days,
  })

  it('rechaza parámetros de "Fuerte al inicio" fuera de rango', () => {
    for (const [share, days, path] of [
      ['0', '3', 'sharePct'],
      ['100', '3', 'sharePct'],
      ['4,5', '3', 'sharePct'],
      ['', '3', 'sharePct'],
      ['40', '0', 'days'],
      ['40', '28', 'days'],
    ]) {
      const result = envelopeFormSchema.safeParse(frontLoaded(share!, days!))
      expect(result.error?.issues.map((issue) => issue.path[0])).toEqual([path])
    }
  })

  it('fuera de Día a día ignora el ritmo y lo envía como eventual sin parámetros', () => {
    const values = { ...frontLoaded('0', '99'), group: 'fixed' as const }
    expect(envelopeFormSchema.safeParse(values).success).toBe(true)
    const fields = toEnvelopeFields(values)
    expect(fields).toMatchObject({ p_group_kind: 'fixed', p_pace_profile: 'eventual' })
    expect(fields).not.toHaveProperty('p_pace_share')
    expect(fields).not.toHaveProperty('p_pace_days')
  })

  it('convierte el porcentaje a fracción y solo envía parámetros con "Fuerte al inicio"', () => {
    expect(toEnvelopeFields(frontLoaded(' 40', '3 '))).toMatchObject({
      p_pace_profile: 'front_loaded',
      p_pace_share: 0.4,
      p_pace_days: 3,
    })
    const linear = toEnvelopeFields({ ...frontLoaded('40', '3'), pace: 'linear' })
    expect(linear.p_pace_profile).toBe('linear')
    expect(linear).not.toHaveProperty('p_pace_share')
    expect(linear).not.toHaveProperty('p_pace_days')
  })
})
