import { Link } from '@tanstack/react-router'
import { PageError, PageLoading } from '@/components/layout/PageStatus'
import { Amount } from '@/components/ui/Amount'
import { Card } from '@/components/ui/Card'
import { Chip } from '@/components/ui/Chip'
import { useBudget } from '@/features/budget/api'
import { useActiveSpace } from '@/features/space/active-space'
import { useSetTransactionEnvelope, useTransactions } from '@/features/transactions/api'
import { transactionTitle } from '@/features/transactions/labels'
import { errorMessage } from '@/lib/api-error'
import { currentMonth, dayLabel } from '@/lib/month'

/** Gastos sin sobre: un toque en el sobre y queda clasificado. */
export function ClassifyPage() {
  const { space } = useActiveSpace()
  const pending = useTransactions(space.id, { uncategorized: true, limit: 100 })
  const budget = useBudget(space.id, currentMonth())
  const classify = useSetTransactionEnvelope(space.id)

  if (pending.isPending || budget.isPending) return <PageLoading />
  if (pending.isError || budget.isError) {
    return (
      <PageError
        message={errorMessage(pending.error ?? budget.error)}
        onRetry={() => void Promise.all([pending.refetch(), budget.refetch()])}
      />
    )
  }

  return (
    <>
      <h1 className="m-0 font-display text-3xl font-bold tracking-tight">Clasificar gastos</h1>
      {classify.error && (
        <p role="alert" className="m-0 text-sm text-over">
          {errorMessage(classify.error)}
        </p>
      )}
      {pending.data.length === 0 ? (
        <Card className="items-start">
          <p className="m-0 font-bold">Todo clasificado</p>
          <Link to="/movimientos" className="font-extrabold text-accent">
            Ver movimientos
          </Link>
        </Card>
      ) : (
        pending.data.map((transaction) => (
          <Card key={transaction.id} as="article" aria-label={transactionTitle(transaction)}>
            <div className="flex items-baseline justify-between gap-3">
              <span className="flex min-w-0 flex-col">
                <span className="truncate font-bold">{transactionTitle(transaction)}</span>
                <span className="text-[13px] text-muted">
                  {dayLabel(transaction.date)} · {transaction.account_name}
                </span>
              </span>
              <Amount value={transaction.amount} className="shrink-0 font-extrabold" />
            </div>
            <div className="flex flex-wrap gap-2">
              {budget.data.map((line) => (
                <Chip
                  key={line.envelope_id}
                  disabled={classify.isPending}
                  onClick={() =>
                    classify.mutate({ id: transaction.id, envelopeId: line.envelope_id })
                  }
                >
                  {line.name}
                </Chip>
              ))}
            </div>
          </Card>
        ))
      )}
    </>
  )
}
