import { getRouteApi, Link, useNavigate } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { Logo } from '@/components/layout/Logo'
import { PageError, PageLoading } from '@/components/layout/PageStatus'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { useSession } from '@/features/auth/api'
import { useAcceptInvite, useInvitePreview } from '@/features/household/api'
import {
  householdErrorMessage,
  isInviteRejection,
  unavailableInviteMessage,
} from '@/features/household/invite'
import { storeSpace } from '@/features/space/active-space'
import { useMySpaces } from '@/features/space/api'
import { errorMessage } from '@/lib/api-error'

const route = getRouteApi('/authed/unirse/$token')

const HOME_LINK =
  'inline-flex min-h-11 items-center justify-center rounded-2xl bg-accent px-4 text-sm font-extrabold text-surface no-underline transition-colors hover:bg-accent-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'

/** `/unirse/:token`: vista previa de la invitación y unirse al Hogar (issue #9). */
export function JoinPage() {
  const { token } = route.useParams()
  const navigate = useNavigate()
  const userId = useSession().data?.user.id
  const preview = useInvitePreview(token)
  const spaces = useMySpaces()
  const accept = useAcceptInvite()

  if (preview.isPending || spaces.isPending)
    return (
      <Frame>
        <PageLoading />
      </Frame>
    )
  // "La invitación no existe" (P0001) y similares: no es un fallo de red, no tiene sentido reintentar.
  const rejection = isInviteRejection(preview.error) ? preview.error.message : undefined
  if ((preview.isError && !rejection) || spaces.isError) {
    const error = preview.error ?? spaces.error
    return (
      <Frame>
        <PageError
          message={errorMessage(error)}
          onRetry={() => void Promise.all([preview.refetch(), spaces.refetch()])}
        />
        <HomeLink />
      </Frame>
    )
  }

  // Tras unirse, la lista de espacios ya incluye el Hogar: no mostrar "Ya perteneces a un hogar".
  if (accept.isSuccess) {
    return (
      <Frame>
        <PageLoading label="Entrando a tu hogar…" />
      </Frame>
    )
  }

  const invite = preview.data
  const current = spaces.data.find((space) => space.kind === 'shared')
  const blocked = !invite
    ? `${rejection ?? 'Este enlace de invitación no es válido'}. Revisa que el enlace esté completo o pide uno nuevo.`
    : (unavailableInviteMessage(invite.status) ??
      (current
        ? `Ya perteneces a un hogar (“${current.name}”). Para unirte a otro, primero sal del actual desde Ajustes.`
        : undefined))

  if (!invite || blocked) {
    return (
      <Frame>
        <h2 className="m-0 font-display text-xl font-bold tracking-tight">
          No puedes usar esta invitación
        </h2>
        <p className="m-0 text-sm text-muted">{blocked}</p>
        <HomeLink />
      </Frame>
    )
  }

  const join = async () => {
    let householdId: string
    try {
      householdId = (await accept.mutateAsync(token)).id
    } catch {
      return // El error se muestra desde el estado de la mutación.
    }
    // La app se monta de nuevo al entrar y lee el espacio recordado: abre el Hogar.
    if (userId) storeSpace(userId, householdId)
    await navigate({ to: '/' })
  }

  return (
    <Frame>
      <h2 className="m-0 font-display text-xl font-bold tracking-tight">
        {invite.inviter_name || 'Alguien'} te invita a “{invite.household_name}”
      </h2>
      <p className="m-0 text-sm text-muted">
        Compartirán el presupuesto, las cuentas y las metas del hogar. Tus finanzas personales
        siguen siendo solo tuyas.
      </p>
      {accept.isError && (
        <p role="alert" className="m-0 w-full rounded-tile bg-warn-soft p-3 text-sm text-warn-ink">
          {householdErrorMessage(accept.error, 'No pudimos unirte al hogar. Inténtalo de nuevo.')}
        </p>
      )}
      <div className="flex flex-wrap justify-center gap-2">
        <Button disabled={accept.isPending} onClick={() => void join()}>
          {accept.isPending ? 'Uniéndote…' : 'Unirme'}
        </Button>
        <Button variant="ghost" onClick={() => void navigate({ to: '/' })}>
          Ahora no
        </Button>
      </div>
    </Frame>
  )
}

function Frame({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-dvh items-center justify-center px-5 py-10">
      <Card className="w-full max-w-sm items-center gap-5 p-7 text-center">
        <h1 className="m-0">
          <Logo size="lg" />
        </h1>
        {children}
      </Card>
    </main>
  )
}

function HomeLink() {
  return (
    <Link to="/" className={HOME_LINK}>
      Ir al inicio
    </Link>
  )
}
