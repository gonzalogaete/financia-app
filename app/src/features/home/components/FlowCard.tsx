import { Link } from '@tanstack/react-router'
import { Card } from '@/components/ui/Card'
import { FlowBars } from '@/components/ui/FlowBars'
import { cn } from '@/lib/cn'
import { formatMoney } from '@/lib/money'
import { monthLabel } from '@/lib/month'
import { useCashFlow, type HomeSummary } from '../api'

const SHORT = new Intl.DateTimeFormat('es-CL', { month: 'short', timeZone: 'UTC' })
const shortMonth = (month: string) => {
  const [year = 0, index = 1] = month.split('-').map(Number)
  return SHORT.format(new Date(Date.UTC(year, index - 1, 1))).replace('.', '')
}
const monthName = (month: string) => monthLabel(month).replace(/ de \d{4}$/, '')

/**
 * Cómo se movió el dinero: ingresos contra gastos de los últimos 6 meses y el cierre del mes
 * anterior (lo que sobró o faltó).
 */
export function FlowCard({ spaceId, summary }: { spaceId: string; summary: HomeSummary }) {
  const flow = useCashFlow(spaceId, 6)
  if (!flow.data || !flow.data.some((m) => m.income > 0 || m.expense > 0)) return null

  const withData = flow.data.filter((m) => m.month !== summary.month && (m.income || m.expense))
  const average =
    withData.length > 0
      ? Math.round(withData.reduce((sum, m) => sum + m.expense, 0) / withData.length)
      : null
  const leftover = summary.prev_income - summary.prev_expense
  const hasPrev = summary.prev_income > 0 || summary.prev_expense > 0

  return (
    <Card as="section" aria-labelledby="flow-title">
      <div className="flex items-center justify-between">
        <h2 id="flow-title" className="m-0 text-base font-extrabold">
          Cómo se movió tu dinero
        </h2>
        <Link to="/movimientos" className="text-sm font-extrabold text-accent">
          Movimientos
        </Link>
      </div>
      <FlowBars
        months={flow.data.map((m) => ({
          label: shortMonth(m.month),
          income: m.income,
          expense: m.expense,
          current: m.month === summary.month,
        }))}
      />
      {hasPrev && (
        <p
          className={cn(
            'm-0 rounded-tile px-3 py-2 text-sm font-bold',
            leftover >= 0 ? 'bg-income-soft text-income-ink' : 'bg-expense-soft text-expense-ink',
          )}
        >
          {leftover >= 0
            ? `Te sobraron ${formatMoney(leftover, 'CLP')} en ${monthName(summary.prev_month)}`
            : `En ${monthName(summary.prev_month)} gastaste ${formatMoney(-leftover, 'CLP')} más de lo que entró`}
        </p>
      )}
      {average !== null && (
        <span className="text-[13px] text-muted">
          Gastas en promedio {formatMoney(average, 'CLP')} al mes (meses anteriores con datos).
        </span>
      )}
    </Card>
  )
}
