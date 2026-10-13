import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/TextField'
import { passwordProblem, useUpdatePassword } from '@/features/auth/api'
import { errorMessage } from '@/lib/api-error'

/** Clave nueva + confirmación. Define la clave (si entró con Google) o la cambia. */
export function PasswordForm({ submitLabel, onDone }: { submitLabel: string; onDone: () => void }) {
  const update = useUpdatePassword()
  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const [errors, setErrors] = useState<{ password?: string; repeat?: string }>({})

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const next = {
      password: passwordProblem(password) ?? undefined,
      repeat: repeat === password ? undefined : 'Las claves no coinciden.',
    }
    setErrors(next)
    if (next.password || next.repeat) return
    update.mutate(password, { onSuccess: onDone })
  }

  return (
    <form noValidate onSubmit={submit} className="flex w-full flex-col gap-3">
      <TextField
        label="Clave nueva"
        type="password"
        autoComplete="new-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        error={errors.password}
      />
      <TextField
        label="Repite la clave"
        type="password"
        autoComplete="new-password"
        value={repeat}
        onChange={(e) => setRepeat(e.target.value)}
        error={errors.repeat}
      />
      <p className="m-0 text-left text-xs text-muted">
        Al menos 8 caracteres, con letras y números.
      </p>
      {update.isError && (
        <p
          role="alert"
          className="m-0 rounded-tile bg-warn-soft p-3 text-left text-sm text-warn-ink"
        >
          {errorMessage(update.error)}
        </p>
      )}
      <Button type="submit" block disabled={update.isPending}>
        {update.isPending ? 'Guardando…' : submitLabel}
      </Button>
    </form>
  )
}
