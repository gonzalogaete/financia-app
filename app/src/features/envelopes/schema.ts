import { z } from 'zod'
import type { EnvelopeTone } from '@/components/ui/CategoryIcon'
import type { IconName } from '@/components/ui/Icon'
import {
  DEFAULT_PACE_DAYS,
  DEFAULT_PACE_SHARE,
  envelopeIcon,
  envelopeTone,
  groupKind,
  paceKind,
  type Envelope,
  type EnvelopeFields,
  type GroupKind,
} from './model'

const whole = (value: string) => (/^\d{1,3}$/.test(value.trim()) ? Number(value) : NaN)

/**
 * Mismas reglas que la API (financia-api#12): nombre de 1–40 caracteres; el ritmo solo cuenta en
 * Día a día; "Fuerte al inicio" con un porcentaje entero de 1 a 99 (la API recibe 0,01–0,99) y
 * de 1 a 27 días. En los otros grupos el ritmo no se valida y se envía como `eventual`.
 */
export const envelopeFormSchema = z
  .object({
    group: z.enum(['fixed', 'variable', 'savings']),
    name: z
      .string()
      .trim()
      .min(1, 'Escribe un nombre para el sobre.')
      .max(40, 'El nombre puede tener hasta 40 caracteres.'),
    icon: z.string(),
    color: z.string(),
    pace: z.enum(['linear', 'front_loaded', 'eventual']),
    sharePct: z.string(),
    days: z.string(),
  })
  .superRefine((values, ctx) => {
    if (values.group !== 'variable' || values.pace !== 'front_loaded') return
    const share = whole(values.sharePct)
    if (!(share >= 1 && share <= 99)) {
      ctx.addIssue({
        code: 'custom',
        path: ['sharePct'],
        message: 'Usa un porcentaje entre 1 y 99.',
      })
    }
    const days = whole(values.days)
    if (!(days >= 1 && days <= 27)) {
      ctx.addIssue({ code: 'custom', path: ['days'], message: 'Usa entre 1 y 27 días.' })
    }
  })

export type EnvelopeFormValues = z.input<typeof envelopeFormSchema>

const defaultSharePct = String(Math.round(DEFAULT_PACE_SHARE * 100))

export function emptyEnvelopeForm(group: GroupKind = 'variable'): EnvelopeFormValues {
  return {
    group,
    name: '',
    icon: 'wallet',
    color: 'violet',
    pace: 'linear',
    sharePct: defaultSharePct,
    days: String(DEFAULT_PACE_DAYS),
  }
}

/** Sobre existente → valores del formulario de edición. */
export function envelopeToForm(envelope: Envelope): EnvelopeFormValues {
  return {
    group: groupKind(envelope.group_kind),
    name: envelope.name,
    icon: envelopeIcon(envelope.icon),
    color: envelopeTone(envelope.color),
    pace: paceKind(envelope.pace_profile),
    sharePct:
      envelope.pace_share === null
        ? defaultSharePct
        : String(Math.round(envelope.pace_share * 100)),
    days: String(envelope.pace_days ?? DEFAULT_PACE_DAYS),
  }
}

/**
 * Valores ya validados → argumentos de la API. Fuera de Día a día el ritmo va como `eventual`; el
 * porcentaje y los días solo viajan con "Fuerte al inicio".
 */
export function toEnvelopeFields(values: EnvelopeFormValues): EnvelopeFields {
  const pace = values.group === 'variable' ? values.pace : 'eventual'
  const fields: EnvelopeFields = {
    p_group_kind: values.group,
    p_name: values.name.trim(),
    p_icon: values.icon as IconName,
    p_color: values.color as EnvelopeTone,
    p_pace_profile: pace,
  }
  if (pace === 'front_loaded') {
    fields.p_pace_share = whole(values.sharePct) / 100
    fields.p_pace_days = whole(values.days)
  }
  return fields
}
