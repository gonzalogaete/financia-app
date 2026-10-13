import { Link } from '@tanstack/react-router'
import { Card } from '@/components/ui/Card'
import { DistributionDonut } from '@/components/ui/DistributionDonut'
import { useBudget } from '@/features/budget/api'
import { envelopeTone, toneFill } from '@/lib/envelope-tone'
import { formatMoney } from '@/lib/money'
import type { DonutSegment } from '@/lib/donut'
import type { HomeSummary } from '../api'

/** Sobres que se muestran por separado; el resto va en "Otros". */
const TOP = 5

/** En qué se fue el dinero este mes: lo gastado por sobre, cada uno con su color. */
export function SpendingCard({ spaceId, summary }: { spaceId: string; summary: HomeSummary }) {
  const budget = useBudget(spaceId, summary.month)
  if (!budget.data) return null

  const spent = budget.data.filter((line) => line.spent > 0).sort((a, b) => b.spent - a.spent)
  const inEnvelopes = spent.reduce((sum, line) => sum + line.spent, 0)
  const unassigned = Math.max(summary.month_expense - inEnvelopes, 0)
  const rest = spent.slice(TOP).reduce((sum, line) => sum + line.spent, 0)
  const segments: DonutSegment[] = [
    ...spent.slice(0, TOP).map((line) => ({
      label: line.name,
      amount: line.spent,
      color: toneFill(envelopeTone(line.envelope_id)),
    })),
    ...(rest > 0 ? [{ label: 'Otros sobres', amount: rest, color: 'var(--color-muted)' }] : []),
    ...(unassigned > 0
      ? [{ label: 'Sin sobre', amount: unassigned, color: 'var(--chart-gray)' }]
      : []),
  ]
  const total = inEnvelopes + unassigned
  if (total === 0) return null

  return (
    <Card as="section" aria-labelledby="spending-title">
      <div className="flex items-center justify-between">
        <h2 id="spending-title" className="m-0 text-base font-extrabold">
          ¿En qué se fue este mes?
        </h2>
        <Link to="/presupuesto" className="text-sm font-extrabold text-accent">
          Presupuesto
        </Link>
      </div>
      <DistributionDonut
        segments={segments}
        centerLabel="Gastado"
        centerValue={formatMoney(total, 'CLP')}
        showPercent
        centerTone="muted"
        size={150}
      />
    </Card>
  )
}
