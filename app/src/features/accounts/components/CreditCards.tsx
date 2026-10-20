import { Amount } from '@/components/ui/Amount'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Icon } from '@/components/ui/Icon'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { formatMoney } from '@/lib/money'
import type { Account } from '../api'

/**
 * Tarjetas de crédito aparte de tu dinero (Finan-042): cuánto debes, el cupo disponible y "Pagar".
 * Tocar la tarjeta la edita (ahí va el cupo y el día de facturación).
 */
export function CreditCards({
  cards,
  onSelect,
  onPay,
}: {
  cards: Account[]
  onSelect: (card: Account) => void
  onPay: (card: Account) => void
}) {
  const debt = cards.reduce((total, card) => total + Math.max(-card.balance, 0), 0)
  const withLimit = cards.filter((card) => card.credit_limit)
  const available = withLimit.reduce(
    (total, card) => total + (card.credit_limit ?? 0) + card.balance,
    0,
  )

  return (
    <Card as="section" aria-labelledby="cards-title">
      <div className="flex items-start justify-between gap-3">
        <h2 id="cards-title" className="m-0 text-base font-extrabold">
          Tarjetas de crédito
        </h2>
        <span className="flex shrink-0 flex-col items-end">
          <Amount value={debt} className="font-extrabold" />
          <span className="text-[11px] text-muted">deuda</span>
        </span>
      </div>
      {withLimit.length > 0 && (
        <p className="m-0 text-[13px] text-muted">
          Cupo disponible <strong className="text-ink">{formatMoney(available, 'CLP')}</strong>
        </p>
      )}
      <ul className="m-0 flex list-none flex-col p-0">
        {cards.map((card) => {
          const owed = Math.max(-card.balance, 0)
          return (
            <li
              key={card.id}
              className="flex flex-col gap-2 border-t border-line py-3 first:border-t-0"
            >
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onSelect(card)}
                  className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 bg-transparent p-0 text-left text-ink focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-tile bg-accent-soft text-accent-strong">
                    <Icon name="bank" />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate font-bold">{card.name}</span>
                    <span className="truncate text-[13px] text-muted">
                      {card.balance > 0
                        ? `A favor ${formatMoney(card.balance, 'CLP')}`
                        : `Debes ${formatMoney(owed, 'CLP')}`}
                    </span>
                  </span>
                </button>
                {owed > 0 && (
                  <Button
                    variant="secondary"
                    className="shrink-0"
                    aria-label={`Pagar ${card.name}`}
                    onClick={() => onPay(card)}
                  >
                    Pagar
                  </Button>
                )}
              </div>
              {card.credit_limit ? (
                <>
                  <ProgressBar
                    label={`Cupo usado de ${card.name}`}
                    spent={owed}
                    budget={card.credit_limit}
                  />
                  <span className="text-[13px] text-muted">
                    Disponible {formatMoney(card.credit_limit + card.balance, 'CLP')} de{' '}
                    {formatMoney(card.credit_limit, 'CLP')}
                  </span>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => onSelect(card)}
                  className="cursor-pointer self-start bg-transparent p-0 text-[13px] font-bold text-accent"
                >
                  Agrega el cupo para ver lo disponible
                </button>
              )}
            </li>
          )
        })}
      </ul>
    </Card>
  )
}
