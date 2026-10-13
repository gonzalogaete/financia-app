import { useState, type FormEvent } from 'react'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Dialog } from '@/components/ui/Dialog'
import { TextField } from '@/components/ui/TextField'
import { useUpdateProfile } from '@/features/household/api'
import { errorMessage } from '@/lib/api-error'
import { PasswordForm } from './PasswordForm'

interface Me {
  display_name: string
  avatar_url: string | null
  email: string
  has_password: boolean
}

/** Ajustes → tu cuenta: nombre, correo y clave (crearla si entró solo con Google). */
export function AccountSection({ me }: { me: Me }) {
  const [dialog, setDialog] = useState<'name' | 'password' | null>(null)
  const [saved, setSaved] = useState<string | null>(null)
  const close = () => setDialog(null)

  return (
    <Card as="section" aria-label="Tu cuenta" className="gap-4">
      <div className="flex items-center gap-3">
        <Avatar name={me.display_name || me.email} src={me.avatar_url} size={48} />
        <div className="flex min-w-0 flex-col">
          <span className="truncate font-extrabold">{me.display_name}</span>
          <span className="truncate text-sm text-muted">{me.email}</span>
        </div>
      </div>
      {saved && (
        <p role="status" className="m-0 rounded-tile bg-env-green p-3 text-sm text-env-green-ink">
          {saved}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={() => setDialog('name')}>
          Editar nombre
        </Button>
        <Button variant="secondary" onClick={() => setDialog('password')}>
          {me.has_password ? 'Cambiar clave' : 'Crear una clave'}
        </Button>
      </div>
      {!me.has_password && (
        <p className="m-0 text-xs text-muted">
          Con una clave también puedes entrar con tu correo, sin Google.
        </p>
      )}

      {dialog === 'name' && (
        <Dialog title="Tu nombre" onClose={close}>
          <NameForm
            initial={me.display_name}
            onDone={() => {
              close()
              setSaved('Nombre actualizado.')
            }}
          />
        </Dialog>
      )}
      {dialog === 'password' && (
        <Dialog title={me.has_password ? 'Cambiar clave' : 'Crear una clave'} onClose={close}>
          <PasswordForm
            submitLabel="Guardar clave"
            onDone={() => {
              close()
              setSaved('Clave guardada.')
            }}
          />
        </Dialog>
      )}
    </Card>
  )
}

function NameForm({ initial, onDone }: { initial: string; onDone: () => void }) {
  const update = useUpdateProfile()
  const [name, setName] = useState(initial)
  const [error, setError] = useState<string>()

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const value = name.trim()
    const problem =
      value.length === 0
        ? 'Escribe tu nombre.'
        : value.length > 80
          ? 'El nombre puede tener hasta 80 caracteres.'
          : undefined
    setError(problem)
    if (problem) return
    update.mutate(value, { onSuccess: onDone })
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-3">
      <TextField
        label="Nombre"
        autoComplete="name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        error={error}
      />
      {update.isError && (
        <p role="alert" className="m-0 rounded-tile bg-warn-soft p-3 text-sm text-warn-ink">
          {errorMessage(update.error)}
        </p>
      )}
      <Button type="submit" disabled={update.isPending}>
        {update.isPending ? 'Guardando…' : 'Guardar'}
      </Button>
    </form>
  )
}
