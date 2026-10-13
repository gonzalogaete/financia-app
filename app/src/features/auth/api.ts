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

/** Reglas de la clave (las mismas que Auth: 8+ caracteres, con letras y números). */
export function passwordProblem(password: string): string | null {
  if (password.length < 8) return 'La clave debe tener al menos 8 caracteres.'
  if (!/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
    return 'La clave debe tener letras y números.'
  }
  return null
}

/** Mensajes de Auth en español (Supabase responde en inglés y con códigos propios). */
function authMessage(error: { code?: string; message?: string }, fallback: string): string {
  switch (error.code) {
    case 'invalid_credentials':
      return 'Correo o clave incorrectos.'
    case 'email_not_confirmed':
      return 'Aún no confirmas tu correo. Revisa tu bandeja de entrada.'
    case 'user_already_exists':
    case 'email_exists':
      return 'Ya existe una cuenta con ese correo. Entra con tu clave o con Google.'
    case 'weak_password':
      return 'La clave debe tener al menos 8 caracteres, con letras y números.'
    case 'same_password':
      return 'La clave nueva debe ser distinta de la actual.'
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit':
      return 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.'
    default:
      return fallback
  }
}

export interface PasswordCredentials {
  email: string
  password: string
}

/**
 * Entra con correo y clave y deja la sesión en la caché antes de navegar (la guarda de rutas la
 * lee de ahí). Quien llama navega al destino guardado con `rememberRedirect`.
 */
export function useSignInWithPassword() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      email,
      password,
      redirect,
    }: PasswordCredentials & { redirect?: string }) => {
      rememberRedirect(redirect)
      const { data, error } = await supabase.auth.signInWithPassword({ email, password })
      if (error)
        throw new ApiError(authMessage(error, 'No pudimos iniciar sesión. Inténtalo de nuevo.'))
      return data.session
    },
    onSuccess: (session) => queryClient.setQueryData(sessionQueryOptions.queryKey, session),
  })
}

/**
 * Crea una cuenta con correo y clave. Supabase envía un correo de confirmación; la sesión se abre
 * al confirmarlo (vuelve a la raíz de la app).
 */
export function useSignUp() {
  return useMutation({
    mutationFn: async ({ name, email, password }: PasswordCredentials & { name: string }) => {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: name }, emailRedirectTo: window.location.origin },
      })
      if (error)
        throw new ApiError(authMessage(error, 'No pudimos crear tu cuenta. Inténtalo de nuevo.'))
    },
  })
}

/** Envía el correo para elegir una clave nueva (lleva a `/clave-nueva`). */
export function useRequestPasswordReset() {
  return useMutation({
    mutationFn: async (email: string) => {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/clave-nueva`,
      })
      if (error)
        throw new ApiError(authMessage(error, 'No pudimos enviar el correo. Inténtalo de nuevo.'))
    },
  })
}

/** Define o cambia la clave del usuario con sesión (también tras volver del correo de recuperación). */
export function useUpdatePassword() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (password: string) => {
      const { error } = await supabase.auth.updateUser({ password })
      if (error)
        throw new ApiError(authMessage(error, 'No pudimos guardar la clave. Inténtalo de nuevo.'))
    },
    // `me.has_password` cambia.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['me'] }),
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
