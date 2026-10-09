import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { useCreateHousehold } from '@/features/household/api'
import {
  DEFAULT_HOUSEHOLD_NAME,
  householdFormSchema,
  type HouseholdFormInput,
  type HouseholdFormValues,
} from '@/features/household/schema'
import { useActiveSpace } from '@/features/space/active-space'
import { errorMessage } from '@/lib/api-error'
import { cn } from '@/lib/cn'

/** `/hogar/nuevo` (desde Ajustes): crea el Hogar y cambia a ese espacio. */
export function NewHouseholdPage() {
  const navigate = useNavigate()
  const { setSpace } = useActiveSpace()
  const createHousehold = useCreateHousehold()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<HouseholdFormInput, unknown, HouseholdFormValues>({
    resolver: zodResolver(householdFormSchema),
    defaultValues: { name: DEFAULT_HOUSEHOLD_NAME },
  })

  const onSubmit = handleSubmit(async ({ name }) => {
    let householdId: string
    try {
      householdId = (await createHousehold.mutateAsync(name)).id
    } catch {
      return // El error se muestra desde el estado de la mutación.
    }
    setSpace(householdId)
    await navigate({ to: '/' })
  })

  const fieldError = errors.name?.message
  const apiError = createHousehold.isError ? errorMessage(createHousehold.error) : undefined

  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="m-0 font-display text-3xl font-bold tracking-tight">Crea tu hogar</h1>
        <p className="m-0 text-sm text-muted">
          Es el espacio donde llevarán juntos el presupuesto, las cuentas y las metas del hogar.
        </p>
      </div>

      <Card as="section" aria-label="Nuevo hogar" className="max-w-md gap-5 p-6">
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

          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" disabled={createHousehold.isPending}>
              {createHousehold.isPending ? 'Creando…' : 'Crear hogar'}
            </Button>
            <Link
              to="/ajustes"
              className="inline-flex min-h-11 items-center rounded-2xl px-4 text-sm font-extrabold text-accent no-underline hover:bg-accent-soft focus-visible:outline-2 focus-visible:outline-accent"
            >
              Cancelar
            </Link>
          </div>
        </form>
      </Card>
    </>
  )
}
