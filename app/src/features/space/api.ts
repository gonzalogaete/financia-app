import { queryOptions, useQuery } from '@tanstack/react-query'
import { unwrap } from '@/lib/api-error'
import { api } from '@/lib/supabase'

/** Espacio = tenant (D-030): el Personal de cada usuario o el Hogar compartido. */
export type SpaceKind = 'personal' | 'shared'

export interface Space {
  id: string
  name: string
  kind: SpaceKind
  role: string
  member_count: number
  created_at: string
  /** Ciclo del presupuesto (issue #14): día de inicio (1–28) y días de anticipación (0–15). */
  cycle_start_day: number
  income_lookahead_days: number
}

export const mySpacesQueryOptions = queryOptions({
  queryKey: ['spaces', 'mine'],
  queryFn: async (): Promise<Space[]> =>
    unwrap(await api().rpc('my_spaces')).map((space) => ({
      ...space,
      kind: space.kind === 'shared' ? 'shared' : 'personal',
    })),
})

/** Espacios del usuario, el Personal primero (`api.my_spaces`). */
export function useMySpaces() {
  return useQuery(mySpacesQueryOptions)
}

/**
 * Clave de TanStack Query para datos de dominio de un espacio. Todas las consultas de cuentas,
 * sobres, movimientos, metas, etc. la usan, para que cambiar de espacio nunca mezcle datos:
 * `spaceQueryKey(space.id, 'accounts')` → `['space', '<id>', 'accounts']`.
 */
export function spaceQueryKey<const T extends readonly unknown[]>(spaceId: string, ...parts: T) {
  return ['space', spaceId, ...parts] as const
}

export interface SpaceMember {
  user_id: string
  display_name: string | null
  avatar_url: string | null
  role: string
}

export function spaceMembersQueryOptions(spaceId: string) {
  return queryOptions({
    queryKey: spaceQueryKey(spaceId, 'members'),
    queryFn: async (): Promise<SpaceMember[]> =>
      unwrap(await api().rpc('space_members', { p_space_id: spaceId })),
  })
}

/** Miembros del espacio, el owner primero (`api.space_members`). */
export function useSpaceMembers(spaceId: string, enabled = true) {
  return useQuery({ ...spaceMembersQueryOptions(spaceId), enabled })
}
