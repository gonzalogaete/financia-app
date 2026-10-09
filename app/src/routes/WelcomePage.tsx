import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { Logo } from '@/components/layout/Logo'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { useSignOut } from '@/features/auth/api'
import { useCreateHousehold } from '@/features/household/api'
import {
  DEFAULT_HOUSEHOLD_NAME,
  householdFormSchema,
  type HouseholdFormInput,
  type HouseholdFormValues,
} from '@/features/household/schema'
import { errorMessage } from '@/lib/api-error'
import { cn } from '@/lib/cn'

/** `/bienvenida`: el usuario tiene sesión pero aún no pertenece a un hogar. */
export function WelcomePage() {
  const navigate = useNavigate()
  const createHousehold = useCreateHousehold()
  const signOut = useSignOut()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<HouseholdFormInput, unknown, HouseholdFormValues>({
    resolver: zodResolver(householdFormSchema),
    defaultValues: { name: DEFAULT_HOUSEHOLD_NAME },
  })

  const onSubmit = handleSubmit(async ({ name }) => {
    try {
      await createHousehold.mutateAsync(name)
    } catch {
      return // El error se muestra desde el estado de la mutación.
    }
    await navigate({ to: '/' })
  })

  const fieldError = errors.name?.message
  const apiError = createHousehold.isError ? errorMessage(createHousehold.error) : undefined

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-5 py-10">
      <Logo />
      <Card as="section" className="w-full max-w-sm gap-5 p-6">
        <div className="flex flex-col gap-1">
          <h1 className="m-0 font-display text-2xl font-bold tracking-tight">Crea tu hogar</h1>
          <p className="m-0 text-sm text-muted">
            Es el espacio donde llevarán juntos el presupuesto, las cuentas y las metas.
          </p>
        </div>

        <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="household-name" className="text-sm font-bold">
              Nombre del hogar
            </label>
            <input
              id="household-name"
              type="text"
              autoComplete="off"
              aria-invalid={fieldError ? true : undefined}
              aria-describedby={fieldError ? 'household-name-error' : undefined}
              className={cn(
                'min-h-11 rounded-tile border bg-surface px-3 text-base text-ink',
                'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent',
                fieldError ? 'border-over' : 'border-line',
              )}
              {...register('name')}
            />
            {fieldError && (
              <p id="household-name-error" className="m-0 text-sm font-semibold text-over">
                {fieldError}
              </p>
            )}
          </div>

          {apiError && (
            <p role="alert" className="m-0 rounded-tile bg-warn-soft p-3 text-sm text-warn-ink">
              {apiError}
            </p>
          )}

          <Button type="submit" block disabled={createHousehold.isPending}>
            {createHousehold.isPending ? 'Creando…' : 'Crear hogar'}
          </Button>
        </form>
      </Card>

      <Button variant="ghost" disabled={signOut.isPending} onClick={() => signOut.mutate()}>
        Cerrar sesión
      </Button>
    </main>
  )
}
