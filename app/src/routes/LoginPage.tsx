import { getRouteApi, useNavigate } from '@tanstack/react-router'
import { useState, type FormEvent } from 'react'
import { Logo } from '@/components/layout/Logo'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { TextField } from '@/components/ui/TextField'
import {
  passwordProblem,
  useRequestPasswordReset,
  useSignInWithGoogle,
  useSignInWithPassword,
  useSignUp,
} from '@/features/auth/api'
import { errorMessage } from '@/lib/api-error'

const route = getRouteApi('/login')

type Mode = 'signin' | 'signup' | 'reset'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** `/login`: Google o correo con clave (D-033), crear cuenta y recuperar la clave. */
export function LoginPage() {
  const { redirect, error } = route.useSearch()
  const [mode, setMode] = useState<Mode>('signin')
  const [done, setDone] = useState<string | null>(null)
  const google = useSignInWithGoogle()

  const switchTo = (next: Mode) => {
    setMode(next)
    setDone(null)
  }

  return (
    <main className="flex min-h-dvh items-center justify-center px-5 py-10">
      <Card className="w-full max-w-sm items-center gap-5 p-7 text-center">
        <h1 className="m-0">
          <Logo size="lg" />
        </h1>

        {(error || google.isError) && (
          <p
            role="alert"
            className="m-0 w-full rounded-tile bg-warn-soft p-3 text-sm text-warn-ink"
          >
            {google.isError ? errorMessage(google.error) : error}
          </p>
        )}

        {done ? (
          <div className="flex w-full flex-col gap-4">
            <p
              role="status"
              className="m-0 rounded-tile bg-env-green p-3 text-sm text-env-green-ink"
            >
              {done}
            </p>
            <Button variant="ghost" onClick={() => switchTo('signin')}>
              Volver a entrar
            </Button>
          </div>
        ) : (
          <>
            {mode !== 'reset' && (
              <>
                <Button block disabled={google.isPending} onClick={() => google.mutate(redirect)}>
                  <span className="flex size-6 items-center justify-center rounded-full bg-surface">
                    <GoogleLogo />
                  </span>
                  {google.isPending ? 'Abriendo Google…' : 'Continuar con Google'}
                </Button>
                <div className="flex w-full items-center gap-3 text-xs font-bold text-muted">
                  <span className="h-px flex-1 bg-line" />o con tu correo
                  <span className="h-px flex-1 bg-line" />
                </div>
              </>
            )}

            {mode === 'signin' && (
              <SignInForm redirect={redirect} onForgot={() => switchTo('reset')} />
            )}
            {mode === 'signup' && (
              <SignUpForm
                onDone={() =>
                  setDone(
                    'Te enviamos un correo para confirmar tu cuenta. Ábrelo desde este equipo.',
                  )
                }
              />
            )}
            {mode === 'reset' && (
              <ResetForm
                onDone={() =>
                  setDone(
                    'Si el correo tiene una cuenta, te llegará un enlace para elegir una clave nueva.',
                  )
                }
              />
            )}

            <p className="m-0 text-sm text-muted">
              {mode === 'signin' ? (
                <>
                  ¿No tienes cuenta?{' '}
                  <LinkButton onClick={() => switchTo('signup')}>Crear una cuenta</LinkButton>
                </>
              ) : (
                <>
                  ¿Ya tienes cuenta?{' '}
                  <LinkButton onClick={() => switchTo('signin')}>Entrar</LinkButton>
                </>
              )}
            </p>
          </>
        )}
      </Card>
    </main>
  )
}

function SignInForm({ redirect, onForgot }: { redirect?: string; onForgot: () => void }) {
  const signIn = useSignInWithPassword()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({})

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const next = {
      email: EMAIL.test(email.trim()) ? undefined : 'Escribe un correo válido.',
      password: password ? undefined : 'Escribe tu clave.',
    }
    setErrors(next)
    if (next.email || next.password) return
    // La guarda de rutas retoma el destino guardado (`redirect`).
    signIn.mutate(
      { email: email.trim(), password, redirect },
      { onSuccess: () => void navigate({ to: '/' }) },
    )
  }

  return (
    <form noValidate onSubmit={submit} className="flex w-full flex-col gap-3">
      <TextField
        label="Correo"
        type="email"
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        error={errors.email}
      />
      <TextField
        label="Clave"
        type="password"
        autoComplete="current-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        error={errors.password}
      />
      {signIn.isError && <FormAlert>{errorMessage(signIn.error)}</FormAlert>}
      <Button type="submit" variant="secondary" block disabled={signIn.isPending}>
        {signIn.isPending ? 'Entrando…' : 'Entrar'}
      </Button>
      <LinkButton onClick={onForgot}>¿Olvidaste tu clave?</LinkButton>
    </form>
  )
}

function SignUpForm({ onDone }: { onDone: () => void }) {
  const signUp = useSignUp()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<{ name?: string; email?: string; password?: string }>({})

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const next = {
      name: name.trim() ? undefined : 'Escribe tu nombre.',
      email: EMAIL.test(email.trim()) ? undefined : 'Escribe un correo válido.',
      password: passwordProblem(password) ?? undefined,
    }
    setErrors(next)
    if (next.name || next.email || next.password) return
    signUp.mutate({ name: name.trim(), email: email.trim(), password }, { onSuccess: onDone })
  }

  return (
    <form noValidate onSubmit={submit} className="flex w-full flex-col gap-3">
      <TextField
        label="Nombre"
        autoComplete="name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        error={errors.name}
      />
      <TextField
        label="Correo"
        type="email"
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        error={errors.email}
      />
      <TextField
        label="Clave"
        type="password"
        autoComplete="new-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        error={errors.password ?? undefined}
      />
      <p className="m-0 text-left text-xs text-muted">
        Al menos 8 caracteres, con letras y números.
      </p>
      {signUp.isError && <FormAlert>{errorMessage(signUp.error)}</FormAlert>}
      <Button type="submit" variant="secondary" block disabled={signUp.isPending}>
        {signUp.isPending ? 'Creando…' : 'Crear cuenta'}
      </Button>
    </form>
  )
}

function ResetForm({ onDone }: { onDone: () => void }) {
  const reset = useRequestPasswordReset()
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string>()

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const problem = EMAIL.test(email.trim()) ? undefined : 'Escribe un correo válido.'
    setError(problem)
    if (problem) return
    reset.mutate(email.trim(), { onSuccess: onDone })
  }

  return (
    <form noValidate onSubmit={submit} className="flex w-full flex-col gap-3">
      <p className="m-0 text-sm text-muted">Te enviaremos un enlace para elegir una clave nueva.</p>
      <TextField
        label="Correo"
        type="email"
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        error={error}
      />
      {reset.isError && <FormAlert>{errorMessage(reset.error)}</FormAlert>}
      <Button type="submit" block disabled={reset.isPending}>
        {reset.isPending ? 'Enviando…' : 'Enviar enlace'}
      </Button>
    </form>
  )
}

function FormAlert({ children }: { children: string }) {
  return (
    <p role="alert" className="m-0 rounded-tile bg-warn-soft p-3 text-left text-sm text-warn-ink">
      {children}
    </p>
  )
}

function LinkButton({ onClick, children }: { onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="cursor-pointer border-none bg-transparent p-1 text-sm font-extrabold text-accent hover:underline focus-visible:outline-2 focus-visible:outline-accent"
    >
      {children}
    </button>
  )
}

function GoogleLogo() {
  return (
    <svg width="16" height="16" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#FFC107"
        d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"
      />
      <path
        fill="#FF3D00"
        d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"
      />
    </svg>
  )
}
