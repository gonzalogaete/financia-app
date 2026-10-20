import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { PageError, PageLoading } from '@/components/layout/PageStatus'
import { Amount } from '@/components/ui/Amount'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { MonthBars } from '@/components/ui/MonthBars'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { useAccounts } from '@/features/accounts/api'
import { AccountDialog } from '@/features/accounts/components/AccountDialog'
import { PayCardDialog } from '@/features/accounts/components/PayCardDialog'
import { cardUsage, installmentForecast } from '@/features/cards/forecast'
import { useActiveSpace } from '@/features/space/active-space'
import { useInstallments, useTransactions, type Transaction } from '@/features/transactions/api'
import { InstallmentPlans } from '@/features/transactions/components/InstallmentList'
import { TransactionDialog } from '@/features/transactions/components/TransactionDialog'
import { TransactionList } from '@/features/transactions/components/TransactionList'
import { errorMessage } from '@/lib/api-error'
import { cn } from '@/lib/cn'
import { formatMoney } from '@/lib/money'
import { currentMonth, monthLabel, shortMonthLabel } from '@/lib/month'

/**
 * Detalle de una tarjeta de crédito (Finan-043), el "sobre de tarjeta": cupo usado y disponible,
 * Pagar, las cuotas que se vienen, las compras en curso y los movimientos del mes.
 */
export function CardPage({ accountId }: { accountId: string }) {
  const { space } = useActiveSpace()
  const month = currentMonth()
  const accounts = useAccounts(space.id)
  const installments = useInstallments(space.id, month)
  const movements = useTransactions(space.id, { month, accountId })
  const [paying, setPaying] = useState(false)
  const [editing, setEditing] = useState(false)
  const [open, setOpen] = useState<Transaction | null>(null)

  if (accounts.isPending) return <PageLoading />
  if (accounts.isError) {
    return (
      <PageError message={errorMessage(accounts.error)} onRetry={() => void accounts.refetch()} />
    )
  }
  const card = accounts.data.find((account) => account.id === accountId)
  if (!card || card.type !== 'credit') {
    return (
      <Card className="items-start">
        <p className="m-0 font-bold">Esta tarjeta ya no existe en este espacio</p>
        <Link to="/presupuesto" className="font-extrabold text-accent">
          Volver al presupuesto
        </Link>
      </Card>
    )
  }

  const { used, limit, available } = cardUsage(card)
  const plans = (installments.data ?? []).filter((item) => item.account_id === card.id)
  const forecast = installmentForecast(plans, month)
  const sources = accounts.data.filter(
    (account) => account.type !== 'credit' && account.on_budget && !account.closed_at,
  )

  return (
    <>
      <Link to="/presupuesto" className="text-sm font-bold text-accent">
        ‹ Presupuesto
      </Link>
      <h1 className="m-0 min-w-0 font-display text-3xl font-bold tracking-tight break-words">
        {card.name}
      </h1>

      <Card>
        <span className="flex items-baseline justify-between gap-3">
          <span className="text-sm text-muted">{limit != null ? 'Cupo disponible' : 'Debes'}</span>
          <Amount
            value={limit != null ? (available ?? 0) : used}
            className={cn(
              'text-2xl font-extrabold',
              available != null && available < 0 && 'text-over',
            )}
          />
        </span>
        {limit != null ? (
          <>
            <ProgressBar label={`Cupo usado de ${card.name}`} spent={used} budget={limit} />
            <span className="text-[13px] text-muted">
              Usado {formatMoney(used, 'CLP')} de {formatMoney(limit, 'CLP')}. Cada pago libera
              cupo.
            </span>
          </>
        ) : (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="flex min-h-11 cursor-pointer items-center justify-center rounded-tile border border-dashed border-accent bg-accent-soft/40 px-3 text-sm font-extrabold text-accent-strong focus-visible:outline-2 focus-visible:outline-accent"
          >
            Agrega el cupo de la tarjeta
          </button>
        )}
        <div className="flex flex-wrap gap-2">
          {used > 0 && <Button onClick={() => setPaying(true)}>Pagar</Button>}
          <Link
            to="/agregar"
            search={{ cuenta: card.id }}
            className="inline-flex min-h-11 items-center justify-center rounded-2xl bg-accent-soft px-4 text-sm font-extrabold text-accent-strong no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            Registrar compra
          </Link>
          <Button variant="ghost" onClick={() => setEditing(true)}>
            Editar tarjeta
          </Button>
        </div>
      </Card>

      {plans.length > 0 && (
        <Card as="section" aria-labelledby="card-forecast-title">
          <h2 id="card-forecast-title" className="m-0 text-base font-extrabold">
            Cuotas de los próximos meses
          </h2>
          <MonthBars
            label={`Cuotas de ${card.name} por mes`}
            months={forecast.map((m) => ({
              label: shortMonthLabel(m.month),
              name: monthLabel(m.month),
              value: m.amount,
              current: m.month === month,
            }))}
          />
          <h3 className="m-0 border-t border-line pt-3 text-sm font-extrabold">
            Compras en cuotas
          </h3>
          <InstallmentPlans items={plans} />
        </Card>
      )}

      <Card as="section" aria-labelledby="card-movements-title">
        <div className="flex items-center justify-between gap-3">
          <h2 id="card-movements-title" className="m-0 text-base font-extrabold">
            Movimientos de {monthLabel(month)}
          </h2>
          <Link
            to="/movimientos"
            search={{ cuenta: card.id }}
            className="shrink-0 text-sm font-extrabold text-accent"
          >
            Ver todos
          </Link>
        </div>
        {movements.isPending && <PageLoading />}
        {movements.data?.length === 0 && (
          <p className="m-0 text-sm text-muted">Sin movimientos este mes.</p>
        )}
        {movements.data && movements.data.length > 0 && (
          <TransactionList
            transactions={movements.data}
            showAuthor={space.kind === 'shared'}
            onSelect={setOpen}
          />
        )}
      </Card>

      {paying && (
        <PayCardDialog
          spaceId={space.id}
          card={card}
          sources={sources}
          onClose={() => setPaying(false)}
        />
      )}
      {editing && (
        <AccountDialog spaceId={space.id} account={card} onClose={() => setEditing(false)} />
      )}
      {open && (
        <TransactionDialog spaceId={space.id} transaction={open} onClose={() => setOpen(null)} />
      )}
    </>
  )
}
