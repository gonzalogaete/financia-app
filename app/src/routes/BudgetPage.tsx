import { Fragment, useState } from 'react'
import { PageError, PageLoading } from '@/components/layout/PageStatus'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { CategoryIcon } from '@/components/ui/CategoryIcon'
import { Dialog } from '@/components/ui/Dialog'
import { Icon } from '@/components/ui/Icon'
import {
  useCreateEnvelope,
  useEnvelopes,
  useSeedEnvelopes,
  useSetEnvelopeArchived,
  useUpdateEnvelope,
} from '@/features/envelopes/api'
import { EnvelopeForm } from '@/features/envelopes/components/EnvelopeForm'
import {
  envelopeIcon,
  envelopeTone,
  groupEnvelopes,
  paceLabel,
  type Envelope,
} from '@/features/envelopes/model'
import { emptyEnvelopeForm, envelopeToForm } from '@/features/envelopes/schema'
import { useActiveSpace } from '@/features/space/active-space'
import type { Space } from '@/features/space/api'
import { errorMessage } from '@/lib/api-error'
import { cn } from '@/lib/cn'

const SAVE_ERROR = 'No pudimos guardar el sobre. Revisa los datos e inténtalo de nuevo.'
const ARCHIVE_ERROR = 'No pudimos archivar el sobre. Inténtalo de nuevo.'

/** `/presupuesto`: sobres del espacio activo. Se reinicia al cambiar de espacio. */
export function BudgetPage() {
  const { space } = useActiveSpace()
  return <BudgetScreen key={space.id} space={space} />
}

function BudgetScreen({ space }: { space: Space }) {
  const [showArchived, setShowArchived] = useState(false)
  const [editing, setEditing] = useState<Envelope | 'new' | null>(null)
  const [archiving, setArchiving] = useState<Envelope | null>(null)
  const envelopes = useEnvelopes(space.id)
  const create = useCreateEnvelope(space.id)
  const update = useUpdateEnvelope(space.id)
  const archive = useSetEnvelopeArchived(space.id)
  const seed = useSeedEnvelopes(space.id)

  const all = envelopes.data ?? []
  const active = all.filter((envelope) => !envelope.archived_at)
  const archived = all.filter((envelope) => envelope.archived_at)

  const openForm = (target: Envelope | 'new') => {
    create.reset()
    update.reset()
    setEditing(target)
  }
  const saving = editing === 'new' ? create : update

  return (
    <>
      <header className="flex flex-col gap-0.5">
        <p className="m-0 text-[13px] font-semibold text-muted">
          {space.kind === 'shared' ? space.name : 'Personal'}
        </p>
        <h1 className="m-0 font-display text-3xl font-bold tracking-tight">Presupuesto</h1>
      </header>

      <div className="flex items-baseline justify-between gap-3">
        <h2 className="m-0 font-display text-xl font-bold">Sobres</h2>
        {active.length > 0 && (
          <Button variant="ghost" onClick={() => openForm('new')}>
            <Icon name="plus" size={18} strokeWidth={2.4} />
            Nuevo sobre
          </Button>
        )}
      </div>

      {envelopes.isPending && <PageLoading />}
      {envelopes.isError && (
        <PageError
          message={errorMessage(envelopes.error)}
          onRetry={() => void envelopes.refetch()}
        />
      )}

      {envelopes.isSuccess && active.length === 0 && (
        <Card as="section" aria-label="Sin sobres" className="items-start">
          <p className="m-0 font-extrabold">Aún no tienes sobres</p>
          {archived.length === 0 ? (
            <p className="m-0 text-sm text-muted">
              Los sobres reparten tu plata del mes: obligatorios, día a día y ahorro. Parte con los
              sugeridos y ajústalos, o crea los tuyos.
            </p>
          ) : (
            // La API solo crea los sugeridos en un espacio sin ningún sobre, ni archivado.
            <p className="m-0 text-sm text-muted">
              Tus sobres están archivados. Desarchívalos en “Ver archivados” o crea uno nuevo.
            </p>
          )}
          {seed.isError && (
            <p role="alert" className="m-0 rounded-tile bg-warn-soft p-3 text-sm text-warn-ink">
              {errorMessage(
                seed.error,
                'No pudimos crear los sobres sugeridos. Inténtalo de nuevo.',
              )}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {archived.length === 0 && (
              <Button disabled={seed.isPending} onClick={() => seed.mutate()}>
                {seed.isPending ? 'Creando sobres…' : 'Usar sobres sugeridos'}
              </Button>
            )}
            <Button
              variant={archived.length === 0 ? 'secondary' : 'primary'}
              onClick={() => openForm('new')}
            >
              Crear sobre
            </Button>
          </div>
        </Card>
      )}

      {envelopes.isSuccess && active.length > 0 && (
        <Card as="section" aria-label="Sobres" className="gap-0 py-2">
          {groupEnvelopes(active).map((group, index) => (
            <Fragment key={group.kind}>
              <h3
                className={cn(
                  'm-0 py-2 text-xs font-extrabold tracking-wide text-muted uppercase',
                  index > 0 && 'mt-2 border-t border-line pt-4',
                )}
              >
                {group.label}
              </h3>
              {group.envelopes.length === 0 ? (
                <p className="m-0 pb-2 text-sm text-muted">Sin sobres en este grupo.</p>
              ) : (
                <ul aria-label={group.label} className="m-0 flex list-none flex-col p-0">
                  {group.envelopes.map((envelope) => (
                    <li key={envelope.id}>
                      <EnvelopeRow envelope={envelope} onClick={() => openForm(envelope)} />
                    </li>
                  ))}
                </ul>
              )}
            </Fragment>
          ))}
        </Card>
      )}

      {envelopes.isSuccess && (
        <div className="flex flex-col gap-3">
          <Button
            variant="ghost"
            className="self-start"
            aria-expanded={showArchived}
            onClick={() => setShowArchived((value) => !value)}
          >
            {showArchived ? 'Ocultar archivados' : 'Ver archivados'}
          </Button>
          {showArchived && (
            <Card as="section" aria-label="Archivados" className="gap-0 py-2">
              {archived.length === 0 && (
                <p className="m-0 py-2 text-sm text-muted">No tienes sobres archivados.</p>
              )}
              <ul className="m-0 flex list-none flex-col p-0">
                {archived.map((envelope) => (
                  <li key={envelope.id} className="flex items-center gap-3 py-2">
                    <CategoryIcon
                      icon={envelopeIcon(envelope.icon)}
                      tone={envelopeTone(envelope.color)}
                    />
                    <span className="min-w-0 flex-1 truncate font-extrabold">{envelope.name}</span>
                    <Button
                      variant="secondary"
                      disabled={archive.isPending}
                      aria-label={`Desarchivar ${envelope.name}`}
                      onClick={() => archive.mutate({ id: envelope.id, archived: false })}
                    >
                      Desarchivar
                    </Button>
                  </li>
                ))}
              </ul>
            </Card>
          )}
          {!archiving && archive.isError && (
            <p role="alert" className="m-0 rounded-tile bg-warn-soft p-3 text-sm text-warn-ink">
              {errorMessage(archive.error, 'No pudimos desarchivar el sobre. Inténtalo de nuevo.')}
            </p>
          )}
        </div>
      )}

      {editing && (
        <Dialog
          title={editing === 'new' ? 'Nuevo sobre' : 'Editar sobre'}
          onClose={() => setEditing(null)}
        >
          <EnvelopeForm
            defaultValues={editing === 'new' ? emptyEnvelopeForm() : envelopeToForm(editing)}
            submitLabel={editing === 'new' ? 'Crear sobre' : 'Guardar cambios'}
            pending={saving.isPending}
            apiError={saving.isError ? errorMessage(saving.error, SAVE_ERROR) : undefined}
            onCancel={() => setEditing(null)}
            onArchive={
              editing === 'new'
                ? undefined
                : () => {
                    archive.reset()
                    setEditing(null)
                    setArchiving(editing)
                  }
            }
            onSubmit={(fields) => {
              const done = { onSuccess: () => setEditing(null) }
              if (editing === 'new') create.mutate(fields, done)
              else update.mutate({ id: editing.id, fields }, done)
            }}
          />
        </Dialog>
      )}

      {archiving && (
        <Dialog title={`¿Archivar ${archiving.name}?`} onClose={() => setArchiving(null)}>
          <p className="m-0 text-sm text-muted">
            Dejará de aparecer en tu presupuesto. Puedes verlo y desarchivarlo en “Ver archivados”.
          </p>
          {archive.isError && (
            <p role="alert" className="m-0 rounded-tile bg-warn-soft p-3 text-sm text-warn-ink">
              {errorMessage(archive.error, ARCHIVE_ERROR)}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button
              disabled={archive.isPending}
              onClick={() =>
                archive.mutate(
                  { id: archiving.id, archived: true },
                  { onSuccess: () => setArchiving(null) },
                )
              }
            >
              {archive.isPending ? 'Archivando…' : 'Archivar'}
            </Button>
            <Button variant="ghost" onClick={() => setArchiving(null)}>
              Cancelar
            </Button>
          </div>
        </Dialog>
      )}
    </>
  )
}

function EnvelopeRow({ envelope, onClick }: { envelope: Envelope; onClick: () => void }) {
  const pace = paceLabel(envelope)
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-tile bg-transparent px-1 py-2 text-left text-ink transition-colors hover:bg-bg focus-visible:outline-2 focus-visible:outline-accent"
    >
      <CategoryIcon icon={envelopeIcon(envelope.icon)} tone={envelopeTone(envelope.color)} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-extrabold">{envelope.name}</span>
        {pace && (
          <span className="truncate text-sm text-muted">
            {pace.charAt(0).toUpperCase() + pace.slice(1)}
          </span>
        )}
      </span>
      <span aria-hidden="true" className="text-muted">
        ›
      </span>
    </button>
  )
}
