import type { useSortable } from '@dnd-kit/sortable'
import { createContext, useContext } from 'react'

type Handle = Pick<ReturnType<typeof useSortable>, 'listeners' | 'setActivatorNodeRef'>

/** La tarjeta de un grupo arrastrable (EnvelopeBoard) entrega aquí su manilla. */
export const GroupHandleContext = createContext<Handle | null>(null)

/** Manilla del grupo: mantener apretado el elemento que la recibe mueve todo el grupo. */
export function useGroupHandle() {
  const handle = useContext(GroupHandleContext)
  return {
    ref: handle?.setActivatorNodeRef,
    ...handle?.listeners,
    className: 'touch-manipulation select-none [-webkit-touch-callout:none]',
  }
}
