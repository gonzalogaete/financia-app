import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { spaceQueryKey } from '@/features/space/api'
import { ApiError, ensureOk, unwrap } from '@/lib/api-error'
import { api } from '@/lib/supabase'

/** Débito, crédito (saldo negativo = deuda) o solo seguimiento (no entra al presupuesto). */
export type AccountType = 'debit' | 'credit' | 'tracking'

export interface Account {
  id: string
  name: string
  type: AccountType
  institution_id: string | null
  institution_name: string | null
  on_budget: boolean
  closed_at: string | null
  sort_order: number
  balance: number
  opening_balance: number | null
  opening_date: string | null
  created_at: string
  /** Bolsillo "Sin cuenta" del espacio: solo cambia su saldo. */
  is_unassigned: boolean
  /** Cuánto de su saldo apartaste para metas (solo lo tuyo). */
  reserved: number
  /** Tarjeta de crédito: día de facturación (con él se propone el mes de la primera cuota). */
  statement_day: number | null
  /** Tarjeta de crédito: cupo total; lo disponible es cupo − deuda. */
  credit_limit: number | null
}

export interface Institution {
  id: string
  name: string
  kind: string
}

export interface AccountInput {
  name: string
  type: AccountType
  institutionId: string | null
  /** Saldo de hoy en CLP; en crédito, la deuda va en negativo. */
  openingBalance: number
  /** Solo en crédito. */
  statementDay?: number | null
  creditLimit?: number | null
}

const toAccount = (row: Omit<Account, 'type'> & { type: string }): Account => ({
  ...row,
  type: row.type === 'credit' || row.type === 'tracking' ? row.type : 'debit',
})

export const accountsKey = (spaceId: string) => spaceQueryKey(spaceId, 'accounts')

export function accountsQueryOptions(spaceId: string) {
  return queryOptions({
    queryKey: accountsKey(spaceId),
    queryFn: async (): Promise<Account[]> =>
      unwrap(await api().rpc('accounts', { p_space_id: spaceId })).map(toAccount),
  })
}

/** Cuentas del espacio con su saldo (`api.accounts`), las abiertas primero. */
export function useAccounts(spaceId: string) {
  return useQuery(accountsQueryOptions(spaceId))
}

/** Lista de instituciones de Chile (CMF). No cambia durante la sesión. */
export function useInstitutions() {
  return useQuery({
    queryKey: ['institutions'],
    queryFn: async (): Promise<Institution[]> => unwrap(await api().rpc('institutions')),
    staleTime: Infinity,
  })
}

/** Cuentas, Home y presupuesto dependen de los saldos: se refresca todo el espacio. */
function useRefreshSpace(spaceId: string) {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: spaceQueryKey(spaceId) })
}

export function useCreateAccount(spaceId: string) {
  const refresh = useRefreshSpace(spaceId)
  return useMutation({
    mutationFn: async (input: AccountInput) => {
      const [row] = unwrap(
        await api().rpc('create_account', {
          p_space_id: spaceId,
          p_name: input.name,
          p_type: input.type,
          p_institution_id: input.institutionId ?? undefined,
          p_opening_balance: input.openingBalance,
          p_statement_day: input.statementDay ?? undefined,
          p_credit_limit: input.creditLimit ?? undefined,
        }),
      )
      if (!row) throw new ApiError('No pudimos crear la cuenta. Inténtalo de nuevo.')
      return toAccount(row)
    },
    onSuccess: refresh,
  })
}

export function useUpdateAccount(spaceId: string) {
  const refresh = useRefreshSpace(spaceId)
  return useMutation({
    mutationFn: async ({ id, ...input }: AccountInput & { id: string }) => {
      ensureOk(
        await api().rpc('update_account', {
          p_account_id: id,
          p_name: input.name,
          p_type: input.type,
          p_institution_id: input.institutionId ?? undefined,
          p_statement_day: input.statementDay ?? undefined,
          p_credit_limit: input.creditLimit ?? undefined,
        }),
      )
      ensureOk(
        await api().rpc('set_opening_balance', {
          p_account_id: id,
          p_amount: input.openingBalance,
        }),
      )
    },
    onSuccess: refresh,
  })
}

export function useCloseAccount(spaceId: string) {
  const refresh = useRefreshSpace(spaceId)
  return useMutation({
    mutationFn: async ({ id, closed }: { id: string; closed: boolean }) =>
      ensureOk(await api().rpc('close_account', { p_account_id: id, p_closed: closed })),
    onSuccess: refresh,
  })
}

export function useDeleteAccount(spaceId: string) {
  const refresh = useRefreshSpace(spaceId)
  return useMutation({
    mutationFn: async (id: string) =>
      ensureOk(await api().rpc('delete_account', { p_account_id: id })),
    onSuccess: refresh,
  })
}

/** Cuánto dinero hay sin cuenta en el espacio (su saldo inicial). */
export function useSetUnassignedBalance(spaceId: string) {
  const refresh = useRefreshSpace(spaceId)
  return useMutation({
    mutationFn: async (amount: number) =>
      ensureOk(
        await api().rpc('set_unassigned_balance', { p_space_id: spaceId, p_amount: amount }),
      ),
    onSuccess: refresh,
  })
}
