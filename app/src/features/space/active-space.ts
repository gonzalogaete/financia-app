import { createContext, useContext } from 'react'
import type { Space } from './api'

export interface ActiveSpaceValue {
  /** Espacio activo: el Personal por defecto. */
  space: Space
  spaces: Space[]
  setSpace: (spaceId: string) => void
}

export const ActiveSpaceContext = createContext<ActiveSpaceValue | null>(null)

/** Espacio activo y cómo cambiarlo. Solo dentro de la app (bajo `ActiveSpaceProvider`). */
export function useActiveSpace(): ActiveSpaceValue {
  const value = useContext(ActiveSpaceContext)
  if (!value) throw new Error('useActiveSpace se usa dentro de <ActiveSpaceProvider>')
  return value
}

/** El espacio preferido si sigue existiendo; si no, el Personal. */
export function resolveActiveSpace(spaces: Space[], preferredId: string | null | undefined) {
  return (
    spaces.find((space) => space.id === preferredId) ??
    spaces.find((space) => space.kind === 'personal') ??
    spaces[0]
  )
}

const storageKey = (userId: string) => `financia.activeSpace.${userId}`

/** Último espacio elegido por este usuario (o `null` si no hay o no se puede leer). */
export function readStoredSpace(userId: string): string | null {
  try {
    return localStorage.getItem(storageKey(userId))
  } catch {
    return null
  }
}

export function storeSpace(userId: string, spaceId: string): void {
  try {
    localStorage.setItem(storageKey(userId), spaceId)
  } catch {
    // Sin almacenamiento: se recuerda solo mientras la app esté abierta.
  }
}
