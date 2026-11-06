import { Link, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { PageError, PageLoading } from '@/components/layout/PageStatus'
import { Amount } from '@/components/ui/Amount'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Chip } from '@/components/ui/Chip'
import { Icon } from '@/components/ui/Icon'
import { MonthNav } from '@/components/ui/MonthNav'
import { SelectField } from '@/components/ui/SelectField'
import { useAccounts } from '@/features/accounts/api'
import { useBudget } from '@/features/budget/api'
import { useMonthExport } from '@/features/export/use-month-export'
import { PageTitle } from '@/features/help/components/PageTitle'
import { useMySalary } from '@/features/home/api'
import { useActiveSpace } from '@/features/space/active-space'
import { useInstallments, useTransactions, type Transaction } from '@/features/transactions/api'
import { InstallmentList } from '@/features/transactions/components/InstallmentList'
import { TransactionDialog } from '@/features/transactions/components/TransactionDialog'
import { TransactionList } from '@/features/transactions/components/TransactionList'
import { errorMessage } from '@/lib/api-error'
import { currentMonth } from '@/lib/month'

type KindFilter = 'all' | 'expense' | 'income' | 'transfer'

const KINDS: { value: KindFilter; label: string }[] = [
  { value: 'all', label: 'Todo' },
  { value: 'expense', label: 'Gastos' },
  { value: 'income', label: 'Ingresos' },
  { value: 'transfer', label: 'Transferencias' },
]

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
  const [kind, setKind] = useState<KindFilter>('all')
  const personal = space.kind === 'personal'
  const salary = useMySalary()
  const accounts = useAccounts(space.id)
  const budget = useBudget(space.id, month)
  const uncategorized = useTransactions(space.id, { uncategorized: true, limit: 100 })
  const transactions = useTransactions(space.id, {
    month,
    accountId: accountId || undefined,
    envelopeId: envelopeId || undefined,
  })

  const installments = useInstallments(space.id, month)
  const exportMonth = useMonthExport(space)

  const all = transactions.data ?? []
  const rows = kind === 'all' ? all : all.filter((t) => t.kind === kind)
  // Cuotas que se facturan este mes (Finan-038), con los mismos filtros de cuenta y sobre.
  const cuotas = (installments.data ?? []).filter(
    (item) =>
      item.installment_no != null &&
      (!accountId || item.account_id === accountId) &&
      (!envelopeId || item.envelope_id === envelopeId),
  )
  const showCuotas = cuotas.length > 0 && (kind === 'all' || kind === 'expense')
  const income = all.filter((t) => t.kind === 'income').reduce((sum, t) => sum + t.amount, 0)
  // "Salió" cuenta como el presupuesto: una compra en cuotas pesa solo con la cuota del mes.
  const expense =
    all
      .filter((t) => t.kind === 'expense' && !t.installments)
      .reduce((sum, t) => sum - t.amount, 0) +
    cuotas.reduce((sum, item) => sum + item.month_amount, 0)
  const pendingCount = uncategorized.data?.length ?? 0

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle topic="movements">Movimientos</PageTitle>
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

      <Card>
        <div className="grid grid-cols-3 gap-2">
          <span className="flex min-w-0 flex-col">
            <span className="text-[13px] text-muted">Entró</span>
            <Amount value={income} className="truncate font-extrabold text-income-ink" />
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="text-[13px] text-muted">Salió</span>
            <Amount value={expense} className="truncate font-extrabold text-expense-ink" />
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="text-[13px] text-muted">Quedó</span>
            <Amount value={income - expense} className="truncate font-extrabold" />
          </span>
        </div>
        {personal && salary.data && (
          <Link
            to="/agregar"
            search={{ tipo: 'income', monto: salary.data.amount, de: 'Sueldo' }}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl bg-income-soft px-4 text-sm font-extrabold text-income-ink no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:w-auto sm:self-start"
          >
            <Icon name="trend" size={18} />
            Registrar sueldo
          </Link>
        )}
        <Button
          variant="secondary"
          className="w-full sm:w-auto sm:self-start"
          disabled={exportMonth.isPending}
          onClick={() => exportMonth.mutate(month)}
        >
          <Icon name="download" size={18} />
          {exportMonth.isPending ? 'Preparando el Excel…' : 'Descargar Excel del mes'}
        </Button>
        {exportMonth.isError && (
          <p role="alert" className="m-0 rounded-tile bg-warn-soft p-3 text-sm text-warn-ink">
            No se pudo generar el Excel: {errorMessage(exportMonth.error)}
          </p>
        )}
      </Card>

      {/* Tipos en chips que se deslizan en el celular (antes no cabían en una fila). */}
      <div
        role="group"
        aria-label="Tipo"
        className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] lg:mx-0 lg:px-0"
      >
        {KINDS.map((option) => (
          <Chip
            key={option.value}
            selected={kind === option.value}
            onClick={() => setKind(option.value)}
            className="shrink-0"
          >
            {option.label}
          </Chip>
        ))}
      </div>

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

      {showCuotas && (
        <Card as="section" aria-labelledby="cuotas-title">
          <h2 id="cuotas-title" className="m-0 text-sm font-extrabold text-muted">
            Cuotas de este mes
          </h2>
          <InstallmentList items={cuotas} />
        </Card>
      )}

      {transactions.isPending && <PageLoading />}
      {transactions.isError && (
        <PageError
          message={errorMessage(transactions.error)}
          onRetry={() => void transactions.refetch()}
        />
      )}
      {transactions.isSuccess &&
        (rows.length === 0 ? (
          showCuotas ? null : (
            <Card className="items-start">
              <p className="m-0 font-bold">Sin movimientos en este mes</p>
              <p className="m-0 text-sm text-muted">
                Si te faltó registrar algo de un mes anterior, puedes hacerlo con su fecha.
              </p>
              <Link to="/agregar" search={addSearch} className="font-extrabold text-accent">
                Registrar un movimiento
              </Link>
            </Card>
          )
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
