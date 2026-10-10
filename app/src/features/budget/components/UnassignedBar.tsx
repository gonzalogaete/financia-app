import { formatMoney } from '@/lib/money'
import { cn } from '@/lib/cn'
import { unassignedTone } from '../model'

const TONES = {
  ok: 'bg-env-green text-env-green-ink',
  left: 'bg-warn-soft text-warn-ink',
  over: 'bg-env-pink text-over',
} as const

/** Barra "Por asignar": verde en 0, ámbar si sobra y roja si se asignó de más. */
export function UnassignedBar({ unassigned }: { unassigned: number }) {
  const tone = unassignedTone(unassigned)
  return (
    <section
      aria-label="Por asignar"
      data-tone={tone}
      className={cn('flex items-center justify-between gap-3 rounded-2xl px-4 py-3', TONES[tone])}
    >
      <span className="text-sm font-extrabold">
        {tone === 'over' ? `Asignaste ${formatMoney(-unassigned, 'CLP')} de más` : 'Por asignar'}
      </span>
      <span className="font-display text-[22px] font-bold tabular-nums">
        {formatMoney(unassigned, 'CLP')}
      </span>
    </section>
  )
}
