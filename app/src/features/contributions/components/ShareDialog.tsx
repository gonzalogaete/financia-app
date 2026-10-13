import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { TextField } from '@/components/ui/TextField'
import { errorMessage } from '@/lib/api-error'
import { useSetMyShare, type HouseholdMember } from '../api'

/**
 * Mi porcentaje del Hogar: aceptar la propuesta (en proporción a los sueldos, sin mostrarlos) o
 * fijar uno propio, desde este mes.
 */
export function ShareDialog({
  householdId,
  me,
  onClose,
}: {
  householdId: string
  me: HouseholdMember
  onClose: () => void
}) {
  const save = useSetMyShare(householdId)
  const [mode, setMode] = useState<'suggested' | 'custom'>(me.is_custom ? 'custom' : 'suggested')
  const [percent, setPercent] = useState(String(me.share_bp / 100).replace('.', ','))
  const [problem, setProblem] = useState<string>()

  return (
    <Dialog title="Tu parte del hogar" onClose={onClose}>
      <form
        className="flex flex-col gap-4"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          if (mode === 'suggested') return save.mutate(null, { onSuccess: onClose })
          const value = Number(percent.replace(',', '.'))
          if (!Number.isFinite(value) || value < 0 || value > 100) {
            return setProblem('El porcentaje va entre 0 y 100')
          }
          save.mutate(Math.round(value * 100), { onSuccess: onClose })
        }}
      >
        <SegmentedControl
          label="Cómo se calcula tu parte"
          options={[
            { value: 'suggested', label: 'Propuesta' },
            { value: 'custom', label: 'Fijo' },
          ]}
          value={mode}
          onChange={setMode}
        />
        {mode === 'suggested' ? (
          <p className="m-0 text-sm text-muted">
            La app reparte en proporción a los sueldos (o en partes iguales si falta alguno). Nadie
            ve el sueldo del otro: solo los porcentajes.
          </p>
        ) : (
          <TextField
            label="Tu porcentaje"
            inputMode="decimal"
            value={percent}
            onChange={(event) => {
              setPercent(event.target.value.replace(/[^\d,.]/g, '').slice(0, 6))
              setProblem(undefined)
            }}
          />
        )}
        <p className="m-0 text-[13px] text-muted">
          Rige desde este mes; los anteriores no cambian.
        </p>
        {(problem ?? save.error) && (
          <p role="alert" className="m-0 rounded-tile bg-warn-soft p-3 text-sm text-warn-ink">
            {problem ?? errorMessage(save.error)}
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
