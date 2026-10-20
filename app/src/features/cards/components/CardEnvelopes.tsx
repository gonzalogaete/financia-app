import { Link } from '@tanstack/react-router'
import { Amount } from '@/components/ui/Amount'
import { Card } from '@/components/ui/Card'
import { Icon } from '@/components/ui/Icon'
import { ProgressBar } from '@/components/ui/ProgressBar'
import type { Account } from '@/features/accounts/api'
import { formatMoney } from '@/lib/money'
import { cardUsage } from '../forecast'

/**
 * Sobres de tarjeta en Presupuesto (Finan-043): uno por tarjeta, con el cupo como tope y el cupo
 * usado (la deuda) como lo gastado. Se arman solos desde la tarjeta y no suman a los totales del
 * mes: las compras ya cuentan en su sobre. Tocar uno abre la tarjeta.
 */
export function CardEnvelopes({
  cards,
  onAddLimit,
}: {
  cards: Account[]
  /** Abre la tarjeta para ponerle el cupo. */
  onAddLimit: (card: Account) => void
}) {
  if (cards.length === 0) return null
  return (
    <Card as="section" aria-labelledby="card-envelopes-title">
      <div className="flex flex-col">
        <h2 id="card-envelopes-title" className="m-0 text-base font-extrabold">
          Tarjetas
        </h2>
        <span className="text-[13px] text-muted">
          Cupo usado hoy. No suma al presupuesto del mes: tus compras ya cuentan en su sobre.
        </span>
      </div>
      <ul className="m-0 flex list-none flex-col p-0">
        {cards.map((card) => {
          const { used, limit, available } = cardUsage(card)
          return (
            <li
              key={card.id}
              className="flex flex-col gap-2 border-t border-line py-3 first:border-t-0"
            >
              <Link
                to="/tarjetas/$accountId"
                params={{ accountId: card.id }}
                className="flex flex-col gap-2 text-ink no-underline focus-visible:outline-2 focus-visible:outline-accent"
              >
                <span className="flex items-center justify-between gap-3">
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-tile bg-accent-soft text-accent-strong">
                      <Icon name="bank" size={18} />
                    </span>
                    <span className="truncate font-bold">{card.name}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1">
                    <Amount value={limit ?? used} className="font-extrabold" />
                    <span aria-hidden="true" className="text-muted">
                      ›
                    </span>
                  </span>
                </span>
                {limit != null ? (
                  <>
                    <ProgressBar label={`Cupo usado de ${card.name}`} spent={used} budget={limit} />
                    <span className="flex flex-wrap justify-between gap-x-3 text-[13px] text-muted">
                      <span>Usado {formatMoney(used, 'CLP')}</span>
                      <span
                        className={available != null && available < 0 ? 'font-bold text-over' : ''}
                      >
                        Quedan {formatMoney(available ?? 0, 'CLP')}
                      </span>
                    </span>
                  </>
                ) : (
                  <span className="text-[13px] text-muted">Debes {formatMoney(used, 'CLP')}</span>
                )}
              </Link>
              {limit == null && (
                <button
                  type="button"
                  onClick={() => onAddLimit(card)}
                  className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-tile border border-dashed border-accent bg-accent-soft/40 px-3 text-sm font-extrabold text-accent-strong focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <Icon name="plus" size={16} />
                  Agrega el cupo de {card.name}
                </button>
              )}
            </li>
          )
        })}
      </ul>
    </Card>
  )
}
