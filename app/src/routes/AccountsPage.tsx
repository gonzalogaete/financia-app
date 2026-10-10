import { useId, useState } from 'react'
import { PageError, PageLoading } from '@/components/layout/PageStatus'
import { Amount } from '@/components/ui/Amount'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Dialog } from '@/components/ui/Dialog'
import { Icon } from '@/components/ui/Icon'
import {
  useAccounts,
  useCreateAccount,
  useSetAccountArchived,
  useUpdateAccount,
} from '@/features/accounts/api'
import { AccountForm } from '@/features/accounts/components/AccountForm'
import {
  accountTypeLabel,
  balanceTotals,
  groupByOwner,
  ownerOptions,
  type Account,
} from '@/features/accounts/model'
import { accountToForm, emptyAccountForm } from '@/features/accounts/schema'
import { useMe } from '@/features/household/api'
import { useActiveSpace } from '@/features/space/active-space'
import { useSpaceMembers, type Space } from '@/features/space/api'
import { errorMessage } from '@/lib/api-error'
import { cn } from '@/lib/cn'

const SAVE_ERROR = 'No pudimos guardar la cuenta. Revisa los datos e inténtalo de nuevo.'
const ARCHIVE_ERROR = 'No pudimos archivar la cuenta. Inténtalo de nuevo.'

/** `/cuentas`: cuentas del espacio activo. Se reinicia al cambiar de espacio. */
export function AccountsPage() {
  const { space } = useActiveSpace()
  return <AccountsScreen key={space.id} space={space} />
}

function AccountsScreen({ space }: { space: Space }) {
  const [showArchived, setShowArchived] = useState(false)
  const [editing, setEditing] = useState<Account | 'new' | null>(null)
  const [archiving, setArchiving] = useState<Account | null>(null)
  const accounts = useAccounts(space.id, showArchived)
  const me = useMe()
  const shared = space.kind === 'shared'
  const members = useSpaceMembers(space.id, shared)
  const create = useCreateAccount(space.id)
  const update = useUpdateAccount(space.id)
  const archive = useSetAccountArchived(space.id)

  const all = accounts.data ?? []
  const active = all.filter((account) => !account.archived_at)
  const archived = all.filter((account) => account.archived_at)

  const openForm = (target: Account | 'new') => {
    create.reset()
    update.reset()
    setEditing(target)
  }
  const saving = editing === 'new' ? create : update
  const addButton = (
    <Button onClick={() => openForm('new')}>
      <Icon name="plus" size={18} strokeWidth={2.4} />
      Agregar cuenta
    </Button>
  )

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <p className="m-0 text-[13px] font-semibold text-muted">
            {shared ? space.name : 'Personal'}
          </p>
          <h1 className="m-0 font-display text-3xl font-bold tracking-tight">Cuentas</h1>
        </div>
        {active.length > 0 && addButton}
      </header>

      {accounts.isPending && <PageLoading />}
      {accounts.isError && (
        <PageError message={errorMessage(accounts.error)} onRetry={() => void accounts.refetch()} />
      )}

      {accounts.isSuccess && active.length === 0 && (
        <Card as="section" aria-label="Sin cuentas" className="items-start">
          <p className="m-0 font-extrabold">Aún no tienes cuentas</p>
          <p className="m-0 text-sm text-muted">
            Agrega tus cuentas corrientes, tarjetas, CuentaRUT o billeteras.
          </p>
          {addButton}
        </Card>
      )}

      {accounts.isSuccess && active.length > 0 && <BalanceTotals accounts={active} />}

      {accounts.isSuccess &&
        active.length > 0 &&
        (shared ? (
          groupByOwner(active, me.data?.id).map((group) => (
            <AccountList
              key={group.key}
              title={group.label}
              accounts={group.accounts}
              onEdit={openForm}
              onArchive={(account) => {
                archive.reset()
                setArchiving(account)
              }}
            />
          ))
        ) : (
          <AccountList
            title="Tus cuentas"
            accounts={active}
            onEdit={openForm}
            onArchive={(account) => {
              archive.reset()
              setArchiving(account)
            }}
          />
        ))}

      {accounts.isSuccess && (
        <div className="flex flex-col gap-3">
          <Button
            variant="ghost"
            className="self-start"
            aria-expanded={showArchived}
            onClick={() => setShowArchived((value) => !value)}
          >
            {showArchived ? 'Ocultar archivadas' : 'Ver archivadas'}
          </Button>
          {showArchived && (
            <AccountList
              title="Archivadas"
              accounts={archived}
              emptyText="No tienes cuentas archivadas."
              onUnarchive={(account) => archive.mutate({ id: account.id, archived: false })}
              busy={archive.isPending}
            />
          )}
          {!archiving && archive.isError && (
            <p role="alert" className="m-0 rounded-tile bg-warn-soft p-3 text-sm text-warn-ink">
              {errorMessage(archive.error, 'No pudimos desarchivar la cuenta. Inténtalo de nuevo.')}
            </p>
          )}
        </div>
      )}

      {editing && (
        <Dialog
          title={editing === 'new' ? 'Nueva cuenta' : 'Editar cuenta'}
          onClose={() => setEditing(null)}
        >
          {shared && members.isPending ? (
            <PageLoading />
          ) : shared && members.isError ? (
            <PageError
              message={errorMessage(members.error)}
              onRetry={() => void members.refetch()}
            />
          ) : (
            <AccountForm
              spaceKind={space.kind}
              defaultValues={
                editing === 'new' ? emptyAccountForm(me.data?.id ?? '') : accountToForm(editing)
              }
              ownerOptions={ownerOptions(members.data ?? [], me.data?.id)}
              submitLabel={editing === 'new' ? 'Agregar cuenta' : 'Guardar cambios'}
              pending={saving.isPending}
              apiError={saving.isError ? errorMessage(saving.error, SAVE_ERROR) : undefined}
              onCancel={() => setEditing(null)}
              onSubmit={(fields) => {
                const done = { onSuccess: () => setEditing(null) }
                if (editing === 'new') create.mutate(fields, done)
                else update.mutate({ id: editing.id, fields }, done)
              }}
            />
          )}
        </Dialog>
      )}

      {archiving && (
        <Dialog title={`¿Archivar ${archiving.name}?`} onClose={() => setArchiving(null)}>
          <p className="m-0 text-sm text-muted">
            Dejará de aparecer en tus cuentas. Puedes verla y desarchivarla en “Ver archivadas”.
          </p>
          {archive.isError && (
            <p role="alert" className="m-0 rounded-tile bg-warn-soft p-3 text-sm text-warn-ink">
              {errorMessage(archive.error, ARCHIVE_ERROR)}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button
              disabled={archive.isPending}
              onClick={() =>
                archive.mutate(
                  { id: archiving.id, archived: true },
                  { onSuccess: () => setArchiving(null) },
                )
              }
            >
              {archive.isPending ? 'Archivando…' : 'Archivar'}
            </Button>
            <Button variant="ghost" onClick={() => setArchiving(null)}>
              Cancelar
            </Button>
          </div>
        </Dialog>
      )}
    </>
  )
}

interface AccountListProps {
  title: string
  accounts: Account[]
  emptyText?: string
  busy?: boolean
  onEdit?: (account: Account) => void
  onArchive?: (account: Account) => void
  onUnarchive?: (account: Account) => void
}

function AccountList({ title, accounts, emptyText, busy, ...actions }: AccountListProps) {
  const headingId = useId()
  return (
    <Card as="section" aria-labelledby={headingId} className="gap-0 py-2">
      <h2 id={headingId} className="m-0 py-2 text-sm font-extrabold text-muted">
        {title}
      </h2>
      {accounts.length === 0 && <p className="m-0 py-2 text-sm text-muted">{emptyText}</p>}
      <ul className="m-0 flex list-none flex-col p-0">
        {accounts.map((account) => (
          <li
            key={account.id}
            className="flex flex-wrap items-center gap-3 border-t border-line py-3 first:border-t-0"
          >
            <span
              aria-hidden="true"
              className="flex size-10 shrink-0 items-center justify-center rounded-tile bg-env-violet text-env-violet-ink"
            >
              <Icon name="bank" />
            </span>
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate font-extrabold">{account.name}</span>
              <span className="truncate text-sm text-muted">
                {account.institution_name} · {accountTypeLabel(account.type)} · {account.currency}
              </span>
            </div>
            <Amount
              value={account.balance}
              currency={account.currency}
              className={cn('font-extrabold', account.balance < 0 && 'text-over')}
            />
            <div className="flex gap-1">
              {actions.onEdit && (
                <Button
                  variant="ghost"
                  aria-label={`Editar ${account.name}`}
                  onClick={() => actions.onEdit?.(account)}
                >
                  Editar
                </Button>
              )}
              {actions.onArchive && (
                <Button
                  variant="ghost"
                  aria-label={`Archivar ${account.name}`}
                  onClick={() => actions.onArchive?.(account)}
                >
                  Archivar
                </Button>
              )}
              {actions.onUnarchive && (
                <Button
                  variant="secondary"
                  disabled={busy}
                  aria-label={`Desarchivar ${account.name}`}
                  onClick={() => actions.onUnarchive?.(account)}
                >
                  Desarchivar
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </Card>
  )
}

/** Saldo total del espacio: en pesos y, aparte, el de las cuentas en dólares. */
function BalanceTotals({ accounts }: { accounts: Account[] }) {
  const totals = balanceTotals(accounts)
  return (
    <Card as="section" aria-label="Saldo total" className="gap-1">
      <span className="text-sm font-bold text-muted">Saldo total</span>
      <Amount value={totals.CLP} className="font-display text-3xl font-bold" />
      {totals.USD !== null && (
        <span className="text-sm text-muted">
          En dólares: <Amount value={totals.USD} currency="USD" className="font-bold text-ink" />
        </span>
      )}
    </Card>
  )
}
