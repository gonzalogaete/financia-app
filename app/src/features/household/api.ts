import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { mySpacesQueryOptions } from '@/features/space/api'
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

/** Perfil del usuario actual: `{ id, display_name, avatar_url, email, personal_space_id }`. */
export function useMe() {
  return useQuery(meQueryOptions)
}

/** Crea el Hogar (espacio compartido) y refresca la lista de espacios. */
export function useCreateHousehold() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (name: string) => {
      const [household] = unwrap(await api().rpc('create_household', { p_name: name }))
      if (!household) throw new ApiError('No pudimos crear el hogar. Inténtalo de nuevo.')
      return household
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: mySpacesQueryOptions.queryKey }),
  })
}
