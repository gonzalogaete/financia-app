import { createClient } from '@supabase/supabase-js'
import type { Database } from './database.types'
import { readSupabaseEnv } from './supabase-env'

const { url, publishableKey } = readSupabaseEnv(import.meta.env)

/** Cliente único de Supabase, tipado con el esquema generado (`npm run db:types`). */
export const supabase = createClient<Database>(url, publishableKey, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
})
