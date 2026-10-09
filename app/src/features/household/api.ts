import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError, unwrap } from '@/lib/api-error'
import { api } from '@/lib/supabase'

export const meQueryOptions = queryOptions({
  queryKey: ['me'],
  queryFn: async () => {
    const [me] = unwrap(await api().rpc('me'))
    if (!me) throw new ApiError('No encontramos tu perfil. Cierra sesión y vuelve a entrar.')
    return me
  },
})

export const myHouseholdsQueryOptions = queryOptions({
  queryKey: ['households', 'mine'],
  queryFn: async () => unwrap(await api().rpc('my_households')),
})

/** Perfil del usuario actual: `{ id, display_name, avatar_url, email }`. */
export function useMe() {
  return useQuery(meQueryOptions)
}

/** Hogares del usuario (por ahora, uno por persona). */
export function useMyHouseholds() {
  return useQuery(myHouseholdsQueryOptions)
}

/** El hogar actual: el primero (y único, por ahora) de `my_households()`. */
export function useCurrentHousehold() {
  const query = useMyHouseholds()
  return { ...query, household: query.data?.[0] }
}

export function useCreateHousehold() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (name: string) =>
      unwrap(await api().rpc('create_household', { p_name: name })),
    onSuccess: async (households) => {
      queryClient.setQueryData(myHouseholdsQueryOptions.queryKey, households)
      await queryClient.invalidateQueries({ queryKey: myHouseholdsQueryOptions.queryKey })
    },
  })
}
