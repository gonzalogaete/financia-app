import { cn } from '@/lib/cn'
import { formatMoney } from '@/lib/money'
import type { Account } from '../api'

/**
 * Cómo queda una cuenta después de un movimiento que aún no se confirma: saldo de hoy → saldo
 * después. En crédito se lee como deuda. Avisa si una cuenta de débito queda en negativo.
 */
export function BalancePreview({
  account,
  name,
  delta,
}: {
  /** Sin cuenta (el bolsillo aún no existe): parte de $0. */
  account: Account | undefined
  name: string
  /** Lo que entra (+) o sale (−) de la cuenta. */
  delta: number
}) {
  const before = account?.balance ?? 0
  const after = before + delta
  const credit = account?.type === 'credit'
  const negative = !credit && after < 0
  const show = (value: number) => formatMoney(credit ? Math.max(-value, 0) : value, 'CLP')

  return (
    <span className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
      <span className="text-muted">{credit ? `Deuda de ${name}` : name}</span>
      <span className="tabular-nums">
        <span className="text-muted">{show(before)}</span>
        {' → '}
        <span className={cn('font-extrabold', negative && 'text-over')}>{show(after)}</span>
      </span>
      {negative && (
        <span className="w-full text-[13px] font-bold text-over">
          Quedaría en negativo: revisa el monto o la cuenta.
        </span>
      )}
    </span>
  )
}
