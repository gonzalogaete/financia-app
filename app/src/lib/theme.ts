import { useState } from 'react'

/**
 * Tema de la app: claro, oscuro o como el teléfono. Parte en claro y solo cambia si la persona lo
 * elige (antes seguía al sistema y un iPhone en oscuro dejaba la app en oscuro sin pedirlo). La
 * elección vive en este dispositivo (localStorage) y se aplica como data-theme en <html>;
 * index.html la aplica antes del primer pintado para que no parpadee.
 */
export type ThemeChoice = 'light' | 'dark' | 'system'

const KEY = 'financia.theme'
const CHOICES: ThemeChoice[] = ['light', 'dark', 'system']

function readChoice(): ThemeChoice {
  try {
    const value = localStorage.getItem(KEY) as ThemeChoice | null
    return value && CHOICES.includes(value) ? value : 'light'
  } catch {
    return 'light'
  }
}

/** El tema elegido y cómo cambiarlo. */
export function useTheme(): [ThemeChoice, (choice: ThemeChoice) => void] {
  const [choice, setChoice] = useState<ThemeChoice>(readChoice)

  const choose = (next: ThemeChoice) => {
    document.documentElement.dataset.theme = next
    try {
      localStorage.setItem(KEY, next)
    } catch {
      // Sin almacenamiento, vale solo para esta sesión.
    }
    setChoice(next)
  }

  return [choice, choose]
}
