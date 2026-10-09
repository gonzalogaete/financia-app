const STORAGE_KEY = 'financia.postLoginRedirect'

/**
 * Acepta solo rutas internas de la app ("/movimientos?x=1"), para que `?redirect=` no se pueda
 * usar como redirección abierta hacia otro sitio. Excluye `/login` para no entrar en un bucle.
 */
export function safeRedirect(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  if (!value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return undefined
  if (value === '/login' || value.startsWith('/login?') || value.startsWith('/login/')) {
    return undefined
  }
  return value
}

/**
 * Supabase solo permite volver a la raíz de la app tras el login con Google (lista de URLs de
 * redirección), así que el destino se guarda aquí y se recupera al volver.
 */
export function rememberRedirect(path: string | undefined): void {
  try {
    if (path) sessionStorage.setItem(STORAGE_KEY, path)
    else sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    // Sin almacenamiento (modo privado estricto): se vuelve a Inicio.
  }
}

/** Devuelve el destino guardado (si es válido) y lo borra. */
export function consumeRedirect(): string | undefined {
  try {
    const value = sessionStorage.getItem(STORAGE_KEY)
    sessionStorage.removeItem(STORAGE_KEY)
    return safeRedirect(value)
  } catch {
    return undefined
  }
}
