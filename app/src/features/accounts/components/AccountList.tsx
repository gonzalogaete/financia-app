import { Amount } from '@/components/ui/Amount'
import { Icon } from '@/components/ui/Icon'
import { cn } from '@/lib/cn'
import { formatMoney } from '@/lib/money'
import type { Account } from '../api'
import { ACCOUNT_TYPE_LABEL } from '../labels'

/** Lista de cuentas con su saldo. Cada fila abre la cuenta (si hay `onSelect`). */
export function AccountList({
  accounts,
  onSelect,
}: {
  accounts: Account[]
  onSelect?: (account: Account) => void
}) {
  return (
    <ul className="m-0 flex list-none flex-col p-0">
      {accounts.map((account) => {
        const content = (
          <>
            <span className="flex size-10 shrink-0 items-center justify-center rounded-tile bg-accent-soft text-accent-strong">
              <Icon name="bank" />
            </span>
            <span className="flex min-w-0 flex-1 flex-col text-left">
              <span className="truncate font-bold">{account.name}</span>
              <span className="truncate text-[13px] text-muted">
                {[
                  ACCOUNT_TYPE_LABEL[account.type],
                  account.institution_name,
                  account.reserved > 0 && `${formatMoney(account.reserved, 'CLP')} apartado`,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </span>
            {account.type === 'credit' ? (
              // Una tarjeta muestra lo que debes, no un saldo negativo (Finan-042).
              <span className="flex shrink-0 flex-col items-end">
                <Amount value={Math.max(-account.balance, 0)} className="font-extrabold" />
                <span className="text-[11px] text-muted">
                  {account.balance > 0 ? 'a favor' : 'debes'}
                </span>
              </span>
            ) : (
              <Amount
                value={account.balance}
                className={cn('shrink-0 font-extrabold', account.balance < 0 && 'text-over')}
              />
            )}
          </>
        )
        return (
          <li key={account.id} className="border-t border-line first:border-t-0">
            {onSelect ? (
              <button
                type="button"
                onClick={() => onSelect(account)}
                className="flex min-h-14 w-full cursor-pointer items-center gap-3 bg-transparent py-3 text-ink focus-visible:outline-2 focus-visible:outline-accent"
              >
                {content}
              </button>
            ) : (
              <div className="flex min-h-14 items-center gap-3 py-3">{content}</div>
            )}
          </li>
        )
      })}
    </ul>
  )
}
