import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { spaceQueryKey } from '@/features/space/api'
import { ensureOk, unwrap } from '@/lib/api-error'
import { api } from '@/lib/supabase'

/** Moneda del monto mensual de un sobre: pesos o UF (se convierte con la UF del día 1 del mes). */
export type PlanCurrency = 'CLP' | 'UF'

export interface EnvelopeGroup {
  id: string
  name: string
  sort_order: number
  envelope_count: number
}

/** Un sobre en un mes: su plan vigente, lo asignado (CLP), lo gastado y lo disponible. */
export interface BudgetLine {
  envelope_id: string
  group_id: string
  name: string
  is_mandatory: boolean
  sort_order: number
  plan_amount: number | null
  plan_currency: PlanCurrency | null
  plan_from: string | null
  planned: number | null
  budgeted: number
  is_override: boolean
  spent: number
  available: number
  /** Se paga una vez al mes (suscripción, arriendo, cuenta): el presupuesto ofrece "Pagar". */
  pays_once: boolean
  /** Cuenta con que se pagó la última vez (abierta), para proponerla al pagar. */
  last_account_id: string | null
  /** Sobre personal "Aporte al hogar": su asignado es lo que te toca aportar; no se elimina. */
  is_contribution: boolean
  /** Movimientos del sobre en todos los meses (para preguntar antes de eliminarlo). */
  movement_count: number
}

/** Qué pasa con los gastos de un sobre al eliminarlo. */
export type DeleteMovements = 'move' | 'unassign' | 'delete'

/** Un sobre de pago único está pendiente mientras lo gastado no cubra lo asignado del mes. */
export const isPaymentPending = (line: BudgetLine) =>
  line.pays_once && line.budgeted > 0 && line.spent < line.budgeted

export interface EnvelopeInput {
  name: string
  groupId: string
  isMandatory: boolean
  paysOnce: boolean
  /** Monto mensual en la moneda del plan (UF con decimales), o null si no tiene. */
  amount: number | null
  currency: PlanCurrency
}

export const groupsKey = (spaceId: string) => spaceQueryKey(spaceId, 'envelope-groups')
export const budgetKey = (spaceId: string, month: string) => spaceQueryKey(spaceId, 'budget', month)

export function envelopeGroupsQueryOptions(spaceId: string) {
  return {
    queryKey: groupsKey(spaceId),
    queryFn: async (): Promise<EnvelopeGroup[]> =>
      unwrap(await api().rpc('envelope_groups', { p_space_id: spaceId })),
  }
}

export function useEnvelopeGroups(spaceId: string) {
  return useQuery(envelopeGroupsQueryOptions(spaceId))
}

export function budgetQueryOptions(spaceId: string, month: string) {
  return {
    queryKey: budgetKey(spaceId, month),
    queryFn: async (): Promise<BudgetLine[]> =>
      unwrap(await api().rpc('budget', { p_space_id: spaceId, p_month: month })).map((line) => ({
        ...line,
        plan_currency:
          line.plan_currency === 'UF' ? 'UF' : line.plan_currency === 'CLP' ? 'CLP' : null,
      })),
  }
}

/** Presupuesto del mes (`api.budget`). */
export function useBudget(spaceId: string, month: string) {
  return useQuery(budgetQueryOptions(spaceId, month))
}

function useRefreshSpace(spaceId: string) {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: spaceQueryKey(spaceId) })
}

export function useCreateGroup(spaceId: string) {
  const refresh = useRefreshSpace(spaceId)
  return useMutation({
    mutationFn: async (name: string) =>
      unwrap(await api().rpc('create_envelope_group', { p_space_id: spaceId, p_name: name })),
    onSuccess: refresh,
  })
}

export function useRenameGroup(spaceId: string) {
  const refresh = useRefreshSpace(spaceId)
  return useMutation({
    mutationFn: async ({ id, name }: { id: string; name: string }) =>
      ensureOk(await api().rpc('rename_envelope_group', { p_group_id: id, p_name: name })),
    onSuccess: refresh,
  })
}

export function useDeleteGroup(spaceId: string) {
  const refresh = useRefreshSpace(spaceId)
  return useMutation({
    mutationFn: async (id: string) =>
      ensureOk(await api().rpc('delete_envelope_group', { p_group_id: id })),
    onSuccess: refresh,
  })
}

export function useCreateEnvelope(spaceId: string) {
  const refresh = useRefreshSpace(spaceId)
  return useMutation({
    mutationFn: async (input: EnvelopeInput) =>
      unwrap(
        await api().rpc('create_envelope', {
          p_group_id: input.groupId,
          p_name: input.name,
          p_amount: input.amount ?? undefined,
          p_currency: input.currency,
          p_is_mandatory: input.isMandatory,
          p_pays_once: input.paysOnce,
        }),
      ),
    onSuccess: refresh,
  })
}

/**
 * Guarda el sobre. Si cambió el monto mensual, agrega una versión del plan desde `month`
 * (los meses anteriores conservan el monto que tenían).
 */
export function useUpdateEnvelope(spaceId: string) {
  const refresh = useRefreshSpace(spaceId)
  return useMutation({
    mutationFn: async ({
      id,
      month,
      planChanged,
      ...input
    }: EnvelopeInput & { id: string; month: string; planChanged: boolean }) => {
      ensureOk(
        await api().rpc('update_envelope', {
          p_envelope_id: id,
          p_name: input.name,
          p_group_id: input.groupId,
          p_is_mandatory: input.isMandatory,
          p_pays_once: input.paysOnce,
        }),
      )
      if (planChanged) {
        ensureOk(
          await api().rpc('set_envelope_plan', {
            p_envelope_id: id,
            p_amount: input.amount ?? 0,
            p_currency: input.currency,
            p_from_month: month,
          }),
        )
      }
    },
    onSuccess: refresh,
  })
}

export function useDeleteEnvelope(spaceId: string) {
  const refresh = useRefreshSpace(spaceId)
  return useMutation({
    mutationFn: async ({
      id,
      movements,
      moveTo,
    }: {
      id: string
      movements?: DeleteMovements
      moveTo?: string
    }) =>
      ensureOk(
        await api().rpc('delete_envelope', {
          p_envelope_id: id,
          p_movements: movements,
          p_move_to: moveTo,
        }),
      ),
    onSuccess: refresh,
  })
}

/** Asignado de un mes distinto al plan; `null` vuelve al plan. */
export function useSetMonthBudget(spaceId: string) {
  const refresh = useRefreshSpace(spaceId)
  return useMutation({
    mutationFn: async ({
      id,
      month,
      amount,
    }: {
      id: string
      month: string
      amount: number | null
    }) =>
      ensureOk(
        await api().rpc('set_month_budget', {
          p_envelope_id: id,
          p_month: month,
          // PostgREST: null explícito borra la excepción del mes.
          p_amount: amount as number,
        }),
      ),
    onSuccess: refresh,
  })
}

/** Orden de un grupo: sus sobres de arriba abajo (Finan-036). */
export interface GroupOrder {
  groupId: string
  envelopeIds: string[]
}

/**
 * Reordena sobres (también entre grupos). Actualiza el presupuesto en pantalla al tiro, para que
 * el sobre no "salte" al soltarlo, y guarda; si falla, vuelve a lo que diga la base.
 */
export function useReorderEnvelopes(spaceId: string, month: string) {
  const queryClient = useQueryClient()
  const refresh = useRefreshSpace(spaceId)
  return useMutation({
    mutationFn: async (orders: GroupOrder[]) => {
      // Primero los grupos que reciben sobres; así nunca queda un sobre fuera de su grupo.
      for (const order of orders) {
        ensureOk(
          await api().rpc('reorder_envelopes', {
            p_group_id: order.groupId,
            p_envelope_ids: order.envelopeIds,
          }),
        )
      }
    },
    onMutate: (orders) => {
      const position = new Map<string, { groupId: string; index: number }>()
      for (const order of orders) {
        order.envelopeIds.forEach((id, index) =>
          position.set(id, { groupId: order.groupId, index }),
        )
      }
      queryClient.setQueryData<BudgetLine[]>(budgetKey(spaceId, month), (lines) =>
        lines
          ?.map((line) => {
            const next = position.get(line.envelope_id)
            return next ? { ...line, group_id: next.groupId, sort_order: next.index } : line
          })
          .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name)),
      )
    },
    onSettled: refresh,
  })
}

/** Reordena los grupos del espacio; como los sobres, se ve al tiro y después se guarda. */
export function useReorderGroups(spaceId: string) {
  const queryClient = useQueryClient()
  const refresh = useRefreshSpace(spaceId)
  return useMutation({
    mutationFn: async (groupIds: string[]) =>
      ensureOk(
        await api().rpc('reorder_envelope_groups', {
          p_space_id: spaceId,
          p_group_ids: groupIds,
        }),
      ),
    onMutate: (groupIds) => {
      queryClient.setQueryData<EnvelopeGroup[]>(groupsKey(spaceId), (groups) =>
        groups
          ?.map((group) => ({ ...group, sort_order: groupIds.indexOf(group.id) }))
          .sort((a, b) => a.sort_order - b.sort_order),
      )
    },
    onSettled: refresh,
  })
}

export function useSeedEnvelopes(spaceId: string) {
  const refresh = useRefreshSpace(spaceId)
  return useMutation({
    mutationFn: async () =>
      ensureOk(await api().rpc('seed_default_envelopes', { p_space_id: spaceId })),
    onSuccess: refresh,
  })
}
