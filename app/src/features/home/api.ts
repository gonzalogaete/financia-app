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
  /** Cuotas de tarjeta que se facturan este mes (ya incluidas en lo gastado) y el próximo. */
  installments_month: number
  installments_next: number
  /** Cupo total y disponible de las tarjetas (null si ninguna tiene cupo). El saldo no las resta. */
  credit_limit: number | null
  credit_available: number | null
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

/** Un mes del flujo (`api.cash_flow`): lo que entró, lo que salió y el saldo al cierre. */
export interface FlowMonthRow {
  month: string
  income: number
  expense: number
  end_balance: number
}

/** Un día del mes (`api.daily_balance`): lo que entró, lo que salió y el saldo al cierre del día. */
export interface DayRow {
  day: string
  income: number
  expense: number
  balance: number
}

/** Ingresos y gastos de los últimos meses, para el gráfico de barras del Home. */
export function useCashFlow(spaceId: string, months = 6) {
  return useQuery({
    queryKey: spaceQueryKey(spaceId, 'cash-flow', months),
    queryFn: async (): Promise<FlowMonthRow[]> =>
      unwrap(await api().rpc('cash_flow', { p_space_id: spaceId, p_months: months })),
  })
}

/** Saldo día a día del mes, para el gráfico de área del Home. */
export function useDailyBalance(spaceId: string, month: Month) {
  return useQuery({
    queryKey: spaceQueryKey(spaceId, 'daily-balance', month),
    queryFn: async (): Promise<DayRow[]> =>
      unwrap(await api().rpc('daily_balance', { p_space_id: spaceId, p_month: month })),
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
