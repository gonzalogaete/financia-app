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
