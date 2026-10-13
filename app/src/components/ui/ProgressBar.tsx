import { cn } from '@/lib/cn'
import { type Currency, formatMoney } from '@/lib/money'
import { envelopeState, type EnvelopeState } from '@/lib/pace'

const FILL: Record<EnvelopeState, string> = {
  ok: 'bg-accent',
  warn: 'bg-warn',
  over: 'bg-over',
}

export interface ProgressBarProps {
  /** Nombre accesible, por ejemplo el nombre del sobre. */
  label: string
  spent: number
  budget: number
  /** Fracción esperada según el perfil de ritmo (0–1), o null si el sobre no tiene ritmo. */
  expected?: number | null
  currency?: Currency
  /** `onAccent` para barras dentro de la tarjeta violeta. */
  tone?: 'onSurface' | 'onAccent'
  /** Color de la barra mientras va bien (por ejemplo el del sobre); al pasarse manda el estado. */
  fill?: string
  className?: string
}

export function ProgressBar({
  label,
  spent,
  budget,
  expected = null,
  currency = 'CLP',
  tone = 'onSurface',
  fill,
  className,
}: ProgressBarProps) {
  const state = envelopeState(spent, budget, expected)
  const ratio = budget > 0 ? Math.min(spent / budget, 1) : spent > 0 ? 1 : 0
  const onAccent = tone === 'onAccent'

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={budget}
      aria-valuenow={Math.min(spent, Math.max(budget, 0))}
      aria-valuetext={`${formatMoney(spent, currency)} de ${formatMoney(budget, currency)}`}
      data-state={state}
      className={cn(
        'relative rounded-full',
        onAccent ? 'h-3 bg-white/25' : 'h-2 bg-line',
        className,
      )}
    >
      <div
        data-testid="progress-fill"
        className={cn(
          'absolute inset-y-0 left-0 rounded-full transition-[width] duration-500',
          onAccent ? 'bg-surface' : FILL[state],
        )}
        style={{
          width: `${(ratio * 100).toFixed(1)}%`,
          ...(fill && !onAccent && state === 'ok' ? { background: fill } : {}),
        }}
      />
      {expected !== null && (
        <div
          data-testid="pace-marker"
          aria-hidden="true"
          className={cn(
            'absolute -top-1 rounded-sm',
            onAccent ? 'h-5 w-[3px] bg-pace-on-accent' : 'h-3.5 w-0.5 bg-pace/55',
            state === 'over' && !onAccent && 'bg-surface',
          )}
          style={{ left: `${(Math.min(expected, 1) * 100).toFixed(1)}%` }}
        />
      )}
    </div>
  )
}
