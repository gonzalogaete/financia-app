import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { spaceQueryKey } from '@/features/space/api'
import { ensureOk, unwrap } from '@/lib/api-error'
import { api } from '@/lib/supabase'

export type GoalCurrency = 'CLP' | 'UF'

/**
 * Meta de ahorro con su avance y proyección (`api.goals`). Montos en CLP; una meta en UF trae
 * `target_amount` en UF y `target_clp` convertido con la UF de hoy. Lo que no aplica viene null.
 */
export interface Goal {
  id: string
  name: string
  currency: GoalCurrency
  target_amount: number | null
  target_date: string | null
  monthly_amount: number | null
  account_id: string | null
  account_name: string | null
  saved: number
  my_saved: number
  target_clp: number | null
  progress: number | null
  months_left: number | null
  needed_monthly: number | null
  months_to_goal: number | null
  pace_monthly: number | null
  months_at_pace: number | null
  projected_at_date: number | null
  created_at: string
}

export interface GoalInput {
  name: string
  currency: GoalCurrency
  /** En la moneda de la meta (UF con decimales), o null si no tiene objetivo. */
  targetAmount: number | null
  targetDate: string | null
  monthlyAmount: number | null
  accountId: string | null
}

export interface GoalContribution {
  id: string
  date: string
  amount: number
  user_id: string
  user_name: string | null
  account_name: string | null
  notes: string | null
  is_mine: boolean
}

export interface GoalMember {
  user_id: string
  display_name: string | null
  saved: number
}

export const goalsKey = (spaceId: string) => spaceQueryKey(spaceId, 'goals')

export function useGoals(spaceId: string) {
  return useQuery({
    queryKey: goalsKey(spaceId),
    queryFn: async (): Promise<Goal[]> =>
      unwrap(await api().rpc('goals', { p_space_id: spaceId })).map((goal) => ({
        ...goal,
        currency: goal.currency === 'UF' ? 'UF' : 'CLP',
        target_amount: goal.target_amount === null ? null : Number(goal.target_amount),
        progress: goal.progress === null ? null : Number(goal.progress),
      })),
  })
}

export function useGoalContributions(spaceId: string, goalId: string) {
  return useQuery({
    queryKey: spaceQueryKey(spaceId, 'goal-contributions', goalId),
    queryFn: async (): Promise<GoalContribution[]> =>
      unwrap(await api().rpc('goal_contributions', { p_goal_id: goalId })),
  })
}

export function useGoalMembers(spaceId: string, goalId: string) {
  return useQuery({
    queryKey: spaceQueryKey(spaceId, 'goal-members', goalId),
    queryFn: async (): Promise<GoalMember[]> =>
      unwrap(await api().rpc('goal_members', { p_goal_id: goalId })),
  })
}

/**
 * Un apartado cambia la meta, el "apartado" de la cuenta (que puede ser del espacio Personal
 * aunque la meta sea del Hogar) y el Home: se refrescan todos los espacios.
 */
function useRefreshAll() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: ['space'] })
}

const goalArgs = (input: GoalInput) => ({
  p_name: input.name,
  p_currency: input.currency,
  p_target_amount: input.targetAmount ?? undefined,
  p_target_date: input.targetDate ?? undefined,
  p_monthly_amount: input.monthlyAmount ?? undefined,
  p_account_id: input.accountId ?? undefined,
})

export function useCreateGoal(spaceId: string) {
  const refresh = useRefreshAll()
  return useMutation({
    mutationFn: async (input: GoalInput) =>
      unwrap(await api().rpc('create_goal', { p_space_id: spaceId, ...goalArgs(input) })),
    onSuccess: refresh,
  })
}

export function useUpdateGoal() {
  const refresh = useRefreshAll()
  return useMutation({
    mutationFn: async ({ id, ...input }: GoalInput & { id: string }) =>
      ensureOk(await api().rpc('update_goal', { p_goal_id: id, ...goalArgs(input) })),
    onSuccess: refresh,
  })
}

export function useDeleteGoal() {
  const refresh = useRefreshAll()
  return useMutation({
    mutationFn: async (id: string) => ensureOk(await api().rpc('delete_goal', { p_goal_id: id })),
    onSuccess: refresh,
  })
}

export interface ContributionInput {
  goalId: string
  /** CLP con signo: positivo aparta, negativo usa. */
  amount: number
  date: string
  accountId: string | null
  notes: string
}

export function useAddContribution() {
  const refresh = useRefreshAll()
  return useMutation({
    mutationFn: async (input: ContributionInput) =>
      unwrap(
        await api().rpc('add_goal_contribution', {
          p_goal_id: input.goalId,
          p_amount: input.amount,
          p_date: input.date,
          p_account_id: input.accountId ?? undefined,
          p_notes: input.notes || undefined,
        }),
      ),
    onSuccess: refresh,
  })
}

export function useDeleteContribution() {
  const refresh = useRefreshAll()
  return useMutation({
    mutationFn: async (id: string) =>
      ensureOk(await api().rpc('delete_goal_contribution', { p_id: id })),
    onSuccess: refresh,
  })
}
