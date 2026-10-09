import { ApiError, errorMessage } from '@/lib/api-error'

/** Enlace que se comparte: `${origin}/unirse/<token>`. */
export function inviteUrl(origin: string, token: string): string {
  return `${origin}/unirse/${encodeURIComponent(token)}`
}

/** Texto que acompaña al enlace al compartirlo. */
export function inviteMessage(householdName: string): string {
  return `Únete a "${householdName}" en Financia`
}

/** Respaldo cuando el navegador no tiene `navigator.share`: WhatsApp con el texto y el enlace. */
export function whatsappUrl(text: string, url: string): string {
  return `https://wa.me/?text=${encodeURIComponent(`${text}: ${url}`)}`
}

const UNAVAILABLE: Record<string, string> = {
  expired: 'Esta invitación venció. Pide un enlace nuevo a quien te invitó.',
  accepted: 'Esta invitación ya se usó. Cada enlace sirve una sola vez.',
  revoked: 'Esta invitación fue revocada. Pide un enlace nuevo a quien te invitó.',
}

/** Por qué no se puede usar una invitación; `undefined` si está pendiente. */
export function unavailableInviteMessage(status: string): string | undefined {
  if (status === 'pending') return undefined
  return UNAVAILABLE[status] ?? 'Esta invitación ya no está disponible.'
}

/** "15 de octubre" (hora de Chile). */
export function formatInviteDate(iso: string): string {
  return new Intl.DateTimeFormat('es-CL', {
    day: 'numeric',
    month: 'long',
    timeZone: 'America/Santiago',
  }).format(new Date(iso))
}

/**
 * Mensaje de error de las acciones del hogar. `42501` (sin permiso, por ejemplo porque ya no es el
 * propietario) puede traer texto técnico de Postgres, así que se reemplaza por uno propio.
 */
export function householdErrorMessage(error: unknown, fallback?: string): string {
  if (error instanceof ApiError && error.code === '42501') {
    return 'No tienes permiso para hacer esto. Puede que tu rol en el hogar haya cambiado: recarga la página.'
  }
  return errorMessage(error, fallback)
}

/** Error de la API que explica por qué no se puede usar la invitación (no es de red). */
export function isInviteRejection(error: unknown): error is ApiError {
  return error instanceof ApiError && ['P0001', 'P0002', '22023'].includes(error.code ?? '')
}
