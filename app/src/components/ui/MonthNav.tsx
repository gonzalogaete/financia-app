import { addMonths, currentMonth, monthLabel, type Month } from '@/lib/month'
import { Button } from './Button'

/** Mes anterior | mes | mes siguiente (no deja pasar del mes actual si `noFuture`). */
export function MonthNav({
  month,
  onChange,
  noFuture = false,
}: {
  month: Month
  onChange: (month: Month) => void
  noFuture?: boolean
}) {
  const atLimit = noFuture && month >= currentMonth()
  return (
    <div className="flex items-center gap-1" role="group" aria-label="Mes">
      <Button
        variant="ghost"
        aria-label="Mes anterior"
        onClick={() => onChange(addMonths(month, -1))}
      >
        ‹
      </Button>
      <span className="min-w-36 text-center text-sm font-extrabold first-letter:uppercase">
        {monthLabel(month)}
      </span>
      <Button
        variant="ghost"
        aria-label="Mes siguiente"
        disabled={atLimit}
        onClick={() => onChange(addMonths(month, 1))}
      >
        ›
      </Button>
    </div>
  )
}
