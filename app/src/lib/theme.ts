import { useEffect, useState } from 'react'

/**
 * Tema de la app: sigue al sistema hasta que la persona elige claro u oscuro. La elección vive en
 * este dispositivo (localStorage) y se aplica como data-theme en <html>; index.html la aplica antes
 * del primer pintado para que no parpadee.
 */
export type ThemeChoice = 'light' | 'dark'

const KEY = 'financia.theme'

function readChoice(): ThemeChoice | null {
  try {
    const value = localStorage.getItem(KEY)
    return value === 'light' || value === 'dark' ? value : null
  } catch {
    return null
  }
}

const systemDark = (): boolean =>
  typeof window !== 'undefined' &&
  Boolean(window.matchMedia?.('(prefers-color-scheme: dark)').matches)

/** ¿Está en modo oscuro? (lo elegido o, si no hay elección, lo del sistema) y cómo cambiarlo. */
export function useDarkMode(): [boolean, (dark: boolean) => void] {
  const [choice, setChoice] = useState<ThemeChoice | null>(readChoice)
  const [system, setSystem] = useState(systemDark)

  useEffect(() => {
    const media = window.matchMedia?.('(prefers-color-scheme: dark)')
    if (!media) return
    const onChange = () => setSystem(media.matches)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  const setDark = (dark: boolean) => {
    const next: ThemeChoice = dark ? 'dark' : 'light'
    document.documentElement.dataset.theme = next
    try {
      localStorage.setItem(KEY, next)
    } catch {
      // Sin almacenamiento, vale solo para esta sesión.
    }
    setChoice(next)
  }

  return [choice ? choice === 'dark' : system, setDark]
}
