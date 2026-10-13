import { useState } from 'react'
import { PageError, PageLoading } from '@/components/layout/PageStatus'
import { Amount } from '@/components/ui/Amount'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Icon } from '@/components/ui/Icon'
import { useAccounts, type Account } from '@/features/accounts/api'
import { AccountDialog } from '@/features/accounts/components/AccountDialog'
import { AccountList } from '@/features/accounts/components/AccountList'
import { PocketCard } from '@/features/accounts/components/PocketCard'
import { PageTitle } from '@/features/help/components/PageTitle'
import { useActiveSpace } from '@/features/space/active-space'
import { errorMessage } from '@/lib/api-error'

const sum = (accounts: Account[]) => accounts.reduce((total, account) => total + account.balance, 0)

/** Cuentas del espacio activo: saldos, deuda de crédito y cuentas archivadas. */
export function AccountsPage() {
  const { space } = useActiveSpace()
  const accounts = useAccounts(space.id)
  const [editing, setEditing] = useState<Account | 'new' | null>(null)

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
  const onBudget = [...open, ...(pocket ? [pocket] : [])].filter((account) => account.on_budget)
  const tracking = open.filter((account) => !account.on_budget)
  const debt = -sum(open.filter((account) => account.type === 'credit' && account.balance < 0))

  return (
    <>
      <header className="flex items-center justify-between gap-3">
        <PageTitle topic="accounts">Cuentas</PageTitle>
        <Button onClick={() => setEditing('new')}>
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
              Deuda en crédito: <Amount value={debt} className="font-bold" />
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
        <Card as="section" aria-label="Cuentas abiertas">
          <AccountList accounts={open} onSelect={setEditing} />
        </Card>
      )}

      <PocketCard spaceId={space.id} pocket={pocket} />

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
