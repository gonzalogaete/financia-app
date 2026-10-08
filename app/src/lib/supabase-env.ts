export interface SupabaseEnv {
  url: string
  publishableKey: string
}

/**
 * Valida las variables públicas de Supabase. Falla con un mensaje claro en vez de crear un
 * cliente roto. Solo se usan la URL y la publishable key: la secret key nunca llega al frontend.
 */
export function readSupabaseEnv(env: Record<string, string | undefined>): SupabaseEnv {
  const url = env.VITE_SUPABASE_URL?.trim()
  const publishableKey = env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()
  const missing = [
    !url && 'VITE_SUPABASE_URL',
    !publishableKey && 'VITE_SUPABASE_PUBLISHABLE_KEY',
  ].filter(Boolean)
  if (missing.length > 0 || !url || !publishableKey) {
    throw new Error(`Faltan variables de entorno: ${missing.join(', ')} (ver .env.example)`)
  }
  if (!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url)) {
    throw new Error(`VITE_SUPABASE_URL no parece una URL de proyecto Supabase: ${url}`)
  }
  if (publishableKey.startsWith('sb_secret_')) {
    throw new Error('Se configuró una secret key en el frontend. Usa la publishable key.')
  }
  return { url, publishableKey }
}
