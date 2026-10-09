/**
 * Ritmo de gasto por sobre (D-018).
 * El "esperado" es la fracción del asignado que debería llevar gastada un sobre en el día `day`
 * de un período de `totalDays` días, según su perfil. Los obligatorios no tienen ritmo.
 */
export type PaceProfile =
  { kind: 'linear' } | { kind: 'front_loaded'; share: number; days: number } | { kind: 'eventual' }

export const DEFAULT_FRONT_LOADED: PaceProfile = { kind: 'front_loaded', share: 0.4, days: 3 }

/** Margen sobre el esperado antes de marcar "sobre el ritmo". */
export const PACE_TOLERANCE = 0.03

const clamp01 = (x: number) => Math.min(1, Math.max(0, x))

export function expectedFraction(
  profile: PaceProfile,
  day: number,
  totalDays: number,
): number | null {
  if (totalDays <= 0) throw new RangeError('totalDays debe ser positivo')
  switch (profile.kind) {
    case 'linear':
      return clamp01(day / totalDays)
    case 'front_loaded': {
      const { share, days } = profile
      if (day <= days) return clamp01((share * day) / days)
      return clamp01(share + ((1 - share) * (day - days)) / (totalDays - days))
    }
    case 'eventual':
      return null
  }
}

export type EnvelopeState = 'ok' | 'warn' | 'over'

export function envelopeState(
  spent: number,
  budget: number,
  expected: number | null,
  tolerance = PACE_TOLERANCE,
): EnvelopeState {
  if (budget <= 0) return spent > 0 ? 'over' : 'ok'
  if (spent > budget) return 'over'
  if (expected !== null && spent / budget > expected + tolerance) return 'warn'
  return 'ok'
}
