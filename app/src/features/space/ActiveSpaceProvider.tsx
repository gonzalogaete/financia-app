import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { PageError, PageLoading } from '@/components/layout/PageStatus'
import { useSession } from '@/features/auth/api'
import { errorMessage } from '@/lib/api-error'
import {
  ActiveSpaceContext,
  readStoredSpace,
  resolveActiveSpace,
  storeSpace,
  type ActiveSpaceValue,
} from './active-space'
import { useMySpaces } from './api'

/** Mantiene el espacio activo (Personal | Hogar) y recuerda el último elegido por usuario. */
export function ActiveSpaceProvider({ children }: { children: ReactNode }) {
  const spaces = useMySpaces()
  const userId = useSession().data?.user.id
  const [preferredId, setPreferredId] = useState(() => (userId ? readStoredSpace(userId) : null))

  const setSpace = useCallback(
    (spaceId: string) => {
      setPreferredId(spaceId)
      if (userId) storeSpace(userId, spaceId)
    },
    [userId],
  )

  const value = useMemo<ActiveSpaceValue | null>(() => {
    const list = spaces.data ?? []
    const space = resolveActiveSpace(list, preferredId)
    return space ? { space, spaces: list, setSpace } : null
  }, [spaces.data, preferredId, setSpace])

  if (spaces.isPending) return <PageLoading />
  if (spaces.isError) {
    return (
      <div className="mx-auto max-w-md px-5 py-10">
        <PageError message={errorMessage(spaces.error)} onRetry={() => void spaces.refetch()} />
      </div>
    )
  }
  if (!value) {
    return (
      <div className="mx-auto max-w-md px-5 py-10">
        <PageError
          message="No encontramos tu espacio personal. Cierra sesión y vuelve a entrar."
          onRetry={() => void spaces.refetch()}
        />
      </div>
    )
  }

  return <ActiveSpaceContext.Provider value={value}>{children}</ActiveSpaceContext.Provider>
}
