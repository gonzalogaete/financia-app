import { Link, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { PageError, PageLoading } from '@/components/layout/PageStatus'
import { Amount } from '@/components/ui/Amount'
import { Card } from '@/components/ui/Card'
import { Icon } from '@/components/ui/Icon'
import { MonthNav } from '@/components/ui/MonthNav'
import { SelectField } from '@/components/ui/SelectField'
import { useAccounts } from '@/features/accounts/api'
import { useBudget } from '@/features/budget/api'
import { useActiveSpace } from '@/features/space/active-space'
import { useTransactions, type Transaction } from '@/features/transactions/api'
import { TransactionDialog } from '@/features/transactions/components/TransactionDialog'
import { TransactionList } from '@/features/transactions/components/TransactionList'
import { errorMessage } from '@/lib/api-error'
import { currentMonth } from '@/lib/month'

export interface MovementsSearch {
  mes?: string
  cuenta?: string
  sobre?: string
}

/** Movimientos del mes, con filtros por cuenta y sobre. Se pueden registrar meses anteriores. */
export function MovementsPage({ search }: { search: MovementsSearch }) {
  const { space } = useActiveSpace()
  const navigate = useNavigate()
  const month = search.mes ?? currentMonth()
  const accountId = search.cuenta ?? ''
  const envelopeId = search.sobre ?? ''
  const setFilter = (next: MovementsSearch) =>
    void navigate({ to: '/movimientos', search: { ...search, ...next }, replace: true })
  const setMonth = (mes: string) => setFilter({ mes })
  const setAccountId = (cuenta: string) => setFilter({ cuenta: cuenta || undefined })
  const setEnvelopeId = (sobre: string) => setFilter({ sobre: sobre || undefined })
  // El registro hereda el sobre y la cuenta del filtro.
  const addSearch = { sobre: search.sobre, cuenta: search.cuenta }
  const [open, setOpen] = useState<Transaction | null>(null)
  const accounts = useAccounts(space.id)
  const budget = useBudget(space.id, month)
  const uncategorized = useTransactions(space.id, { uncategorized: true, limit: 100 })
  const transactions = useTransactions(space.id, {
    month,
    accountId: accountId || undefined,
    envelopeId: envelopeId || undefined,
  })

  const rows = transactions.data ?? []
  const income = rows.filter((t) => t.kind === 'income').reduce((sum, t) => sum + t.amount, 0)
  const expense = rows.filter((t) => t.kind === 'expense').reduce((sum, t) => sum - t.amount, 0)
  const pendingCount = uncategorized.data?.length ?? 0

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="m-0 font-display text-3xl font-bold tracking-tight">Movimientos</h1>
        <MonthNav month={month} onChange={setMonth} noFuture />
      </header>

      {pendingCount > 0 && (
        <Link
          to="/clasificar"
          className="flex items-center gap-3 rounded-card bg-warn-soft p-4 font-bold text-warn-ink no-underline focus-visible:outline-2 focus-visible:outline-accent"
        >
          <Icon name="bell" />
          {pendingCount === 1 ? '1 gasto sin sobre' : `${pendingCount} gastos sin sobre`}:
          clasificar
          <span aria-hidden="true" className="ml-auto">
            ›
          </span>
        </Link>
      )}

      <Card className="flex-row flex-wrap justify-between gap-3">
        <span className="flex flex-col">
          <span className="text-[13px] text-muted">Entró</span>
          <Amount value={income} className="font-extrabold text-accent" />
        </span>
        <span className="flex flex-col">
          <span className="text-[13px] text-muted">Salió en gastos</span>
          <Amount value={expense} className="font-extrabold" />
        </span>
        <span className="flex flex-col">
          <span className="text-[13px] text-muted">Quedó</span>
          <Amount value={income - expense} className="font-extrabold" />
        </span>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2">
        <SelectField
          label="Cuenta"
          value={accountId}
          onChange={(e) => setAccountId(e.target.value)}
        >
          <option value="">Todas</option>
          {accounts.data?.map((account) => (
            <option key={account.id} value={account.id}>
              {account.name}
            </option>
          ))}
        </SelectField>
        <SelectField
          label="Sobre"
          value={envelopeId}
          onChange={(e) => setEnvelopeId(e.target.value)}
        >
          <option value="">Todos</option>
          {budget.data?.map((line) => (
            <option key={line.envelope_id} value={line.envelope_id}>
              {line.name}
            </option>
          ))}
        </SelectField>
      </div>

      {transactions.isPending && <PageLoading />}
      {transactions.isError && (
        <PageError
          message={errorMessage(transactions.error)}
          onRetry={() => void transactions.refetch()}
        />
      )}
      {transactions.isSuccess &&
        (rows.length === 0 ? (
          <Card className="items-start">
            <p className="m-0 font-bold">Sin movimientos en este mes</p>
            <p className="m-0 text-sm text-muted">
              Si te faltó registrar algo de un mes anterior, puedes hacerlo con su fecha.
            </p>
            <Link to="/agregar" search={addSearch} className="font-extrabold text-accent">
              Registrar un movimiento
            </Link>
          </Card>
        ) : (
          <Card>
            <TransactionList
              transactions={rows}
              showAuthor={space.kind === 'shared'}
              onSelect={setOpen}
            />
          </Card>
        ))}

      {open && (
        <TransactionDialog spaceId={space.id} transaction={open} onClose={() => setOpen(null)} />
      )}
    </>
  )
}
