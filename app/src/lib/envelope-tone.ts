/**
 * Color de cada sobre: se deriva de su id, así es estable (no cambia al reordenar ni entre
 * pantallas) sin guardar nada. Gris queda para "Sin sobre" y "Otros".
 */
export type EnvelopeTone =
  | 'orange'
  | 'pink'
  | 'yellow'
  | 'blue'
  | 'green'
  | 'violet'
  | 'teal'
  | 'coral'
  | 'sky'
  | 'lime'
  | 'plum'
  | 'gray'

const TONES: EnvelopeTone[] = [
  'violet',
  'orange',
  'teal',
  'pink',
  'blue',
  'lime',
  'coral',
  'sky',
  'yellow',
  'plum',
  'green',
]

/** Clases literales (fondo suave + tinta) para que Tailwind las detecte al compilar. */
export const TONE_CLASSES: Record<EnvelopeTone, string> = {
  orange: 'bg-env-orange text-env-orange-ink',
  pink: 'bg-env-pink text-env-pink-ink',
  yellow: 'bg-env-yellow text-env-yellow-ink',
  blue: 'bg-env-blue text-env-blue-ink',
  green: 'bg-env-green text-env-green-ink',
  violet: 'bg-env-violet text-env-violet-ink',
  teal: 'bg-env-teal text-env-teal-ink',
  coral: 'bg-env-coral text-env-coral-ink',
  sky: 'bg-env-sky text-env-sky-ink',
  lime: 'bg-env-lime text-env-lime-ink',
  plum: 'bg-env-plum text-env-plum-ink',
  gray: 'bg-env-gray text-env-gray-ink',
}

/** Tono de un sobre (o gris si no tiene). */
export function envelopeTone(envelopeId: string | null | undefined): EnvelopeTone {
  if (!envelopeId) return 'gray'
  let hash = 0
  for (const char of envelopeId) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return TONES[hash % TONES.length] ?? 'violet'
}

/** Color de relleno para gráficos y barras (variable CSS). */
export const toneFill = (tone: EnvelopeTone) => `var(--chart-${tone})`
