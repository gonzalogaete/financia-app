import { firstInstallmentMonth, installmentAmount } from '@/lib/installments'

/**
 * Cuotas de una compra con tarjeta de crédito en el formulario (Finan-038). Mientras la persona no
 * los cambie, `cuota` queda sin definir y `from` en null: se proponen con el monto y el día de
 * facturación. Una cuota borrada a mano queda en null.
 */
export interface InstallmentPlan {
  on: boolean
  count: number
  cuota?: number | null
  from: string | null
}

export const noPlan = (): InstallmentPlan => ({ on: false, count: 3, from: null })

/** Lo que se guarda: total (deuda), número de cuotas, valor de la cuota y mes de la primera. */
export function resolvePlan(
  plan: InstallmentPlan,
  amount: number | null,
  date: string,
  statementDay: number | null,
) {
  const price = amount ?? 0
  const total = plan.cuota !== undefined ? (plan.cuota ?? 0) * plan.count : price
  return {
    count: plan.count,
    total,
    cuota: installmentAmount(total, plan.count, 1),
    interest: Math.max(total - price, 0),
    from: plan.from ?? firstInstallmentMonth(statementDay, date),
  }
}
