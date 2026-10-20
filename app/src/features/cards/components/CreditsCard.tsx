import { Link } from '@tanstack/react-router'
import { Amount } from '@/components/ui/Amount'
import { Card } from '@/components/ui/Card'
import { MonthBars } from '@/components/ui/MonthBars'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { useAccounts } from '@/features/accounts/api'
import { useInstallments } from '@/features/transactions/api'
import { formatMoney } from '@/lib/money'
import { currentMonth, monthLabel, shortMonthLabel } from '@/lib/month'
import { cardUsage, installmentForecast } from '../forecast'

/**
 * Créditos en el Home (Finan-043): deuda y cupo disponible de las tarjetas, el cupo usado de cada
 * una y cuánto se factura en cuotas los próximos 6 meses. Solo aparece si hay tarjetas.
 */
export function CreditsCard({ spaceId }: { spaceId: string }) {
  const accounts = useAccounts(spaceId)
  const month = currentMonth()
  const installments = useInstallments(spaceId, month)
  const cards = (accounts.data ?? []).filter(
    (account) => account.type === 'credit' && !account.closed_at,
  )
  if (cards.length === 0) return null

  const usage = cards.map((card) => ({ card, ...cardUsage(card) }))
  const debt = usage.reduce((total, item) => total + item.used, 0)
  const withLimit = usage.filter((item) => item.available != null)
  const available = withLimit.reduce((total, item) => total + (item.available ?? 0), 0)
  const forecast = installmentForecast(installments.data ?? [], month)
  const hasCuotas = forecast.some((m) => m.amount > 0)

  return (
    <Card as="section" aria-labelledby="credits-title">
      <div className="flex items-center justify-between gap-3">
        <h2 id="credits-title" className="m-0 text-base font-extrabold">
          Créditos
        </h2>
        <Link to="/presupuesto" className="text-sm font-extrabold text-accent">
          Tarjetas
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <span className="flex min-w-0 flex-col">
          <span className="text-[13px] text-muted">Debes</span>
          <Amount value={debt} className="truncate text-xl font-extrabold" />
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="text-[13px] text-muted">Cupo disponible</span>
          {withLimit.length > 0 ? (
            <Amount value={available} className="truncate text-xl font-extrabold" />
          ) : (
            <span className="text-sm font-bold text-muted">Agrega el cupo</span>
          )}
        </span>
      </div>

      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {usage.map(({ card, used, limit }) => (
          <li key={card.id}>
            <Link
              to="/tarjetas/$accountId"
              params={{ accountId: card.id }}
              className="flex flex-col gap-1.5 text-ink no-underline focus-visible:outline-2 focus-visible:outline-accent"
            >
              <span className="flex items-baseline justify-between gap-3 text-sm">
                <span className="truncate font-bold">{card.name}</span>
                <span className="shrink-0 text-[13px] text-muted">
                  {limit != null
                    ? `${formatMoney(used, 'CLP')} de ${formatMoney(limit, 'CLP')}`
                    : `Debes ${formatMoney(used, 'CLP')}`}
                </span>
              </span>
              {limit != null && (
                <ProgressBar label={`Cupo usado de ${card.name}`} spent={used} budget={limit} />
              )}
            </Link>
          </li>
        ))}
      </ul>

      {hasCuotas && (
        <div className="flex flex-col gap-2 border-t border-line pt-3">
          <span className="text-sm font-extrabold">Cuotas de los próximos meses</span>
          <MonthBars
            label="Cuotas que se facturan por mes"
            months={forecast.map((m) => ({
              label: shortMonthLabel(m.month),
              name: monthLabel(m.month),
              value: m.amount,
              current: m.month === month,
            }))}
          />
        </div>
      )}
    </Card>
  )
}
