import {
  keepPreviousData,
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { spaceQueryKey } from '@/features/space/api'
import { ApiError, unwrap } from '@/lib/api-error'
import { api } from '@/lib/supabase'
import type { Account, AccountFields, Institution, InstitutionKind } from './model'

const KINDS: InstitutionKind[] = ['bank', 'cooperative', 'prepaid', 'other']

export const institutionsQueryOptions = queryOptions({
  queryKey: ['institutions'],
  queryFn: async (): Promise<Institution[]> =>
    unwrap(await api().rpc('institutions')).map((institution) => ({
      ...institution,
      kind: KINDS.includes(institution.kind as InstitutionKind)
        ? (institution.kind as InstitutionKind)
        : 'other',
    })),
  // Catálogo global que casi no cambia.
  staleTime: 60 * 60 * 1000,
})

/** Catálogo de instituciones financieras de Chile (`api.institutions`). */
export function useInstitutions() {
  return useQuery(institutionsQueryOptions)
}

const accountsKey = (spaceId: string) => spaceQueryKey(spaceId, 'accounts')

export function accountsQueryOptions(spaceId: string, includeArchived: boolean) {
  return queryOptions({
    queryKey: [...accountsKey(spaceId), { includeArchived }],
    queryFn: async () =>
      unwrap(
        await api().rpc('accounts', { p_space_id: spaceId, p_include_archived: includeArchived }),
      ) as Account[],
    // Al alternar "Ver archivadas" se mantiene la lista anterior mientras carga.
    placeholderData: keepPreviousData,
  })
}

/** Cuentas del espacio (con las archivadas si se pide). */
export function useAccounts(spaceId: string, includeArchived = false) {
  return useQuery(accountsQueryOptions(spaceId, includeArchived))
}

function firstRow(rows: Account[]): Account {
  const [row] = rows
  if (!row) throw new ApiError('No pudimos guardar la cuenta. Inténtalo de nuevo.')
  return row
}

function useInvalidateAccounts(spaceId: string) {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: accountsKey(spaceId) })
}

export function useCreateAccount(spaceId: string) {
  const invalidate = useInvalidateAccounts(spaceId)
  return useMutation({
    mutationFn: async (fields: AccountFields) =>
      firstRow(
        unwrap(await api().rpc('create_account', { p_space_id: spaceId, ...fields })) as Account[],
      ),
    onSuccess: invalidate,
  })
}

export function useUpdateAccount(spaceId: string) {
  const invalidate = useInvalidateAccounts(spaceId)
  return useMutation({
    mutationFn: async ({ id, fields }: { id: string; fields: AccountFields }) =>
      firstRow(unwrap(await api().rpc('update_account', { p_id: id, ...fields })) as Account[]),
    onSuccess: invalidate,
  })
}

export function useSetAccountArchived(spaceId: string) {
  const invalidate = useInvalidateAccounts(spaceId)
  return useMutation({
    mutationFn: async ({ id, archived }: { id: string; archived: boolean }) =>
      firstRow(
        unwrap(
          await api().rpc('set_account_archived', { p_id: id, p_archived: archived }),
        ) as Account[],
      ),
    onSuccess: invalidate,
  })
}
