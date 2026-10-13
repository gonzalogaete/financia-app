import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { TextField } from '@/components/ui/TextField'
import { errorMessage } from '@/lib/api-error'
import { useCreateGroup, useDeleteGroup, useRenameGroup, type EnvelopeGroup } from '../api'

/** Crear, renombrar o eliminar (si está vacío) un grupo de sobres. */
export function GroupDialog({
  spaceId,
  group,
  onClose,
}: {
  spaceId: string
  group?: EnvelopeGroup
  onClose: () => void
}) {
  const create = useCreateGroup(spaceId)
  const rename = useRenameGroup(spaceId)
  const remove = useDeleteGroup(spaceId)
  const [name, setName] = useState(group?.name ?? '')
  const [nameError, setNameError] = useState<string>()
  const pending = create.isPending || rename.isPending
  const error = create.error ?? rename.error ?? remove.error

  return (
    <Dialog title={group ? 'Editar grupo' : 'Nuevo grupo'} onClose={onClose}>
      <form
        className="flex flex-col gap-4"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          const trimmed = name.trim()
          if (!trimmed) {
            setNameError('Ponle un nombre al grupo')
            return
          }
          if (group) rename.mutate({ id: group.id, name: trimmed }, { onSuccess: onClose })
          else create.mutate(trimmed, { onSuccess: onClose })
        }}
      >
        <TextField
          label="Nombre"
          value={name}
          maxLength={40}
          placeholder="Gastos del mes, Vivienda…"
          error={nameError}
          onChange={(event) => {
            setName(event.target.value)
            setNameError(undefined)
          }}
        />
        {error && (
          <p role="alert" className="m-0 rounded-tile bg-warn-soft p-3 text-sm text-warn-ink">
            {errorMessage(error)}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={pending}>
            {pending ? 'Guardando…' : 'Guardar'}
          </Button>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          {group && (
            <Button
              variant="ghost"
              className="ml-auto text-over"
              disabled={remove.isPending}
              onClick={() => remove.mutate(group.id, { onSuccess: onClose })}
            >
              Eliminar grupo
            </Button>
          )}
        </div>
      </form>
    </Dialog>
  )
}
