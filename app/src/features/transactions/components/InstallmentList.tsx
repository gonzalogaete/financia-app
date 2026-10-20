import { Amount } from '@/components/ui/Amount'
import { CategoryIcon } from '@/components/ui/CategoryIcon'
import { Icon } from '@/components/ui/Icon'
import { envelopeTone } from '@/lib/envelope-tone'
import { formatMoney } from '@/lib/money'
import { monthLabel } from '@/lib/month'
import type { Installment } from '../api'

/** Nombre de la compra: a quién se le compró, la nota o, si no hay, "Compra en cuotas". */
const installmentTitle = (item: Installment) => item.payee_name ?? item.notes ?? 'Compra en cuotas'

/** Mes corto: 'marzo de 2027' → 'marzo 2027'. */
const shortMonth = (month: string) => monthLabel(month).replace(' de ', ' ')

/**
 * Cuotas que se facturan en un mes (Finan-038): una fila por compra, con la cuota de ese mes. Las
 * compras siguen en Movimientos en el día en que se hicieron, por el total.
 */
export function InstallmentList({
  items,
  showAccount = true,
}: {
  items: Installment[]
  showAccount?: boolean
}) {
  return (
    <ul className="m-0 flex list-none flex-col p-0">
      {items.map((item) => (
        <li
          key={item.id}
          className="flex min-h-14 items-center gap-3 border-t border-line py-2.5 first:border-t-0"
        >
          <InstallmentTile item={item} />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate font-bold">{installmentTitle(item)}</span>
            <span className="truncate text-[13px] text-muted">
              {[
                `Cuota ${item.installment_no} de ${item.installments}`,
                item.envelope_name ?? 'Sin sobre',
                showAccount ? item.account_name : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </span>
          </span>
          <Amount value={-item.month_amount} className="shrink-0 font-extrabold" />
        </li>
      ))}
    </ul>
  )
}

/** Compras en cuotas de una tarjeta: en qué cuota va, cuánto falta y cuándo termina. */
export function InstallmentPlans({ items }: { items: Installment[] }) {
  return (
    <ul className="m-0 flex list-none flex-col p-0">
      {items.map((item) => {
        const started = item.installment_no != null
        return (
          <li
            key={item.id}
            className="flex items-center gap-3 border-t border-line py-2.5 first:border-t-0"
          >
            <InstallmentTile item={item} />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate font-bold">{installmentTitle(item)}</span>
              <span className="text-[13px] text-muted">
                {started
                  ? `Va en la ${item.installment_no} de ${item.installments}`
                  : `${item.installments} cuotas desde ${shortMonth(item.installments_from)}`}
                {' · termina en '}
                {shortMonth(item.last_month)}
              </span>
            </span>
            <span className="flex shrink-0 flex-col items-end">
              <Amount value={item.remaining} className="font-extrabold" />
              <span className="text-[11px] text-muted">de {formatMoney(item.total, 'CLP')}</span>
            </span>
          </li>
        )
      })}
    </ul>
  )
}

function InstallmentTile({ item }: { item: Installment }) {
  if (item.envelope_id) {
    return <CategoryIcon label={item.envelope_name ?? ''} tone={envelopeTone(item.envelope_id)} />
  }
  return (
    <span
      aria-hidden="true"
      className="flex size-10 shrink-0 items-center justify-center rounded-tile bg-warn-soft text-warn-ink"
    >
      <Icon name="bank" />
    </span>
  )
}
