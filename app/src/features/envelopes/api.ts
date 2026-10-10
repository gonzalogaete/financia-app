import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { spaceQueryKey } from '@/features/space/api'
import { ApiError, unwrap } from '@/lib/api-error'
import type { Database } from '@/lib/database.types'
import { api } from '@/lib/supabase'
import type { Envelope, EnvelopeFields } from './model'

const envelopesKey = (spaceId: string) => spaceQueryKey(spaceId, 'envelopes')

/**
 * Sobres del espacio, archivados incluidos (la pantalla los separa): así se sabe si un espacio sin
 * sobres activos tiene archivados, que es cuando la API ya no crea los sugeridos.
 */
export function envelopesQueryOptions(spaceId: string) {
  return queryOptions({
    queryKey: envelopesKey(spaceId),
    queryFn: async (): Promise<Envelope[]> =>
      unwrap(await api().rpc('envelopes', { p_space_id: spaceId, p_include_archived: true })),
  })
}

/** Sobres del espacio, ordenados por grupo y `sort` (con los archivados). */
export function useEnvelopes(spaceId: string) {
  return useQuery(envelopesQueryOptions(spaceId))
}

function firstRow(rows: Envelope[]): Envelope {
  const [row] = rows
  if (!row) throw new ApiError('No pudimos guardar el sobre. Inténtalo de nuevo.')
  return row
}

function useInvalidateEnvelopes(spaceId: string) {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: envelopesKey(spaceId) })
}

export function useCreateEnvelope(spaceId: string) {
  const invalidate = useInvalidateEnvelopes(spaceId)
  return useMutation({
    mutationFn: async (fields: EnvelopeFields) =>
      firstRow(unwrap(await api().rpc('create_envelope', { p_space_id: spaceId, ...fields }))),
    onSuccess: invalidate,
  })
}

type UpdateArgs = Database['api']['Functions']['update_envelope']['Args']

/**
 * `update_envelope` no tiene valores por defecto: sin "Fuerte al inicio", el porcentaje y los días
 * van en `null` (la API los descarta). Los tipos generados no admiten `null` en los argumentos.
 */
function updateArgs(id: string, fields: EnvelopeFields): UpdateArgs {
  return { p_pace_share: null, p_pace_days: null, ...fields, p_id: id } as unknown as UpdateArgs
}

export function useUpdateEnvelope(spaceId: string) {
  const invalidate = useInvalidateEnvelopes(spaceId)
  return useMutation({
    mutationFn: async ({ id, fields }: { id: string; fields: EnvelopeFields }) =>
      firstRow(unwrap(await api().rpc('update_envelope', updateArgs(id, fields)))),
    onSuccess: invalidate,
  })
}

export function useSetEnvelopeArchived(spaceId: string) {
  const invalidate = useInvalidateEnvelopes(spaceId)
  return useMutation({
    mutationFn: async ({ id, archived }: { id: string; archived: boolean }) =>
      firstRow(
        unwrap(await api().rpc('set_envelope_archived', { p_id: id, p_archived: archived })),
      ),
    onSuccess: invalidate,
  })
}

/** Crea los sobres sugeridos de la maqueta (solo en un espacio sin sobres). */
export function useSeedEnvelopes(spaceId: string) {
  const invalidate = useInvalidateEnvelopes(spaceId)
  return useMutation({
    mutationFn: async (): Promise<Envelope[]> =>
      unwrap(await api().rpc('seed_default_envelopes', { p_space_id: spaceId })),
    onSuccess: invalidate,
  })
}
