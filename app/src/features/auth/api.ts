import type { Session } from '@supabase/supabase-js'
import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import { useEffect } from 'react'
import { ApiError } from '@/lib/api-error'
import { supabase } from '@/lib/supabase'
import { rememberRedirect } from './redirect'

export const sessionQueryOptions = queryOptions({
  queryKey: ['auth', 'session'],
  queryFn: async (): Promise<Session | null> => {
    const { data, error } = await supabase.auth.getSession()
    if (error) throw new ApiError(error.message)
    return data.session
  },
  // La mantiene al día `useAuthListener` con los eventos de Supabase.
  staleTime: Infinity,
})

/** Sesión actual de Supabase (o `null`). */
export function useSession() {
  return useQuery(sessionQueryOptions)
}

/**
 * Inicia el login con Google (PKCE). Se vuelve a la raíz de la app, que es la URL permitida en
 * Supabase; el destino original se guarda y lo recupera la guarda de rutas.
 */
export function useSignInWithGoogle() {
  return useMutation({
    mutationFn: async (redirect?: string) => {
      rememberRedirect(redirect)
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: window.location.origin },
      })
      if (error) throw new ApiError('No pudimos abrir el login de Google. Inténtalo de nuevo.')
    },
  })
}

async function leaveToLogin(router: ReturnType<typeof useRouter>, queryClient: QueryClient) {
  if (router.state.location.pathname !== '/login') await router.navigate({ to: '/login' })
  queryClient.clear()
}

/** Cierra la sesión, vuelve a `/login` y limpia la caché de datos. */
export function useSignOut() {
  const queryClient = useQueryClient()
  const router = useRouter()
  return useMutation({
    mutationFn: async () => {
      const { error } = await supabase.auth.signOut()
      if (error) throw new ApiError('No pudimos cerrar la sesión. Inténtalo de nuevo.')
    },
    onSuccess: () => leaveToLogin(router, queryClient),
  })
}

/**
 * Escucha los cambios de sesión (renovación del token, cierre en otra pestaña, expiración) y
 * mantiene la caché al día. Se monta una vez, en la raíz.
 */
export function useAuthListener() {
  const queryClient = useQueryClient()
  const router = useRouter()

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      queryClient.setQueryData(sessionQueryOptions.queryKey, session)
      // Supabase recomienda no llamar a su cliente dentro del callback: se difiere.
      if (event === 'SIGNED_OUT') setTimeout(() => void leaveToLogin(router, queryClient), 0)
    })
    return () => data.subscription.unsubscribe()
  }, [queryClient, router])
}
