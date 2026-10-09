import { buildConicGradient, type DonutSegment, percentLabel } from '@/lib/donut'
import { formatMoney } from '@/lib/money'

export interface DistributionDonutProps {
  segments: DonutSegment[]
  /** Texto pequeño al centro, por ejemplo "Libre". */
  centerLabel: string
  /** Valor grande al centro, por ejemplo "18%" o "$573.410". */
  centerValue: string
  size?: number
  showPercent?: boolean
}

export function DistributionDonut({
  segments,
  centerLabel,
  centerValue,
  size = 138,
  showPercent = false,
}: DistributionDonutProps) {
  const total = segments.reduce((sum, s) => sum + s.amount, 0)
  const ring = Math.round(size * 0.16)
  const summary = segments
    .map((s) => `${s.label} ${formatMoney(s.amount, 'CLP')} (${percentLabel(s.amount, total)})`)
    .join(', ')

  return (
    <div className="flex flex-wrap items-center gap-4">
      <div
        role="img"
        aria-label={`Distribución de ${formatMoney(total, 'CLP')}: ${summary}`}
        className="relative shrink-0 rounded-full"
        style={{ width: size, height: size, background: buildConicGradient(segments) }}
      >
        <div
          className="absolute flex flex-col items-center justify-center rounded-full bg-surface"
          style={{ inset: ring }}
        >
          <span className="text-[11px] font-bold text-ok-ink">{centerLabel}</span>
          <span className="font-display text-lg font-bold">{centerValue}</span>
        </div>
      </div>
      <ul className="m-0 flex min-w-0 flex-1 list-none flex-col gap-1.5 p-0" aria-hidden="true">
        {segments.map((s) => (
          <li key={s.label} className="flex items-center gap-2 text-xs">
            <span className="size-2.5 shrink-0 rounded-[3px]" style={{ background: s.color }} />
            <span className="flex-1 font-semibold text-muted">{s.label}</span>
            {showPercent && <span className="text-muted">{percentLabel(s.amount, total)}</span>}
            <span className="font-extrabold tabular-nums">{formatMoney(s.amount, 'CLP')}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
