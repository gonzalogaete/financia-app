import { Link } from '@tanstack/react-router'
import { Amount } from '@/components/ui/Amount'
import { Icon } from '@/components/ui/Icon'
import { ProgressBar } from '@/components/ui/ProgressBar'
import type { Goal } from '../api'
import { fullDateLabel } from '@/lib/month'
import { projectionLines, targetText } from '../projection'

/** Tarjeta de una meta: lo que llevas, la barra hacia el objetivo y la proyección principal. */
export function GoalCard({ goal, shared }: { goal: Goal; shared: boolean }) {
  const target = targetText(goal)
  const [headline] = projectionLines(goal, shared)
  return (
    <Link
      to="/ahorros/$goalId"
      params={{ goalId: goal.id }}
      className="flex flex-col gap-2.5 rounded-card bg-surface p-4 text-ink no-underline focus-visible:outline-2 focus-visible:outline-accent"
    >
      <span className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-tile bg-accent-soft text-accent-strong">
          <Icon name="target" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate font-extrabold">{goal.name}</span>
          <span className="text-[13px] text-muted">
            {[
              target ? `Objetivo ${target}` : 'Sin objetivo: lo más posible',
              goal.target_date && `para el ${fullDateLabel(goal.target_date)}`,
            ]
              .filter(Boolean)
              .join(' · ')}
          </span>
        </span>
        <Amount value={goal.saved} className="shrink-0 text-lg font-extrabold" />
      </span>
      {goal.target_clp !== null && (
        <ProgressBar label={goal.name} spent={goal.saved} budget={goal.target_clp} />
      )}
      {headline && <span className="text-[13px] text-muted">{headline}</span>}
    </Link>
  )
}
