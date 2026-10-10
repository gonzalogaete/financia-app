import type { EnvelopeTone } from '@/components/ui/CategoryIcon'
import type { IconName } from '@/components/ui/Icon'

/** Modelo de Sobres (sin dependencias de Supabase ni React, para probarlo directo). */

export type GroupKind = 'fixed' | 'variable' | 'savings'
export type PaceKind = 'linear' | 'front_loaded' | 'eventual'

/** Fila de `api.envelopes`. */
export interface Envelope {
  id: string
  space_id: string
  group_kind: string
  group_name: string | null
  name: string
  icon: string
  color: string
  pace_profile: string
  pace_share: number | null
  pace_days: number | null
  sort: number
  archived_at: string | null
}

/** Campos que reciben `api.create_envelope` y `api.update_envelope`. */
export interface EnvelopeFields {
  p_group_kind: GroupKind
  p_name: string
  p_icon: IconName
  p_color: EnvelopeTone
  p_pace_profile: PaceKind
  /** Solo con "Fuerte al inicio". */
  p_pace_share?: number
  p_pace_days?: number
}

/** Los tres grupos, en el orden de la maqueta (D-018). */
export const GROUPS: { kind: GroupKind; label: string; short: string }[] = [
  { kind: 'fixed', label: 'Obligatorios', short: 'Obligatorio' },
  { kind: 'variable', label: 'Día a día', short: 'Día a día' },
  { kind: 'savings', label: 'Ahorro y metas', short: 'Ahorro' },
]

export const PACES: { kind: PaceKind; label: string; hint: string }[] = [
  { kind: 'linear', label: 'Parejo', hint: 'Se gasta de a poco durante todo el mes.' },
  {
    kind: 'front_loaded',
    label: 'Fuerte al inicio',
    hint: 'Una parte se va en los primeros días (como la compra grande) y el resto, parejo.',
  },
  { kind: 'eventual', label: 'Eventual', hint: 'Sin ritmo: solo avisa si te pasas.' },
]

export const DEFAULT_PACE_SHARE = 0.4
export const DEFAULT_PACE_DAYS = 3

/** Íconos que ofrece la grilla: los de `Icon` que sirven para un sobre (sin los de navegación). */
export const ENVELOPE_ICONS: IconName[] = [
  'cart',
  'home',
  'bolt',
  'utensils',
  'car',
  'heart',
  'star',
  'play',
  'lock',
  'target',
  'wallet',
  'bank',
  'trend',
  'bell',
  'mail',
]

export const TONES: { tone: EnvelopeTone; label: string }[] = [
  { tone: 'orange', label: 'Naranjo' },
  { tone: 'pink', label: 'Rosado' },
  { tone: 'yellow', label: 'Amarillo' },
  { tone: 'blue', label: 'Azul' },
  { tone: 'green', label: 'Verde' },
  { tone: 'violet', label: 'Violeta' },
  { tone: 'gray', label: 'Gris' },
]

// Los 20 nombres de `Icon`, los mismos que acepta la API. El `Record` obliga a mantenerlos al día.
const ICON_NAMES: Record<IconName, true> = {
  cart: true,
  home: true,
  bolt: true,
  utensils: true,
  car: true,
  heart: true,
  star: true,
  play: true,
  lock: true,
  target: true,
  wallet: true,
  list: true,
  plus: true,
  check: true,
  trend: true,
  bell: true,
  mail: true,
  upload: true,
  bank: true,
  settings: true,
}

/** Ícono de la API → uno que el front sabe dibujar (si no, la billetera). */
export function envelopeIcon(icon: string): IconName {
  return Object.hasOwn(ICON_NAMES, icon) ? (icon as IconName) : 'wallet'
}

/** Color de la API → uno de los 7 tonos (si no, violeta). */
export function envelopeTone(color: string): EnvelopeTone {
  return TONES.find((item) => item.tone === color)?.tone ?? 'violet'
}

export function groupKind(kind: string): GroupKind {
  return kind === 'fixed' || kind === 'savings' ? kind : 'variable'
}

export function paceKind(profile: string): PaceKind {
  return profile === 'front_loaded' || profile === 'eventual' ? profile : 'linear'
}

const percent = new Intl.NumberFormat('es-CL', { style: 'percent', maximumFractionDigits: 1 })

/**
 * Texto del ritmo para la lista: "parejo", "fuerte al inicio · 40% en 3 días" o "eventual".
 * Solo Día a día tiene ritmo; en los otros grupos devuelve `undefined`.
 */
export function paceLabel(envelope: Envelope): string | undefined {
  if (groupKind(envelope.group_kind) !== 'variable') return undefined
  switch (envelope.pace_profile) {
    case 'front_loaded': {
      const share = percent.format(envelope.pace_share ?? DEFAULT_PACE_SHARE).replace(/\s/g, '')
      const days = envelope.pace_days ?? DEFAULT_PACE_DAYS
      return `fuerte al inicio · ${share} en ${days} ${days === 1 ? 'día' : 'días'}`
    }
    case 'eventual':
      return 'eventual'
    case 'learned':
      return 'aprendido'
    default:
      return 'parejo'
  }
}

/** Sobres agrupados en las tres secciones, cada una en el orden de la API. */
export function groupEnvelopes(envelopes: Envelope[]) {
  return GROUPS.map((group) => ({
    ...group,
    envelopes: envelopes.filter((envelope) => groupKind(envelope.group_kind) === group.kind),
  }))
}
