import { useId } from 'react'
import { cn } from '@/lib/cn'

export interface AreaPoint {
  /** Valor en unidad mínima (CLP). */
  value: number
}

export interface AreaChartProps {
  points: AreaPoint[]
  /** Descripción para lectores de pantalla (el gráfico es una imagen). */
  label: string
  /** Color de la línea (CSS). El área usa el mismo color, translúcido. */
  color: string
  height?: number
  className?: string
}

const W = 300
const PAD = 6

/**
 * Área con línea: la forma de una serie (por ejemplo el saldo día a día). Escala de mínimo a
 * máximo de la serie; sin ejes, los valores clave van en texto alrededor del gráfico.
 */
export function AreaChart({ points, label, color, height = 72, className }: AreaChartProps) {
  const gradientId = useId()
  if (points.length === 0) return null
  const values = points.map((p) => p.value)
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  const step = points.length > 1 ? (W - PAD * 2) / (points.length - 1) : 0
  const xy = values.map((v, i) => {
    const x = points.length > 1 ? PAD + i * step : W / 2
    const y = PAD + (1 - (v - min) / span) * (height - PAD * 2)
    return [x, max === min ? height / 2 : y] as const
  })
  const line = xy
    .map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`)
    .join(' ')
  const first = xy[0]!
  const last = xy[xy.length - 1]!
  const area = `${line} L${last[0].toFixed(1)},${height} L${first[0].toFixed(1)},${height} Z`

  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${W} ${height}`}
      preserveAspectRatio="none"
      className={cn('block w-full overflow-visible', className)}
      style={{ height }}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.35" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${gradientId})`} />
      <path
        d={line}
        fill="none"
        stroke={color}
        strokeWidth="2.5"
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}
