import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { spaceQueryKey } from '@/features/space/api'
import { ApiError, unwrap } from '@/lib/api-error'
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
  // El presupuesto del mes (asignaciones y "Por asignar") también depende de los sobres activos.
  return () =>
    Promise.all(
      [
        envelopesKey(spaceId),
        spaceQueryKey(spaceId, 'budget-lines'),
        spaceQueryKey(spaceId, 'budget-summary'),
      ].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
    )
}

export function useCreateEnvelope(spaceId: string) {
  const invalidate = useInvalidateEnvelopes(spaceId)
  return useMutation({
    mutationFn: async (fields: EnvelopeFields) =>
      firstRow(unwrap(await api().rpc('create_envelope', { p_space_id: spaceId, ...fields }))),
    onSuccess: invalidate,
  })
}

export function useUpdateEnvelope(spaceId: string) {
  const invalidate = useInvalidateEnvelopes(spaceId)
  return useMutation({
    mutationFn: async ({ id, fields }: { id: string; fields: EnvelopeFields }) =>
      firstRow(unwrap(await api().rpc('update_envelope', { p_id: id, ...fields }))),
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
