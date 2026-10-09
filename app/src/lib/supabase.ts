import { createClient } from '@supabase/supabase-js'
import type { AppDatabase } from './api.types'
import { readSupabaseEnv } from './supabase-env'

const { url, publishableKey } = readSupabaseEnv(import.meta.env)

/**
 * Cliente único de Supabase, tipado con el esquema generado (`npm run db:types`).
 * Login solo con Google (D-027) usando PKCE: al volver de Google, `detectSessionInUrl` canjea el
 * `?code=` por la sesión antes de que `getSession()` responda.
 * Datos solo vía `supabase.schema('api').rpc(...)` (D-028); nunca `supabase.from(...)`.
 */
export const supabase = createClient<AppDatabase>(url, publishableKey, {
  auth: {
    flowType: 'pkce',
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
})

/** Acceso a las funciones públicas de la API (esquema `api`). */
export const api = () => supabase.schema('api')
