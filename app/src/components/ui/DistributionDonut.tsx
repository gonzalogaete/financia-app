import { cn } from '@/lib/cn'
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
  /** Color del texto pequeño del centro: verde (lo libre) o neutro (un total). */
  centerTone?: 'ok' | 'muted'
}

export function DistributionDonut({
  segments,
  centerLabel,
  centerValue,
  size = 138,
  showPercent = false,
  centerTone = 'ok',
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
          <span
            className={cn(
              'text-[11px] font-bold',
              centerTone === 'ok' ? 'text-ok-ink' : 'text-muted',
            )}
          >
            {centerLabel}
          </span>
          <span
            className={cn(
              'font-display font-bold tabular-nums',
              centerValue.length > 8 ? 'text-sm' : 'text-lg',
            )}
          >
            {centerValue}
          </span>
        </div>
      </div>
      {/* Si no cabe al lado (celular angosto), la leyenda baja bajo la dona; los nombres largos
          ocupan hasta 2 líneas y los montos nunca se encogen. */}
      <ul
        className="m-0 flex min-w-[12rem] flex-1 basis-48 list-none flex-col gap-1.5 p-0"
        aria-hidden="true"
      >
        {segments.map((s) => (
          <li key={s.label} className="flex items-start gap-2 text-xs">
            <span
              className="mt-0.5 size-2.5 shrink-0 rounded-[3px]"
              style={{ background: s.color }}
            />
            <span className="line-clamp-2 min-w-0 flex-1 font-semibold break-words text-muted">
              {s.label}
            </span>
            {showPercent && (
              <span className="shrink-0 text-muted tabular-nums">
                {percentLabel(s.amount, total)}
              </span>
            )}
            <span className="shrink-0 font-extrabold tabular-nums">
              {formatMoney(s.amount, 'CLP')}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
