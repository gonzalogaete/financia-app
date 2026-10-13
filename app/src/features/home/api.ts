import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { meQueryOptions } from '@/features/household/api'
import { spaceQueryKey } from '@/features/space/api'
import { ensureOk, unwrap } from '@/lib/api-error'
import { currentMonth, type Month } from '@/lib/month'
import { api } from '@/lib/supabase'

/** Resumen del espacio para el Home (`api.home`). El sueldo solo viene en el espacio Personal. */
export interface HomeSummary {
  month: string
  balance: number
  credit_debt: number
  tracking_balance: number
  account_count: number
  budgeted: number
  spent: number
  available: number
  envelope_count: number
  overspent_count: number
  month_income: number
  month_expense: number
  prev_month: string
  prev_income: number
  prev_expense: number
  uncategorized_count: number
  /** Sobres de pago único del mes que aún no se pagan, y cuánto suman. */
  pending_payments: number
  pending_amount: number
  salary: number | null
  pay_date: string | null
  income_received: boolean
  awaiting_income: boolean
  uf_value: number | null
  uf_date: string | null
  usd_value: number | null
  usd_date: string | null
}

export function useHome(spaceId: string, month: Month) {
  return useQuery({
    queryKey: spaceQueryKey(spaceId, 'home', month),
    queryFn: async (): Promise<HomeSummary | null> => {
      const [row] = unwrap(await api().rpc('home', { p_space_id: spaceId, p_month: month }))
      return row ?? null
    },
  })
}

export interface Salary {
  amount: number
  pay_day: number
  effective_from: string
}

const salaryKey = ['salary'] as const

/** Sueldo vigente, privado (`api.my_salary`). */
export function useMySalary() {
  return useQuery({
    queryKey: salaryKey,
    queryFn: async (): Promise<Salary | null> => unwrap(await api().rpc('my_salary'))[0] ?? null,
  })
}

export function useSetSalary() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ amount, payDay }: { amount: number; payDay: number }) =>
      ensureOk(await api().rpc('set_salary', { p_amount: amount, p_pay_day: payDay })),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: salaryKey }),
        queryClient.invalidateQueries({ queryKey: ['space'] }),
      ]),
  })
}

/** Cierra el primer ingreso: desde aquí la app entra directo al Home. */
export function useCompleteOnboarding() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => ensureOk(await api().rpc('complete_onboarding')),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: meQueryOptions.queryKey }),
  })
}

/** UF del día (CMF), para mostrar el equivalente en pesos de un monto en UF. */
export function useUfValue(spaceId: string): number | null {
  const home = useHome(spaceId, currentMonth())
  const value = home.data?.uf_value
  return value == null ? null : Number(value)
}
