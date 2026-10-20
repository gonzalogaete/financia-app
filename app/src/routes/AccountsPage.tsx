import { useState } from 'react'
import { PageError, PageLoading } from '@/components/layout/PageStatus'
import { Amount } from '@/components/ui/Amount'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Icon } from '@/components/ui/Icon'
import { useAccounts, type Account } from '@/features/accounts/api'
import { AccountDialog } from '@/features/accounts/components/AccountDialog'
import { AccountList } from '@/features/accounts/components/AccountList'
import { CreditCards } from '@/features/accounts/components/CreditCards'
import { PayCardDialog } from '@/features/accounts/components/PayCardDialog'
import { PocketCard } from '@/features/accounts/components/PocketCard'
import { splitAccount, useGoalAllocations } from '@/features/goals/api'
import { AllocationDialog } from '@/features/goals/components/AllocationDialog'
import { PageTitle } from '@/features/help/components/PageTitle'
import { useActiveSpace } from '@/features/space/active-space'
import { useInstallments } from '@/features/transactions/api'
import { InstallmentPlans } from '@/features/transactions/components/InstallmentList'
import { errorMessage } from '@/lib/api-error'
import { cn } from '@/lib/cn'
import { formatMoney } from '@/lib/money'
import { currentMonth } from '@/lib/month'

const sum = (accounts: Account[]) => accounts.reduce((total, account) => total + account.balance, 0)

/** Cuentas del espacio activo: tu dinero, las tarjetas de crédito aparte y cuentas archivadas. */
export function AccountsPage() {
  const { space } = useActiveSpace()
  const accounts = useAccounts(space.id)
  const [editing, setEditing] = useState<Account | 'new' | null>(null)
  const allocations = useGoalAllocations(space.id)
  const [splitting, setSplitting] = useState<Account | null>(null)
  const installments = useInstallments(space.id, currentMonth())
  const [paying, setPaying] = useState<Account | null>(null)

  if (accounts.isPending) return <PageLoading />
  if (accounts.isError) {
    return (
      <PageError message={errorMessage(accounts.error)} onRetry={() => void accounts.refetch()} />
    )
  }

  const pocket = accounts.data.find((account) => account.is_unassigned)
  const real = accounts.data.filter((account) => !account.is_unassigned)
  const open = real.filter((account) => !account.closed_at)
  const closed = real.filter((account) => account.closed_at)
  // Finan-042: el saldo es tu dinero; las tarjetas van aparte, con su deuda y su cupo.
  const cards = open.filter((account) => account.type === 'credit')
  const money = open.filter((account) => account.type !== 'credit')
  const onBudget = [...money, ...(pocket ? [pocket] : [])].filter((account) => account.on_budget)
  const tracking = open.filter((account) => !account.on_budget)
  const debt = cards.reduce((total, card) => total + Math.max(-card.balance, 0), 0)

  return (
    <>
      <header className="flex items-center justify-between gap-3">
        <PageTitle topic="accounts">Cuentas</PageTitle>
        <Button className="shrink-0 whitespace-nowrap" onClick={() => setEditing('new')}>
          <Icon name="plus" size={18} />
          Nueva cuenta
        </Button>
      </header>

      <Card tone="accent">
        <span className="text-sm font-bold opacity-85">Saldo para el presupuesto</span>
        <Amount value={sum(onBudget)} className="font-display text-4xl font-bold" />
        <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm opacity-85">
          {debt > 0 && (
            <span>
              Deuda en tarjetas: <Amount value={debt} className="font-bold" />
            </span>
          )}
          {tracking.length > 0 && (
            <span>
              Seguimiento: <Amount value={sum(tracking)} className="font-bold" />
            </span>
          )}
        </div>
      </Card>

      {open.length === 0 ? (
        <Card className="items-start">
          <p className="m-0 font-bold">Aún no tienes cuentas en este espacio</p>
          <p className="m-0 text-sm text-muted">
            Agrega tu cuenta corriente, cuenta RUT o tarjeta de crédito con su saldo de hoy.
          </p>
        </Card>
      ) : (
        money.length > 0 && (
          <Card as="section" aria-label="Cuentas abiertas">
            <AccountList accounts={money} onSelect={setEditing} />
          </Card>
        )
      )}

      {cards.length > 0 && <CreditCards cards={cards} onSelect={setEditing} onPay={setPaying} />}
      {paying && (
        <PayCardDialog
          spaceId={space.id}
          card={paying}
          sources={onBudget}
          onClose={() => setPaying(null)}
        />
      )}

      <PocketCard spaceId={space.id} pocket={pocket} />

      {/* Finan-038: por tarjeta, la deuda total y las compras en cuotas que siguen. */}
      {open.map((account) => {
        const plans = installments.data?.filter((item) => item.account_id === account.id) ?? []
        if (account.type !== 'credit' || plans.length === 0) return null
        const thisMonth = plans.reduce((total, item) => total + item.month_amount, 0)
        const nextMonth = plans.reduce((total, item) => total + item.next_amount, 0)
        return (
          <Card key={account.id} as="section" aria-labelledby={`cuotas-${account.id}`}>
            <div className="flex items-start justify-between gap-3">
              <h2 id={`cuotas-${account.id}`} className="m-0 min-w-0 text-base font-extrabold">
                Cuotas en {account.name}
              </h2>
              <span className="flex shrink-0 flex-col items-end">
                <Amount value={Math.max(-account.balance, 0)} className="font-extrabold" />
                <span className="text-[11px] text-muted">deuda total</span>
              </span>
            </div>
            <p className="m-0 text-[13px] text-muted">
              Este mes facturas {formatMoney(thisMonth, 'CLP')} en cuotas; el próximo,{' '}
              {formatMoney(nextMonth, 'CLP')}.
              {account.statement_day == null &&
                ' Agrega el día de facturación de la tarjeta para proponer bien la primera cuota.'}
            </p>
            <InstallmentPlans items={plans} />
          </Card>
        )
      })}

      {/* Finan-037: cuentas que financian metas y cómo está repartido su saldo. */}
      {open.some((account) => allocations.data?.some((x) => x.account_id === account.id)) && (
        <Card as="section" aria-labelledby="split-title">
          <h2 id="split-title" className="m-0 text-base font-extrabold">
            Ahorro repartido en metas
          </h2>
          <ul className="m-0 flex list-none flex-col p-0">
            {open.map((account) => {
              const goals = allocations.data?.filter((x) => x.account_id === account.id) ?? []
              if (goals.length === 0) return null
              const split = splitAccount(account.balance, goals)
              return (
                <li
                  key={account.id}
                  className="flex items-center gap-3 border-t border-line py-3 first:border-t-0"
                >
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate font-bold">{account.name}</span>
                    <span
                      className={cn(
                        'text-[13px] text-muted',
                        split.unassigned < 0 && 'font-bold text-over',
                      )}
                    >
                      {goals.length === 1 ? '1 meta' : `${goals.length} metas`} ·{' '}
                      {split.unassigned < 0
                        ? `asignaste ${formatMoney(-split.unassigned, 'CLP')} de más`
                        : split.unassigned > 0
                          ? `sin asignar ${formatMoney(split.unassigned, 'CLP')}`
                          : 'todo repartido'}
                    </span>
                  </span>
                  <Button
                    variant="secondary"
                    className="shrink-0"
                    aria-label={`Repartir ${account.name}`}
                    onClick={() => setSplitting(account)}
                  >
                    Repartir
                  </Button>
                </li>
              )
            })}
          </ul>
        </Card>
      )}
      {splitting && (
        <AllocationDialog
          account={splitting}
          goals={allocations.data?.filter((x) => x.account_id === splitting.id) ?? []}
          onClose={() => setSplitting(null)}
        />
      )}

      {closed.length > 0 && (
        <Card as="section" aria-labelledby="closed-title">
          <h2 id="closed-title" className="m-0 text-sm font-extrabold text-muted">
            Archivadas
          </h2>
          <AccountList accounts={closed} onSelect={setEditing} />
        </Card>
      )}

      {editing && (
        <AccountDialog
          spaceId={space.id}
          account={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  )
}
