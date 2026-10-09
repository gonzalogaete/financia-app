export interface DonutSegment {
  label: string
  /** Monto en unidad mínima (entero). */
  amount: number
  /** Color CSS, idealmente un token: `var(--color-seg-free)`. */
  color: string
}

/** Construye el `conic-gradient` de la dona a partir de montos (no de porcentajes). */
export function buildConicGradient(segments: DonutSegment[]): string {
  const total = segments.reduce((sum, s) => sum + s.amount, 0)
  if (total <= 0) return 'conic-gradient(var(--color-line) 0% 100%)'
  let acc = 0
  const stops = segments.map((s) => {
    const from = (acc / total) * 100
    acc += s.amount
    const to = (acc / total) * 100
    return `${s.color} ${from.toFixed(2)}% ${to.toFixed(2)}%`
  })
  return `conic-gradient(${stops.join(', ')})`
}

/** Porcentaje legible en es-CL con un decimal: 17,6% */
export function percentLabel(part: number, total: number): string {
  if (total <= 0) return '0%'
  return `${((part / total) * 100).toFixed(1).replace('.', ',')}%`
}
