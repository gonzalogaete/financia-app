import { PageError, PageLoading } from '@/components/layout/PageStatus'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { useSignOut } from '@/features/auth/api'
import { useMe } from '@/features/household/api'
import { errorMessage } from '@/lib/api-error'

/** Ajustes provisorio: datos del usuario y cerrar sesión. */
export function SettingsPage() {
  const me = useMe()
  const signOut = useSignOut()

  return (
    <>
      <h1 className="m-0 font-display text-3xl font-bold tracking-tight">Ajustes</h1>

      {me.isPending && <PageLoading />}
      {me.isError && (
        <PageError message={errorMessage(me.error)} onRetry={() => void me.refetch()} />
      )}
      {me.isSuccess && (
        <Card as="section" aria-label="Tu cuenta" className="flex-row items-center gap-3">
          <Avatar name={me.data.display_name || me.data.email} src={me.data.avatar_url} size={48} />
          <div className="flex min-w-0 flex-col">
            <span className="truncate font-extrabold">{me.data.display_name}</span>
            <span className="truncate text-sm text-muted">{me.data.email}</span>
          </div>
        </Card>
      )}

      {signOut.isError && (
        <p role="alert" className="m-0 rounded-tile bg-warn-soft p-3 text-sm text-warn-ink">
          {errorMessage(signOut.error)}
        </p>
      )}

      <Button
        variant="secondary"
        className="self-start"
        disabled={signOut.isPending}
        onClick={() => signOut.mutate()}
      >
        {signOut.isPending ? 'Cerrando sesión…' : 'Cerrar sesión'}
      </Button>
    </>
  )
}
