import { useState } from 'react'

const PREFIX = 'financia.dismissed.'

/**
 * Recordatorio que el usuario puede cerrar. Se recuerda en este navegador (es una comodidad: si
 * el almacenamiento no está disponible, el aviso vuelve a aparecer, sin romper nada).
 */
export function useDismissed(key: string): [boolean, () => void] {
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem(PREFIX + key) === '1'
    } catch {
      return false
    }
  })
  const dismiss = () => {
    setDismissed(true)
    try {
      localStorage.setItem(PREFIX + key, '1')
    } catch {
      // sin almacenamiento: queda cerrado hasta recargar
    }
  }
  return [dismissed, dismiss]
}
