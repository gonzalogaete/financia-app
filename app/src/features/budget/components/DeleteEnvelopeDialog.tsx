import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { SelectField } from '@/components/ui/SelectField'
import { errorMessage } from '@/lib/api-error'
import { useDeleteEnvelope, type BudgetLine, type DeleteMovements } from '../api'

const plural = (count: number) => (count === 1 ? '1 gasto' : `${count} gastos`)

/**
 * Eliminar un sobre. Sin gastos, solo confirma. Con gastos, pregunta qué hacer con ellos: pasarlos
 * a otro sobre, dejarlos sin sobre (para clasificar después) o eliminarlos con el sobre.
 */
export function DeleteEnvelopeDialog({
  spaceId,
  line,
  lines,
  onClose,
  onDeleted,
}: {
  spaceId: string
  line: BudgetLine
  /** Los sobres del espacio, para elegir a cuál mover los gastos. */
  lines: BudgetLine[]
  onClose: () => void
  onDeleted: () => void
}) {
  const remove = useDeleteEnvelope(spaceId)
  const targets = lines.filter(
    (item) => item.envelope_id !== line.envelope_id && !item.is_contribution,
  )
  const [choice, setChoice] = useState<DeleteMovements>(targets.length > 0 ? 'move' : 'unassign')
  const [moveTo, setMoveTo] = useState(targets[0]?.envelope_id ?? '')
  const count = line.movement_count

  const options: { value: DeleteMovements; label: string; detail?: string }[] = [
    ...(targets.length > 0 ? [{ value: 'move' as const, label: 'Pasarlos a otro sobre' }] : []),
    {
      value: 'unassign',
      label: 'Dejarlos sin sobre',
      detail: 'Siguen en tus cuentas y los clasificas después.',
    },
    {
      value: 'delete',
      label: 'Eliminarlos con el sobre',
      detail: 'Se borran y los saldos de las cuentas vuelven a como estaban antes de esos gastos.',
    },
  ]

  return (
    <Dialog title={`Eliminar ${line.name}`} onClose={onClose}>
      <form
        className="flex flex-col gap-4"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          remove.mutate(
            count === 0
              ? { id: line.envelope_id }
              : {
                  id: line.envelope_id,
                  movements: choice,
                  moveTo: choice === 'move' ? moveTo : undefined,
                },
            { onSuccess: onDeleted },
          )
        }}
      >
        {count === 0 ? (
          <p className="m-0 text-sm">¿Seguro? El sobre no tiene gastos y deja de aparecer.</p>
        ) : (
          <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
            <legend className="mb-2 p-0 text-sm font-bold">
              Tiene {plural(count)}. ¿Qué hacemos con {count === 1 ? 'él' : 'ellos'}?
            </legend>
            {options.map((option) => (
              <label key={option.value} className="flex min-h-11 items-start gap-3 text-sm">
                <input
                  type="radio"
                  name="movements"
                  className="mt-0.5 size-5 shrink-0 accent-(--color-accent)"
                  checked={choice === option.value}
                  onChange={() => setChoice(option.value)}
                />
                <span className="flex flex-col">
                  <span className="font-bold">{option.label}</span>
                  {option.detail && <span className="text-[13px] text-muted">{option.detail}</span>}
                </span>
              </label>
            ))}
            {choice === 'move' && (
              <SelectField
                label="Sobre de destino"
                value={moveTo}
                onChange={(event) => setMoveTo(event.target.value)}
              >
                {targets.map((item) => (
                  <option key={item.envelope_id} value={item.envelope_id}>
                    {item.name}
                  </option>
                ))}
              </SelectField>
            )}
          </fieldset>
        )}
        {remove.error && (
          <p role="alert" className="m-0 rounded-tile bg-warn-soft p-3 text-sm text-warn-ink">
            {errorMessage(remove.error)}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button
            type="submit"
            variant="secondary"
            className="text-over"
            disabled={remove.isPending}
          >
            {remove.isPending ? 'Eliminando…' : count === 0 ? 'Sí, eliminar' : 'Eliminar sobre'}
          </Button>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
