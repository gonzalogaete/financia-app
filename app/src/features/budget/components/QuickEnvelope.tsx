import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { MoneyInput } from '@/components/ui/MoneyInput'
import { SelectField } from '@/components/ui/SelectField'
import { TextField } from '@/components/ui/TextField'
import { errorMessage } from '@/lib/api-error'
import { useCreateEnvelope, useCreateGroup, useEnvelopeGroups } from '../api'

/** Grupo que se crea si el espacio aún no tiene ninguno. */
const DEFAULT_GROUP = 'Gastos del mes'

/**
 * Crear un sobre sin salir del registro de un gasto: nombre y, opcional, cuánto destinas al mes.
 * Va dentro del formulario del movimiento, así que no es un <form> propio (Enter crea el sobre).
 */
export function QuickEnvelope({
  spaceId,
  onCreated,
  onCancel,
}: {
  spaceId: string
  onCreated: (envelopeId: string) => void
  onCancel: () => void
}) {
  const groups = useEnvelopeGroups(spaceId)
  const createGroup = useCreateGroup(spaceId)
  const createEnvelope = useCreateEnvelope(spaceId)
  const [name, setName] = useState('')
  const [amount, setAmount] = useState<number | null>(null)
  const [groupId, setGroupId] = useState('')
  const [problem, setProblem] = useState<string>()
  const list = groups.data ?? []
  const pending = createGroup.isPending || createEnvelope.isPending
  const error = createGroup.error ?? createEnvelope.error

  const create = async () => {
    const trimmed = name.trim()
    if (!trimmed) return setProblem('Ponle un nombre al sobre')
    try {
      const group = groupId || list[0]?.id || (await createGroup.mutateAsync(DEFAULT_GROUP))
      const id = await createEnvelope.mutateAsync({
        name: trimmed,
        groupId: group,
        isMandatory: false,
        paysOnce: false,
        amount,
        currency: 'CLP',
      })
      onCreated(id)
    } catch {
      // El error queda en la mutación y se muestra abajo.
    }
  }

  return (
    <div className="flex flex-col gap-3 rounded-tile border border-line p-3">
      <span className="text-sm font-bold">Nuevo sobre</span>
      <TextField
        label="Nombre del sobre"
        value={name}
        maxLength={40}
        placeholder="Comida, Transporte, Mascotas…"
        error={problem}
        autoFocus
        onChange={(event) => {
          setName(event.target.value)
          setProblem(undefined)
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault()
            void create()
          }
        }}
      />
      <label className="flex flex-col gap-1.5 text-sm font-bold">
        Cuánto destinas al mes (opcional)
        <MoneyInput
          value={amount}
          onChange={setAmount}
          currency="CLP"
          allowNegative={false}
          placeholder="$0"
        />
      </label>
      {list.length > 1 && (
        <SelectField
          label="Grupo"
          value={groupId || list[0]?.id}
          onChange={(event) => setGroupId(event.target.value)}
        >
          {list.map((group) => (
            <option key={group.id} value={group.id}>
              {group.name}
            </option>
          ))}
        </SelectField>
      )}
      {error && (
        <p role="alert" className="m-0 text-sm text-over">
          {errorMessage(error)}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" disabled={pending} onClick={() => void create()}>
          {pending ? 'Creando…' : 'Crear sobre'}
        </Button>
        <Button variant="ghost" onClick={onCancel}>
          Cancelar
        </Button>
      </div>
    </div>
  )
}
