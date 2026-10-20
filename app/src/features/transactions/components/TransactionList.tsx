import { Amount } from '@/components/ui/Amount'
import { CategoryIcon } from '@/components/ui/CategoryIcon'
import { Icon, type IconName } from '@/components/ui/Icon'
import { cn } from '@/lib/cn'
import { envelopeTone } from '@/lib/envelope-tone'
import { dayLabel } from '@/lib/month'
import type { Transaction } from '../api'
import { transactionTitle } from '../labels'

const ICON: Record<Transaction['kind'], IconName> = {
  expense: 'cart',
  income: 'trend',
  transfer: 'bank',
  opening: 'wallet',
}

function detail(transaction: Transaction, showAuthor: boolean): string {
  const parts = [
    transaction.installments ? `${transaction.installments} cuotas` : null,
    transaction.kind === 'expense' ? (transaction.envelope_name ?? 'Sin sobre') : null,
    transaction.account_name,
    showAuthor && transaction.created_by_name
      ? `por ${transaction.created_by_name.split(' ')[0]}`
      : null,
  ]
  return parts.filter(Boolean).join(' · ')
}

/** Movimientos agrupados por día. En el Hogar se muestra quién registró cada uno. */
export function TransactionList({
  transactions,
  showAuthor = false,
  onSelect,
}: {
  transactions: Transaction[]
  showAuthor?: boolean
  onSelect?: (transaction: Transaction) => void
}) {
  const days = new Map<string, Transaction[]>()
  for (const transaction of transactions) {
    days.set(transaction.date, [...(days.get(transaction.date) ?? []), transaction])
  }

  return (
    <div className="flex flex-col gap-3">
      {[...days].map(([date, items]) => (
        <section key={date} aria-label={dayLabel(date)} className="flex flex-col">
          <h3 className="m-0 text-[13px] font-extrabold text-muted first-letter:uppercase">
            {dayLabel(date)}
          </h3>
          <ul className="m-0 flex list-none flex-col p-0">
            {items.map((transaction) => {
              const uncategorized = transaction.kind === 'expense' && !transaction.envelope_id
              const content = (
                <>
                  <TransactionTile transaction={transaction} />
                  <span className="flex min-w-0 flex-1 flex-col text-left">
                    <span className="truncate font-bold">{transactionTitle(transaction)}</span>
                    <span
                      className={cn(
                        'truncate text-[13px] text-muted',
                        uncategorized && 'text-warn-ink',
                      )}
                    >
                      {detail(transaction, showAuthor)}
                    </span>
                  </span>
                  <Amount
                    value={transaction.amount}
                    className={cn(
                      'shrink-0 font-extrabold',
                      transaction.kind === 'income' && 'text-income-ink',
                    )}
                  />
                </>
              )
              return (
                <li key={transaction.id} className="border-t border-line first:border-t-0">
                  {onSelect ? (
                    <button
                      type="button"
                      onClick={() => onSelect(transaction)}
                      className="flex min-h-14 w-full cursor-pointer items-center gap-3 bg-transparent py-2.5 text-ink focus-visible:outline-2 focus-visible:outline-accent"
                    >
                      {content}
                    </button>
                  ) : (
                    <div className="flex min-h-14 items-center gap-3 py-2.5">{content}</div>
                  )}
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}

/**
 * Ficha del movimiento: un gasto lleva la inicial y el color de su sobre (ámbar si no tiene); un
 * ingreso, verde; una transferencia, gris.
 */
function TransactionTile({ transaction }: { transaction: Transaction }) {
  if (transaction.kind === 'expense' && transaction.envelope_id) {
    return (
      <CategoryIcon
        label={transaction.envelope_name ?? ''}
        tone={envelopeTone(transaction.envelope_id)}
      />
    )
  }
  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex size-10 shrink-0 items-center justify-center rounded-tile',
        transaction.kind === 'income' && 'bg-income-soft text-income-ink',
        transaction.kind === 'expense' && 'bg-warn-soft text-warn-ink',
        (transaction.kind === 'transfer' || transaction.kind === 'opening') &&
          'bg-env-gray text-env-gray-ink',
      )}
    >
      <Icon name={ICON[transaction.kind]} />
    </span>
  )
}
