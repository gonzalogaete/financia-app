import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { spaceQueryKey } from '@/features/space/api'
import { ensureOk, unwrap } from '@/lib/api-error'
import { api } from '@/lib/supabase'

/**
 * Un miembro en el mes del Hogar (`api.household_month`): su % (puntos base, 10000 = 100%), si lo
 * fijó o acepta la propuesta, cuánto le toca y cuánto lleva. Nunca trae sueldos.
 */
export interface HouseholdMember {
  user_id: string
  display_name: string | null
  share_bp: number
  is_custom: boolean
  required: number
  contributed: number
  is_me: boolean
  total_required: number
  shares_ok: boolean
}

export interface Contribution {
  id: string
  date: string
  amount: number
  user_id: string
  user_name: string | null
  /** Solo en los aportes propios. */
  from_account_name: string | null
  to_account_name: string | null
  is_mine: boolean
}

export const householdMonthKey = (householdId: string, month: string) =>
  spaceQueryKey(householdId, 'household-month', month)

export function useHouseholdMonth(householdId: string | undefined, month: string) {
  return useQuery({
    queryKey: householdMonthKey(householdId ?? 'none', month),
    queryFn: async (): Promise<HouseholdMember[]> =>
      unwrap(await api().rpc('household_month', { p_space_id: householdId ?? '', p_month: month })),
    enabled: Boolean(householdId),
  })
}

export function useContributions(householdId: string, month: string) {
  return useQuery({
    queryKey: spaceQueryKey(householdId, 'contributions', month),
    queryFn: async (): Promise<Contribution[]> =>
      unwrap(await api().rpc('contributions', { p_household_id: householdId, p_month: month })),
  })
}

/** Un aporte mueve dinero entre el Personal y el Hogar: se refrescan todos los espacios. */
function useRefreshAll() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: ['space'] })
}

/** Fijar mi % desde este mes (`null` = aceptar la propuesta). */
export function useSetMyShare(householdId: string) {
  const refresh = useRefreshAll()
  return useMutation({
    mutationFn: async (shareBp: number | null) =>
      ensureOk(
        await api().rpc('set_my_share', {
          p_space_id: householdId,
          // PostgREST: null explícito vuelve a la propuesta.
          p_share_bp: shareBp as number,
        }),
      ),
    onSuccess: refresh,
  })
}

export interface ContributionInput {
  amount: number
  /** null = dinero sin cuenta (del Personal o del Hogar). */
  fromAccountId: string | null
  toAccountId: string | null
  date: string
}

export function useRecordContribution(householdId: string) {
  const refresh = useRefreshAll()
  return useMutation({
    mutationFn: async (input: ContributionInput) =>
      unwrap(
        await api().rpc('record_contribution', {
          p_household_id: householdId,
          p_amount: input.amount,
          p_from_account_id: input.fromAccountId ?? undefined,
          p_to_account_id: input.toAccountId ?? undefined,
          p_date: input.date,
        }),
      ),
    onSuccess: refresh,
  })
}

export function useReverseContribution() {
  const refresh = useRefreshAll()
  return useMutation({
    mutationFn: async (id: string) =>
      ensureOk(await api().rpc('reverse_contribution', { p_id: id })),
    onSuccess: refresh,
  })
}
