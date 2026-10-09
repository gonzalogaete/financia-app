import { useId, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import type { Space } from '@/features/space/api'
import { useCreateInvite } from '../api'
import {
  formatInviteDate,
  householdErrorMessage,
  inviteMessage,
  inviteUrl,
  whatsappUrl,
} from '../invite'

const LINK_CLASS =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-accent-soft px-4 text-sm font-extrabold text-accent-strong no-underline transition-colors hover:bg-env-violet focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'

/**
 * "Invitar a alguien": confirma, genera el enlace y lo muestra una sola vez. Al cerrar, el token
 * se descarta (la API no lo vuelve a entregar).
 */
export function InviteDialog({ household, onClose }: { household: Space; onClose: () => void }) {
  const create = useCreateInvite(household.id)
  const [copy, setCopy] = useState<'idle' | 'done' | 'error'>('idle')
  const inputId = useId()
  const invite = create.data
  const close = () => {
    create.reset()
    onClose()
  }

  if (!invite) {
    return (
      <Dialog key="create" title="Invitar a alguien" onClose={close}>
        <p className="m-0 text-sm text-muted">
          Crearemos un enlace para unirse a “{household.name}”. Sirve para una sola persona y vence
          en 7 días.
        </p>
        {create.isError && (
          <p role="alert" className="m-0 rounded-tile bg-warn-soft p-3 text-sm text-warn-ink">
            {householdErrorMessage(create.error)}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button disabled={create.isPending} onClick={() => create.mutate()}>
            {create.isPending ? 'Creando enlace…' : 'Crear enlace'}
          </Button>
          <Button variant="ghost" onClick={close}>
            Cancelar
          </Button>
        </div>
      </Dialog>
    )
  }

  const url = inviteUrl(window.location.origin, invite.token)
  const text = inviteMessage(household.name)
  const canShare = typeof navigator.share === 'function'

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopy('done')
    } catch {
      setCopy('error')
    }
  }

  const share = async () => {
    try {
      await navigator.share({ title: 'Invitación a Financia', text, url })
    } catch {
      // La persona cerró la hoja de compartir: no es un error.
    }
  }

  return (
    <Dialog key="link" title="Enlace de invitación" onClose={close}>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={inputId} className="text-sm font-bold">
          Enlace para unirse a “{household.name}”
        </label>
        <input
          id={inputId}
          readOnly
          value={url}
          onFocus={(event) => event.currentTarget.select()}
          className="min-h-11 rounded-tile border border-line bg-bg px-3 text-sm text-ink"
        />
      </div>
      <p className="m-0 rounded-tile bg-warn-soft p-3 text-sm text-warn-ink">
        Cópialo o compártelo ahora: <strong>no se volverá a mostrar</strong>. Vence en 7 días (el{' '}
        {formatInviteDate(invite.expires_at)}) y sirve para una sola persona.
      </p>
      {copy === 'error' && (
        <p role="alert" className="m-0 text-sm font-semibold text-over">
          No pudimos copiar. Selecciona el enlace y cópialo a mano.
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => void copyLink()}>{copy === 'done' ? 'Copiado' : 'Copiar'}</Button>
        {canShare ? (
          <Button variant="secondary" onClick={() => void share()}>
            Compartir
          </Button>
        ) : (
          <a
            href={whatsappUrl(text, url)}
            target="_blank"
            rel="noopener noreferrer"
            className={LINK_CLASS}
          >
            Compartir
          </a>
        )}
        <Button variant="ghost" onClick={close}>
          Listo
        </Button>
      </div>
    </Dialog>
  )
}
