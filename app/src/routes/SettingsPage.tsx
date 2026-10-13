import { Link } from '@tanstack/react-router'
import { PageError, PageLoading } from '@/components/layout/PageStatus'
import { Button } from '@/components/ui/Button'
import { ThemeToggle } from '@/components/layout/ThemeToggle'
import { Card } from '@/components/ui/Card'
import { Icon } from '@/components/ui/Icon'
import { useSignOut } from '@/features/auth/api'
import { AccountSection } from '@/features/auth/components/AccountSection'
import { PageTitle } from '@/features/help/components/PageTitle'
import { SalarySection } from '@/features/home/components/SalarySection'
import { useMe } from '@/features/household/api'
import { HouseholdSection } from '@/features/household/components/HouseholdSection'
import { useActiveSpace } from '@/features/space/active-space'
import { errorMessage } from '@/lib/api-error'

/** Ajustes: datos del usuario, su sueldo (privado), el hogar (gestionarlo o crear uno) y cerrar sesión. */
export function SettingsPage() {
  const me = useMe()
  const signOut = useSignOut()
  const { spaces } = useActiveSpace()
  const household = spaces.find((space) => space.kind === 'shared')

  return (
    <>
      <PageTitle topic="settings">Ajustes</PageTitle>

      {me.isPending && <PageLoading />}
      {me.isError && (
        <PageError message={errorMessage(me.error)} onRetry={() => void me.refetch()} />
      )}
      {me.isSuccess && <AccountSection me={me.data} />}
      <SalarySection />

      <Card as="section" aria-labelledby="appearance-title" className="gap-1">
        <h2 id="appearance-title" className="m-0 text-base font-extrabold">
          Apariencia
        </h2>
        <ThemeToggle className="-mx-3 w-[calc(100%+1.5rem)]" />
        <span className="text-[13px] text-muted">
          Se guarda en este dispositivo. Si no eliges, sigue el modo de tu teléfono o computador.
        </span>
      </Card>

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

      {household ? (
        <HouseholdSection key={household.id} household={household} />
      ) : (
        <Card as="section" aria-labelledby="household-title">
          <h2 id="household-title" className="m-0 text-base font-extrabold">
            Hogar
          </h2>
          <p className="m-0 text-sm text-muted">
            Aún no perteneces a un hogar. Créalo para compartir un presupuesto con tu pareja o
            familia, o pide a alguien de tu hogar que te envíe una invitación.
          </p>
          <Link
            to="/hogar/nuevo"
            className="inline-flex min-h-11 items-center justify-center self-start rounded-2xl bg-accent px-4 text-sm font-extrabold text-surface no-underline transition-colors hover:bg-accent-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            Crear un hogar
          </Link>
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
