import { Link } from '@tanstack/react-router'
import { PageError, PageLoading } from '@/components/layout/PageStatus'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Icon } from '@/components/ui/Icon'
import { useSignOut } from '@/features/auth/api'
import { useMe } from '@/features/household/api'
import { membersLabel, roleLabel } from '@/features/household/labels'
import { useActiveSpace } from '@/features/space/active-space'
import { errorMessage } from '@/lib/api-error'

/** Ajustes provisorio: datos del usuario, el hogar (o crear uno) y cerrar sesión. */
export function SettingsPage() {
  const me = useMe()
  const signOut = useSignOut()
  const { spaces } = useActiveSpace()
  const household = spaces.find((space) => space.kind === 'shared')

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

      {/* En el celular, Cuentas no está en la barra inferior: se llega desde aquí. */}
      <Link
        to="/cuentas"
        className="flex min-h-14 items-center gap-3 rounded-card bg-surface px-4 font-extrabold text-ink no-underline transition-colors hover:bg-accent-soft focus-visible:outline-2 focus-visible:outline-accent"
      >
        <Icon name="bank" />
        Cuentas
        <span aria-hidden="true" className="ml-auto text-muted">
          ›
        </span>
      </Link>

      <Card as="section" aria-labelledby="household-title">
        <h2 id="household-title" className="m-0 text-base font-extrabold">
          Hogar
        </h2>
        {household ? (
          <div className="flex flex-col">
            <span className="font-bold">{household.name}</span>
            <span className="text-sm text-muted">
              {membersLabel(household.member_count)} · Tu rol: {roleLabel(household.role)}
            </span>
          </div>
        ) : (
          <>
            <p className="m-0 text-sm text-muted">
              Aún no perteneces a un hogar. Créalo para compartir un presupuesto con tu pareja o
              familia.
            </p>
            <Link
              to="/hogar/nuevo"
              className="inline-flex min-h-11 items-center justify-center self-start rounded-2xl bg-accent px-4 text-sm font-extrabold text-surface no-underline transition-colors hover:bg-accent-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              Crear un hogar
            </Link>
          </>
        )}
      </Card>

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
