import { useState } from 'react'
import { Amount } from '@/components/ui/Amount'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Dialog } from '@/components/ui/Dialog'
import { MoneyInput } from '@/components/ui/MoneyInput'
import { errorMessage } from '@/lib/api-error'
import { useSetUnassignedBalance, type Account } from '../api'

/**
 * Dinero sin cuenta (D-036): lo que tienes sin asignarlo a una cuenta. Solo se cambia su saldo
 * inicial; después sube y baja con los movimientos registrados "sin cuenta".
 */
export function PocketCard({ spaceId, pocket }: { spaceId: string; pocket?: Account }) {
  const [editing, setEditing] = useState(false)
  return (
    <Card as="section" aria-labelledby="pocket-title" className="flex-row items-center gap-3">
      <span className="flex min-w-0 flex-1 flex-col">
        <h2 id="pocket-title" className="m-0 text-base font-extrabold">
          Dinero sin cuenta
        </h2>
        <span className="text-[13px] text-muted">Lo que tienes fuera de tus cuentas</span>
      </span>
      <Amount value={pocket?.balance ?? 0} className="font-extrabold" />
      <Button variant="ghost" onClick={() => setEditing(true)}>
        {pocket ? 'Editar' : 'Agregar'}
      </Button>
      {editing && (
        <PocketDialog
          spaceId={spaceId}
          initial={pocket?.opening_balance ?? null}
          onClose={() => setEditing(false)}
        />
      )}
    </Card>
  )
}

function PocketDialog({
  spaceId,
  initial,
  onClose,
}: {
  spaceId: string
  initial: number | null
  onClose: () => void
}) {
  const save = useSetUnassignedBalance(spaceId)
  const [amount, setAmount] = useState<number | null>(initial)
  return (
    <Dialog title="Dinero sin cuenta" onClose={onClose}>
      <form
        className="flex flex-col gap-4"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          save.mutate(amount ?? 0, { onSuccess: onClose })
        }}
      >
        <label className="flex flex-col gap-1.5 text-sm font-bold">
          Cuánto tenías al empezar
          <MoneyInput
            value={amount}
            onChange={setAmount}
            currency="CLP"
            allowNegative={false}
            placeholder="0"
          />
        </label>
        <p className="m-0 text-[13px] text-muted">
          Después, lo que registres "sin cuenta" lo hace subir o bajar.
        </p>
        {save.error && (
          <p role="alert" className="m-0 text-sm text-over">
            {errorMessage(save.error)}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={save.isPending}>
            {save.isPending ? 'Guardando…' : 'Guardar'}
          </Button>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
