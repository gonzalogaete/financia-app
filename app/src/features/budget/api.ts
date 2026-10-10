import {
  keepPreviousData,
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { mySpacesQueryOptions, spaceQueryKey } from '@/features/space/api'
import { ApiError, ensureOk, unwrap } from '@/lib/api-error'
import { api } from '@/lib/supabase'
import type { BudgetLine, Income, PayRuleKind } from './model'

function first<T>(rows: T[], message = 'No pudimos guardar los cambios. Inténtalo de nuevo.'): T {
  const [row] = rows
  if (!row) throw new ApiError(message)
  return row
}

// ── Período ────────────────────────────────────────────────────────────────────────────────

/** Período del espacio que contiene `date` (por defecto, hoy en Chile). La API lo crea si falta. */
export function usePeriod(spaceId: string, date?: string) {
  return useQuery({
    queryKey: spaceQueryKey(spaceId, 'period', date ?? 'today'),
    queryFn: async () =>
      first(
        unwrap(
          await api().rpc(
            'period_for',
            date ? { p_space_id: spaceId, p_date: date } : { p_space_id: spaceId },
          ),
        ),
        'No pudimos abrir el período. Inténtalo de nuevo.',
      ),
    // Al cambiar de mes se mantiene el anterior mientras carga.
    placeholderData: keepPreviousData,
  })
}

/** Período que financia un pago en `date` (`period_funded_by`; no crea el período). */
export function useFundedPeriod(spaceId: string, date: string | undefined) {
  return useQuery({
    queryKey: spaceQueryKey(spaceId, 'funded-period', date ?? ''),
    queryFn: async () =>
      first(
        unwrap(await api().rpc('period_funded_by', { p_space_id: spaceId, p_date: date ?? '' })),
        'No pudimos calcular el período de esa fecha.',
      ),
    enabled: !!date,
  })
}

const summaryKey = (spaceId: string, periodId: string) =>
  spaceQueryKey(spaceId, 'budget-summary', periodId)
const linesKey = (spaceId: string, periodId: string) =>
  spaceQueryKey(spaceId, 'budget-lines', periodId)
const incomesKey = (spaceId: string, periodId: string) =>
  spaceQueryKey(spaceId, 'incomes', periodId)

export function useBudgetSummary(spaceId: string, periodId: string | undefined) {
  return useQuery({
    queryKey: summaryKey(spaceId, periodId ?? ''),
    queryFn: async () =>
      first(unwrap(await api().rpc('budget_summary', { p_period_id: periodId ?? '' }))),
    enabled: !!periodId,
  })
}

export function budgetLinesQueryOptions(spaceId: string, periodId: string) {
  return queryOptions({
    queryKey: linesKey(spaceId, periodId),
    queryFn: async (): Promise<BudgetLine[]> =>
      unwrap(await api().rpc('budget_lines', { p_period_id: periodId })),
  })
}

/** Monto asignado de cada sobre activo en el período (0 si no tiene). */
export function useBudgetLines(spaceId: string, periodId: string | undefined) {
  return useQuery({ ...budgetLinesQueryOptions(spaceId, periodId ?? ''), enabled: !!periodId })
}

/**
 * Asigna un monto a un sobre. Optimista: la línea cambia al tiro y, si la API falla, vuelve al
 * monto anterior. Al terminar se refresca "Por asignar".
 */
export function useSetAllocation(spaceId: string, periodId: string) {
  const queryClient = useQueryClient()
  const key = linesKey(spaceId, periodId)
  return useMutation({
    mutationFn: async ({ envelopeId, amount }: { envelopeId: string; amount: number }) =>
      first(
        unwrap(
          await api().rpc('set_allocation', {
            p_period_id: periodId,
            p_envelope_id: envelopeId,
            p_amount: amount,
          }),
        ),
      ),
    onMutate: async ({ envelopeId, amount }) => {
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData<BudgetLine[]>(key)
      queryClient.setQueryData<BudgetLine[]>(key, (lines) =>
        lines?.map((line) =>
          line.envelope_id === envelopeId ? { ...line, allocated: amount } : line,
        ),
      )
      return { previous }
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous)
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: key }),
        queryClient.invalidateQueries({ queryKey: summaryKey(spaceId, periodId) }),
      ]),
  })
}

// ── Ingresos ───────────────────────────────────────────────────────────────────────────────

export function useIncomes(spaceId: string, periodId: string) {
  return useQuery({
    queryKey: incomesKey(spaceId, periodId),
    queryFn: async (): Promise<Income[]> =>
      unwrap(await api().rpc('period_incomes', { p_period_id: periodId })),
  })
}

/** Tras cambiar un ingreso se refrescan los ingresos y "Por asignar". */
function useRefreshIncomes(spaceId: string, periodId: string) {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: incomesKey(spaceId, periodId) }),
      queryClient.invalidateQueries({ queryKey: summaryKey(spaceId, periodId) }),
    ])
}

export interface IncomeInput {
  id?: string
  userId?: string
  label: string
  expectedAmount: number
}

export function useUpsertIncome(spaceId: string, periodId: string) {
  const refresh = useRefreshIncomes(spaceId, periodId)
  return useMutation({
    mutationFn: async ({ id, userId, label, expectedAmount }: IncomeInput) =>
      first(
        unwrap(
          await api().rpc('upsert_income', {
            p_period_id: periodId,
            ...(id ? { p_id: id } : {}),
            ...(userId ? { p_user_id: userId } : {}),
            p_label: label,
            p_expected_amount: expectedAmount,
          }),
        ),
      ),
    onSuccess: refresh,
  })
}

export interface ConfirmIncomeInput {
  id: string
  amount: number
  on: string
  move?: boolean
}

export function useConfirmIncome(spaceId: string, periodId: string) {
  const refresh = useRefreshIncomes(spaceId, periodId)
  return useMutation({
    mutationFn: async ({ id, amount, on, move }: ConfirmIncomeInput) =>
      first(
        unwrap(
          await api().rpc('confirm_income', {
            p_income_id: id,
            p_received_amount: amount,
            p_received_on: on,
            // Mueve el ingreso al período que financia la fecha recibida (si se pidió).
            ...(move ? { p_move_period: true } : {}),
          }),
        ),
      ),
    onSuccess: refresh,
  })
}

export function useUnconfirmIncome(spaceId: string, periodId: string) {
  const refresh = useRefreshIncomes(spaceId, periodId)
  return useMutation({
    mutationFn: async (id: string) =>
      first(unwrap(await api().rpc('unconfirm_income', { p_income_id: id }))),
    onSuccess: refresh,
  })
}

export function useDeleteIncome(spaceId: string, periodId: string) {
  const refresh = useRefreshIncomes(spaceId, periodId)
  return useMutation({
    mutationFn: async (id: string) =>
      ensureOk(await api().rpc('delete_income', { p_income_id: id })),
    onSuccess: refresh,
  })
}

// ── Reglas de pago y ciclo ─────────────────────────────────────────────────────────────────

const payRulesKey = (spaceId: string) => spaceQueryKey(spaceId, 'pay-rules')

export function usePayRules(spaceId: string) {
  return useQuery({
    queryKey: payRulesKey(spaceId),
    queryFn: async () => unwrap(await api().rpc('pay_rules', { p_space_id: spaceId })),
  })
}

export interface PayRuleInput {
  rule: PayRuleKind
  day: number | null
  label: string
  expectedAmount: number
}

/** Guarda la regla de pago de quien llama en el espacio. */
export function useSetPayRule(spaceId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ rule, day, label, expectedAmount }: PayRuleInput) =>
      first(
        unwrap(
          await api().rpc('set_pay_rule', {
            p_space_id: spaceId,
            p_rule: rule,
            // Sin día en "Último día hábil" (ni en "Variable" si no se escribió).
            ...(day === null ? {} : { p_day: day }),
            p_label: label,
            p_expected_amount: expectedAmount,
          }),
        ),
      ),
    // La API recalcula los ingresos esperados de los períodos vigentes con la regla nueva.
    onSuccess: () =>
      Promise.all(
        [
          payRulesKey(spaceId),
          spaceQueryKey(spaceId, 'incomes'),
          spaceQueryKey(spaceId, 'budget-summary'),
        ].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
      ),
  })
}

/** Cambia el ciclo del espacio (solo el owner). Afecta a los períodos futuros. */
export function useUpdateCycle(spaceId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ startDay, lookahead }: { startDay: number; lookahead: number }) =>
      first(
        unwrap(
          await api().rpc('update_cycle', {
            p_space_id: spaceId,
            p_cycle_start_day: startDay,
            p_income_lookahead_days: lookahead,
          }),
        ),
      ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: mySpacesQueryOptions.queryKey }),
  })
}
