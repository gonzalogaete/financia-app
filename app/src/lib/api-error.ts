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

/** Mensaje para mostrar al usuario a partir de cualquier error. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message
  return GENERIC
}
