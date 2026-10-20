import type { Account } from '@/features/accounts/api'
import type { Installment } from '@/features/transactions/api'
import { installmentAmount, installmentNumber } from '@/lib/installments'
import { addMonths, type Month } from '@/lib/month'

/**
 * Cuánto se factura en cuotas cada mes desde `from` (Finan-043), con las compras vigentes que
 * entrega `api.installments` para ese mes. Mismo cálculo que la base (`installment_amount`).
 */
export function installmentForecast(
  plans: Installment[],
  from: Month,
  months = 6,
): { month: Month; amount: number }[] {
  return Array.from({ length: months }, (_, index) => {
    const month = addMonths(from, index)
    const amount = plans.reduce(
      (total, plan) =>
        total +
        installmentAmount(
          plan.total,
          plan.installments,
          installmentNumber(plan.installments_from, month),
        ),
      0,
    )
    return { month, amount }
  })
}

/** Cupo usado (la deuda) y lo disponible de una tarjeta; sin cupo, `available` es null. */
export function cardUsage(card: Account) {
  const used = Math.max(-card.balance, 0)
  return {
    used,
    limit: card.credit_limit,
    available: card.credit_limit != null ? card.credit_limit + card.balance : null,
  }
}
