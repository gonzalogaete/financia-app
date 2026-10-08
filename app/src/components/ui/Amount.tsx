import { type Currency, formatMoney } from '@/lib/money'
import { cn } from '@/lib/cn'

export interface AmountProps {
  /** Monto en unidad mínima (entero). */
  value: number
  currency?: Currency
  decimals?: number
  className?: string
}

export function Amount({ value, currency = 'CLP', decimals, className }: AmountProps) {
  return (
    <span className={cn('tabular-nums', className)}>
      {formatMoney(value, currency, { decimals })}
    </span>
  )
}
