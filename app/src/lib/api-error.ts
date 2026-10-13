/** Error de la API con el mensaje (en español) que entrega el backend. */
export class ApiError extends Error {
  readonly code: string | undefined

  constructor(message: string, code?: string) {
    super(message)
    this.name = 'ApiError'
    this.code = code
  }
}

const GENERIC = 'No pudimos conectar con Financia. Revisa tu conexión e inténtalo de nuevo.'

/** Convierte la respuesta de `rpc(...)` en datos o lanza un `ApiError` legible. */
export function unwrap<T>(result: {
  data: T | null
  error: { message: string; code?: string } | null
}): T {
  if (result.error) {
    throw new ApiError(result.error.message?.trim() || GENERIC, result.error.code)
  }
  if (result.data === null) throw new ApiError(GENERIC)
  return result.data
}

/** Para funciones que devuelven `void` (sin datos): solo lanza si hubo error. */
export function ensureOk(result: { error: { message: string; code?: string } | null }): void {
  if (result.error) {
    throw new ApiError(result.error.message?.trim() || GENERIC, result.error.code)
  }
}

/**
 * Códigos cuyo mensaje escribe el backend en español para el usuario: validaciones (`22023`),
 * reglas de negocio (`P0001`) y "no encontrado" (`P0002`, por ejemplo "Cuenta no encontrada").
 * Los demás (red, permisos como `42501`, errores internos) traen texto técnico.
 */
const USER_FACING_CODES = new Set(['22023', '23505', 'P0001', 'P0002'])

/** Mensaje para mostrar al usuario a partir de cualquier error, sin texto técnico. */
export function errorMessage(error: unknown, fallback = GENERIC): string {
  if (!(error instanceof ApiError)) return fallback
  // Sin código: lo creó la app con un texto ya pensado para el usuario.
  if (error.code === undefined || USER_FACING_CODES.has(error.code)) return error.message
  return fallback
}
