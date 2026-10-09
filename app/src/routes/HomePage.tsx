import { Link } from '@tanstack/react-router'
import { PageError, PageLoading } from '@/components/layout/PageStatus'
import { Avatar } from '@/components/ui/Avatar'
import { Card } from '@/components/ui/Card'
import { useCurrentHousehold, useMe } from '@/features/household/api'
import { firstName, roleLabel } from '@/features/household/labels'
import { errorMessage } from '@/lib/api-error'

/** Inicio provisorio: saludo, hogar y rol. El tablero de la maqueta llega en otro issue. */
export function HomePage() {
  const me = useMe()
  const { household } = useCurrentHousehold()

  if (me.isPending) return <PageLoading />
  if (me.isError) {
    return <PageError message={errorMessage(me.error)} onRetry={() => void me.refetch()} />
  }

  const name = me.data.display_name || me.data.email

  return (
    <>
      <header className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-0.5">
          {household && (
            <p className="m-0 truncate text-[13px] font-semibold text-muted">{household.name}</p>
          )}
          <h1 className="m-0 font-display text-3xl font-bold tracking-tight">
            Hola, {firstName(me.data.display_name, me.data.email)}
          </h1>
        </div>
        {/* En el celular, Ajustes (y cerrar sesión) se abre desde el avatar. */}
        <Link
          to="/ajustes"
          aria-label="Ajustes"
          className="flex size-11 shrink-0 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <Avatar name={name} src={me.data.avatar_url} size={40} />
        </Link>
      </header>

      {household && (
        <Card as="section" aria-labelledby="household-title">
          <h2 id="household-title" className="m-0 text-base font-extrabold">
            {household.name}
          </h2>
          <p className="m-0 text-sm text-muted">Tu rol: {roleLabel(household.role)}</p>
        </Card>
      )}
    </>
  )
}
