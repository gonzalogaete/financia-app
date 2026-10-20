import { Link, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { PageError, PageLoading } from '@/components/layout/PageStatus'
import { Amount } from '@/components/ui/Amount'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { MonthNav } from '@/components/ui/MonthNav'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { isPaymentPending, useBudget, useEnvelopeGroups } from '@/features/budget/api'
import { DeleteEnvelopeDialog } from '@/features/budget/components/DeleteEnvelopeDialog'
import { EnvelopeDialog } from '@/features/budget/components/EnvelopeDialog'
import { PayDialog } from '@/features/budget/components/PayDialog'
import { useActiveSpace } from '@/features/space/active-space'
import {
  useEnvelopeHistory,
  useInstallments,
  useTransactions,
  type Transaction,
} from '@/features/transactions/api'
import { InstallmentList } from '@/features/transactions/components/InstallmentList'
import { TransactionDialog } from '@/features/transactions/components/TransactionDialog'
import { TransactionList } from '@/features/transactions/components/TransactionList'
import { errorMessage } from '@/lib/api-error'
import { cn } from '@/lib/cn'
import { formatMoney } from '@/lib/money'
import { currentMonth, monthLabel, type Month } from '@/lib/month'

const SHORT_MONTH = new Intl.DateTimeFormat('es-CL', { month: 'short', timeZone: 'UTC' })
const shortMonth = (month: Month) => {
  const [year = 0, index = 1] = month.split('-').map(Number)
  return SHORT_MONTH.format(new Date(Date.UTC(year, index - 1, 1)))
}

/** Detalle de un sobre: el mes, su histórico (¿me pasé?) y sus movimientos. */
export function EnvelopePage({ envelopeId, month }: { envelopeId: string; month: Month }) {
  const { space } = useActiveSpace()
  const navigate = useNavigate()
  const budget = useBudget(space.id, month)
  const groups = useEnvelopeGroups(space.id)
  const history = useEnvelopeHistory(space.id, envelopeId, month)
  const transactions = useTransactions(space.id, { month, envelopeId })
  const installments = useInstallments(space.id, month)
  // Cuotas de este sobre que se facturan en el mes (Finan-038): son parte de lo gastado.
  const cuotas = (installments.data ?? []).filter(
    (item) => item.envelope_id === envelopeId && item.installment_no != null,
  )
  const [editing, setEditing] = useState(false)
  const [paying, setPaying] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [open, setOpen] = useState<Transaction | null>(null)
  const setMonth = (next: Month) =>
    void navigate({
      to: '/presupuesto/$envelopeId',
      params: { envelopeId },
      search: { mes: next },
    })

  if (budget.isPending || groups.isPending) return <PageLoading />
  if (budget.isError || groups.isError) {
    return (
      <PageError
        message={errorMessage(budget.error ?? groups.error)}
        onRetry={() => void Promise.all([budget.refetch(), groups.refetch()])}
      />
    )
  }
  const line = budget.data.find((item) => item.envelope_id === envelopeId)
  if (!line) {
    return (
      <Card className="items-start">
        <p className="m-0 font-bold">Este sobre ya no existe en este espacio</p>
        <Link to="/presupuesto" className="font-extrabold text-accent">
          Volver al presupuesto
        </Link>
      </Card>
    )
  }

  const over = line.available < 0
  const overMonths = history.data?.filter((item) => item.available < 0).length ?? 0

  return (
    <>
      <Link to="/presupuesto" className="text-sm font-bold text-accent">
        ‹ Presupuesto
      </Link>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="m-0 min-w-0 font-display text-3xl font-bold tracking-tight break-words">
          {line.name}
        </h1>
        <MonthNav month={month} onChange={setMonth} />
      </header>

      <Card>
        <span className="flex items-baseline justify-between gap-3">
          <span className="text-sm text-muted">
            {over ? 'Te pasaste' : 'Quedan'} en {monthLabel(month)}
          </span>
          <Amount
            value={Math.abs(line.available)}
            className={cn('text-2xl font-extrabold', over && 'text-over')}
          />
        </span>
        <ProgressBar label={line.name} spent={line.spent} budget={line.budgeted} />
        <span className="text-[13px] text-muted">
          Gastado {formatMoney(line.spent, 'CLP')} de {formatMoney(line.budgeted, 'CLP')}
        </span>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/agregar"
            search={{ sobre: envelopeId }}
            className="inline-flex min-h-11 items-center justify-center rounded-2xl bg-accent px-4 text-sm font-extrabold text-surface no-underline hover:bg-accent-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            Registrar gasto
          </Link>
          {month === currentMonth() && isPaymentPending(line) && (
            <Button variant="secondary" onClick={() => setPaying(true)}>
              Pagar {formatMoney(line.available, 'CLP')}
            </Button>
          )}
          <Button variant="secondary" onClick={() => setEditing(true)}>
            Editar sobre
          </Button>
          {!line.is_contribution && (
            <Button variant="ghost" className="text-over" onClick={() => setDeleting(true)}>
              Eliminar sobre
            </Button>
          )}
        </div>
      </Card>

      <Card as="section" aria-labelledby="history-title">
        <h2 id="history-title" className="m-0 text-base font-extrabold">
          Últimos 6 meses
        </h2>
        {history.isPending && <PageLoading />}
        {history.data && (
          <>
            <p className="m-0 text-sm text-muted">
              {overMonths === 0
                ? 'No te has pasado en estos meses.'
                : `Te pasaste en ${overMonths} de ${history.data.length} meses.`}
            </p>
            <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
              {history.data.map((item) => (
                <li key={item.month} className="flex items-center gap-3">
                  <span className="w-10 shrink-0 text-[13px] font-bold text-muted">
                    {shortMonth(item.month)}
                  </span>
                  <ProgressBar
                    label={monthLabel(item.month)}
                    spent={item.spent}
                    budget={item.budgeted}
                    className="flex-1"
                  />
                  <Amount
                    value={item.available}
                    className={cn(
                      'w-24 shrink-0 text-right text-[13px] font-bold',
                      item.available < 0 && 'text-over',
                    )}
                  />
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>

      <Card as="section" aria-labelledby="movements-title">
        <h2 id="movements-title" className="m-0 text-base font-extrabold">
          Movimientos de {monthLabel(month)}
        </h2>
        {transactions.isPending && <PageLoading />}
        {transactions.data?.length === 0 && cuotas.length === 0 && (
          <p className="m-0 text-sm text-muted">Sin gastos en este sobre este mes.</p>
        )}
        {cuotas.length > 0 && (
          <div className="flex flex-col">
            <h3 className="m-0 text-[13px] font-extrabold text-muted">Cuotas del mes</h3>
            <InstallmentList items={cuotas} />
          </div>
        )}
        {transactions.data && transactions.data.length > 0 && (
          <TransactionList
            transactions={transactions.data}
            showAuthor={space.kind === 'shared'}
            onSelect={setOpen}
          />
        )}
      </Card>

      {editing && (
        <EnvelopeDialog
          spaceId={space.id}
          shared={space.kind === 'shared'}
          month={month}
          groups={groups.data}
          line={line}
          onClose={() => setEditing(false)}
          onDelete={() => {
            setEditing(false)
            setDeleting(true)
          }}
        />
      )}
      {deleting && (
        <DeleteEnvelopeDialog
          spaceId={space.id}
          line={line}
          lines={budget.data}
          onClose={() => setDeleting(false)}
          onDeleted={() => void navigate({ to: '/presupuesto' })}
        />
      )}
      {paying && <PayDialog spaceId={space.id} line={line} onClose={() => setPaying(false)} />}
      {open && (
        <TransactionDialog spaceId={space.id} transaction={open} onClose={() => setOpen(null)} />
      )}
    </>
  )
}
