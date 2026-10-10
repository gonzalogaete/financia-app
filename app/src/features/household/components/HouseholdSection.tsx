import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { PageError, PageLoading } from '@/components/layout/PageStatus'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Dialog } from '@/components/ui/Dialog'
import { useActiveSpace } from '@/features/space/active-space'
import { useSpaceMembers, type Space, type SpaceMember } from '@/features/space/api'
import { errorMessage } from '@/lib/api-error'
import { cn } from '@/lib/cn'
import {
  useInvites,
  useLeaveHousehold,
  useMe,
  useRemoveMember,
  useRevokeInvite,
  useTransferOwnership,
  useUpdateHousehold,
  type Invite,
} from '../api'
import { formatInviteDate, householdErrorMessage } from '../invite'
import { roleLabel } from '../labels'
import { householdFormSchema, type HouseholdFormInput, type HouseholdFormValues } from '../schema'
import { ConfirmDialog } from './ConfirmDialog'
import { InviteDialog } from './InviteDialog'

type Action =
  | { kind: 'rename' }
  | { kind: 'invite' }
  | { kind: 'revoke'; invite: Invite }
  | { kind: 'remove'; member: SpaceMember }
  | { kind: 'transfer'; member: SpaceMember }
  | { kind: 'leave' }

const memberName = (member: SpaceMember) => member.display_name || 'Sin nombre'

/** Ajustes → Hogar: nombre, miembros, invitaciones y salir (issue #9). */
export function HouseholdSection({ household }: { household: Space }) {
  const [action, setAction] = useState<Action | null>(null)
  const me = useMe()
  const members = useSpaceMembers(household.id)
  const isOwner = household.role === 'owner'
  const close = () => setAction(null)

  return (
    <>
      <Card as="section" aria-labelledby="household-title">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col">
            <h2 id="household-title" className="m-0 text-base font-extrabold">
              Hogar
            </h2>
            <span className="truncate font-bold">{household.name}</span>
            <span className="text-sm text-muted">Tu rol: {roleLabel(household.role)}</span>
          </div>
          {isOwner && (
            <Button variant="ghost" onClick={() => setAction({ kind: 'rename' })}>
              Cambiar nombre
            </Button>
          )}
        </div>

        <h3 className="m-0 mt-2 text-sm font-extrabold text-muted">Miembros</h3>
        {members.isPending && <PageLoading />}
        {members.isError && (
          <PageError message={errorMessage(members.error)} onRetry={() => void members.refetch()} />
        )}
        {members.isSuccess && (
          <ul className="m-0 flex list-none flex-col p-0">
            {members.data.map((member) => {
              const self = member.user_id === me.data?.id
              return (
                <li
                  key={member.user_id}
                  className="flex flex-wrap items-center gap-3 border-t border-line py-3 first:border-t-0"
                >
                  <Avatar name={memberName(member)} src={member.avatar_url} size={36} />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate font-extrabold">
                      {memberName(member)}
                      {self && <span className="font-semibold text-muted"> (tú)</span>}
                    </span>
                    <span className="text-sm text-muted">{roleLabel(member.role)}</span>
                  </div>
                  {isOwner && !self && (
                    <div className="flex flex-wrap gap-1">
                      <Button
                        variant="ghost"
                        aria-label={`Hacer propietario a ${memberName(member)}`}
                        onClick={() => setAction({ kind: 'transfer', member })}
                      >
                        Hacer propietario
                      </Button>
                      <Button
                        variant="ghost"
                        aria-label={`Quitar a ${memberName(member)} del hogar`}
                        onClick={() => setAction({ kind: 'remove', member })}
                      >
                        Quitar
                      </Button>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        )}

        {isOwner && (
          <PendingInvites
            household={household}
            onRevoke={(invite) => setAction({ kind: 'revoke', invite })}
            onInvite={() => setAction({ kind: 'invite' })}
          />
        )}

        <LeaveControl
          isOwner={isOwner}
          memberCount={members.data?.length ?? household.member_count}
          onLeave={() => setAction({ kind: 'leave' })}
        />
      </Card>

      {action?.kind === 'rename' && <RenameDialog household={household} onClose={close} />}
      {action?.kind === 'invite' && <InviteDialog household={household} onClose={close} />}
      {action?.kind === 'revoke' && (
        <RevokeDialog household={household} invite={action.invite} onClose={close} />
      )}
      {action?.kind === 'remove' && (
        <RemoveDialog household={household} member={action.member} onClose={close} />
      )}
      {action?.kind === 'transfer' && (
        <TransferDialog household={household} member={action.member} onClose={close} />
      )}
      {action?.kind === 'leave' && (
        <LeaveDialog
          household={household}
          alone={(members.data?.length ?? household.member_count) <= 1}
          onClose={close}
        />
      )}
    </>
  )
}

function PendingInvites({
  household,
  onInvite,
  onRevoke,
}: {
  household: Space
  onInvite: () => void
  onRevoke: (invite: Invite) => void
}) {
  const invites = useInvites(household.id)
  const pending = (invites.data ?? []).filter((invite) => invite.status === 'pending')

  return (
    <>
      <Button className="self-start" onClick={onInvite}>
        Invitar a alguien
      </Button>
      {invites.isError && (
        <PageError message={errorMessage(invites.error)} onRetry={() => void invites.refetch()} />
      )}
      {pending.length > 0 && (
        <>
          <h3 className="m-0 mt-2 text-sm font-extrabold text-muted">Invitaciones pendientes</h3>
          <ul className="m-0 flex list-none flex-col p-0">
            {pending.map((invite) => (
              <li
                key={invite.id}
                className="flex flex-wrap items-center gap-3 border-t border-line py-3 first:border-t-0"
              >
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-bold">Enlace de {invite.created_by_name}</span>
                  <span className="text-sm text-muted">
                    Vence el {formatInviteDate(invite.expires_at)}
                  </span>
                </div>
                <Button
                  variant="ghost"
                  aria-label={`Revocar la invitación que vence el ${formatInviteDate(invite.expires_at)}`}
                  onClick={() => onRevoke(invite)}
                >
                  Revocar
                </Button>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}

function LeaveControl({
  isOwner,
  memberCount,
  onLeave,
}: {
  isOwner: boolean
  memberCount: number
  onLeave: () => void
}) {
  const blocked = isOwner && memberCount > 1
  return (
    <div className="mt-2 flex flex-col gap-1.5 border-t border-line pt-3">
      <Button
        variant="secondary"
        className="self-start"
        disabled={blocked}
        aria-describedby={blocked ? 'leave-blocked' : undefined}
        onClick={onLeave}
      >
        {memberCount <= 1 ? 'Salir y eliminar el hogar' : 'Salir del hogar'}
      </Button>
      {blocked && (
        <p id="leave-blocked" className="m-0 text-sm text-muted">
          Eres el propietario: antes de salir, haz propietario a otro miembro.
        </p>
      )}
    </div>
  )
}

function RenameDialog({ household, onClose }: { household: Space; onClose: () => void }) {
  const update = useUpdateHousehold(household.id)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<HouseholdFormInput, unknown, HouseholdFormValues>({
    resolver: zodResolver(householdFormSchema),
    defaultValues: { name: household.name },
  })
  const fieldError = errors.name?.message
  const onSubmit = handleSubmit(({ name }) => update.mutate(name, { onSuccess: onClose }))

  return (
    <Dialog title="Cambiar nombre del hogar" onClose={onClose}>
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="household-rename" className="text-sm font-bold">
            Nombre del hogar
          </label>
          <input
            id="household-rename"
            type="text"
            autoComplete="off"
            aria-invalid={fieldError ? true : undefined}
            aria-describedby={fieldError ? 'household-rename-error' : undefined}
            className={cn(
              'min-h-11 rounded-tile border bg-surface px-3 text-base text-ink',
              'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent',
              fieldError ? 'border-over' : 'border-line',
            )}
            {...register('name')}
          />
          {fieldError && (
            <p id="household-rename-error" className="m-0 text-sm font-semibold text-over">
              {fieldError}
            </p>
          )}
        </div>
        {update.isError && (
          <p role="alert" className="m-0 rounded-tile bg-warn-soft p-3 text-sm text-warn-ink">
            {householdErrorMessage(update.error)}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={update.isPending}>
            {update.isPending ? 'Guardando…' : 'Guardar'}
          </Button>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
        </div>
      </form>
    </Dialog>
  )
}

interface DialogBase {
  household: Space
  onClose: () => void
}

function RevokeDialog({ household, invite, onClose }: DialogBase & { invite: Invite }) {
  const revoke = useRevokeInvite(household.id)
  return (
    <ConfirmDialog
      title="¿Revocar la invitación?"
      confirmLabel="Revocar"
      pendingLabel="Revocando…"
      pending={revoke.isPending}
      error={revoke.isError ? householdErrorMessage(revoke.error) : undefined}
      onConfirm={() => revoke.mutate(invite.id, { onSuccess: onClose })}
      onClose={onClose}
    >
      <p className="m-0">
        El enlace que vence el {formatInviteDate(invite.expires_at)} dejará de funcionar.
      </p>
    </ConfirmDialog>
  )
}

function RemoveDialog({ household, member, onClose }: DialogBase & { member: SpaceMember }) {
  const remove = useRemoveMember(household.id)
  const name = memberName(member)
  return (
    <ConfirmDialog
      title={`¿Quitar a ${name} del hogar?`}
      confirmLabel="Quitar del hogar"
      pendingLabel="Quitando…"
      pending={remove.isPending}
      error={remove.isError ? householdErrorMessage(remove.error) : undefined}
      onConfirm={() => remove.mutate(member.user_id, { onSuccess: onClose })}
      onClose={onClose}
    >
      <p className="m-0">Perderá el acceso a “{household.name}” de inmediato.</p>
      <p className="m-0">
        Su historial (gastos que pagó, saldos e ingresos) se conserva y sus cuentas del hogar pasan
        a ser conjuntas. Podrá volver solo con una invitación nueva.
      </p>
    </ConfirmDialog>
  )
}

function TransferDialog({ household, member, onClose }: DialogBase & { member: SpaceMember }) {
  const transfer = useTransferOwnership(household.id)
  const name = memberName(member)
  return (
    <ConfirmDialog
      title={`¿Hacer propietario a ${name}?`}
      confirmLabel="Hacer propietario"
      pendingLabel="Transfiriendo…"
      pending={transfer.isPending}
      error={transfer.isError ? householdErrorMessage(transfer.error) : undefined}
      onConfirm={() => transfer.mutate(member.user_id, { onSuccess: onClose })}
      onClose={onClose}
    >
      <p className="m-0">
        {name} podrá cambiar el nombre, invitar y quitar personas. Tú pasarás a ser miembro.
      </p>
    </ConfirmDialog>
  )
}

function LeaveDialog({ household, alone, onClose }: DialogBase & { alone: boolean }) {
  const leave = useLeaveHousehold(household.id)
  const { spaces, setSpace } = useActiveSpace()
  const personalId = spaces.find((space) => space.kind === 'personal')?.id

  const confirm = async () => {
    try {
      await leave.mutateAsync()
    } catch {
      return // El error se muestra desde el estado de la mutación.
    }
    // La sección suele estar ya desmontada (el hogar dejó de existir para ti): vuelve a Personal.
    onClose()
    if (personalId) setSpace(personalId)
  }

  return (
    <ConfirmDialog
      title={alone ? '¿Salir y eliminar el hogar?' : `¿Salir de “${household.name}”?`}
      confirmLabel={alone ? 'Salir y eliminar' : 'Salir del hogar'}
      pendingLabel="Saliendo…"
      pending={leave.isPending}
      error={leave.isError ? householdErrorMessage(leave.error) : undefined}
      onConfirm={() => void confirm()}
      onClose={onClose}
    >
      {alone ? (
        <p className="m-0">
          Eres el único miembro: el hogar y todo lo registrado en él se eliminarán. No se puede
          deshacer.
        </p>
      ) : (
        <p className="m-0">
          Perderás el acceso de inmediato. Tu historial en el hogar se conserva para los demás y
          podrás volver solo con una invitación nueva.
        </p>
      )}
    </ConfirmDialog>
  )
}
