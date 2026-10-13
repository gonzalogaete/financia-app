import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { Logo } from '@/components/layout/Logo'
import { PageError, PageLoading } from '@/components/layout/PageStatus'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Icon } from '@/components/ui/Icon'
import { useAccounts } from '@/features/accounts/api'
import { AccountDialog } from '@/features/accounts/components/AccountDialog'
import { AccountList } from '@/features/accounts/components/AccountList'
import { PocketCard } from '@/features/accounts/components/PocketCard'
import { useEnvelopeGroups, useSeedEnvelopes } from '@/features/budget/api'
import { useCompleteOnboarding, useMySalary } from '@/features/home/api'
import { SalaryForm } from '@/features/home/components/SalaryForm'
import { useMe } from '@/features/household/api'
import { firstName } from '@/features/household/labels'
import { errorMessage } from '@/lib/api-error'

type Step = 'salary' | 'accounts' | 'envelopes'

const STEPS: Step[] = ['salary', 'accounts', 'envelopes']

/**
 * Primer ingreso (D-035): sueldo y día de pago (privados), cuentas con su saldo de hoy (queda como
 * saldo inicial) y sobres sugeridos. Todo en el espacio Personal. Al terminar, va al Home.
 */
export function OnboardingPage() {
  const me = useMe()
  const navigate = useNavigate()
  const complete = useCompleteOnboarding()
  const [step, setStep] = useState<Step>('salary')

  if (me.isPending) return <PageLoading />
  if (me.isError || !me.data.personal_space_id) {
    return <PageError message={errorMessage(me.error)} onRetry={() => void me.refetch()} />
  }

  const spaceId = me.data.personal_space_id
  const index = STEPS.indexOf(step)
  const next = () => {
    const following = STEPS[index + 1]
    if (following) {
      setStep(following)
      return
    }
    complete.mutate(undefined, { onSuccess: () => void navigate({ to: '/' }) })
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col gap-5 px-5 py-8">
      <Logo />
      <p className="m-0 text-sm font-bold text-muted">
        Paso {index + 1} de {STEPS.length}
      </p>
      {step === 'salary' && (
        <SalaryStep name={firstName(me.data.display_name, me.data.email)} onNext={next} />
      )}
      {step === 'accounts' && <AccountsStep spaceId={spaceId} onNext={next} />}
      {step === 'envelopes' && (
        <EnvelopesStep spaceId={spaceId} onNext={next} finishing={complete.isPending} />
      )}
      {complete.error && (
        <p role="alert" className="m-0 text-sm text-over">
          {errorMessage(complete.error)}
        </p>
      )}
    </main>
  )
}

function SalaryStep({ name, onNext }: { name: string; onNext: () => void }) {
  const salary = useMySalary()
  return (
    <Card className="gap-4">
      <h1 className="m-0 font-display text-2xl font-bold tracking-tight">Hola, {name}</h1>
      <p className="m-0 text-sm text-muted">
        Cuéntanos cuánto recibes y cuándo. Solo tú lo ves: en el Hogar nadie ve tu sueldo.
      </p>
      {salary.isPending ? (
        <PageLoading />
      ) : (
        <SalaryForm initial={salary.data ?? null} submitLabel="Siguiente" onSaved={onNext}>
          <Button variant="ghost" onClick={onNext}>
            Ahora no
          </Button>
        </SalaryForm>
      )}
    </Card>
  )
}

function AccountsStep({ spaceId, onNext }: { spaceId: string; onNext: () => void }) {
  const accounts = useAccounts(spaceId)
  const [adding, setAdding] = useState(false)
  const real = accounts.data?.filter((account) => !account.is_unassigned) ?? []
  const pocket = accounts.data?.find((account) => account.is_unassigned)

  return (
    <Card className="gap-4">
      <h1 className="m-0 font-display text-2xl font-bold tracking-tight">Tus cuentas</h1>
      <p className="m-0 text-sm text-muted">
        Agrega tus cuentas con lo que tienen hoy (en una tarjeta de crédito, lo que debes) y, si
        tienes dinero fuera de cuentas, anótalo abajo. Desde ahí seguimos tu dinero mes a mes.
      </p>
      {accounts.isPending && <PageLoading />}
      {accounts.isSuccess && real.length > 0 && <AccountList accounts={real} />}
      <Button variant="secondary" onClick={() => setAdding(true)}>
        <Icon name="plus" size={18} />
        Agregar cuenta
      </Button>
      {accounts.isSuccess && <PocketCard spaceId={spaceId} pocket={pocket} />}
      <div className="flex flex-wrap gap-2">
        <Button onClick={onNext}>Siguiente</Button>
      </div>
      {adding && <AccountDialog spaceId={spaceId} onClose={() => setAdding(false)} />}
    </Card>
  )
}

function EnvelopesStep({
  spaceId,
  onNext,
  finishing,
}: {
  spaceId: string
  onNext: () => void
  finishing: boolean
}) {
  const groups = useEnvelopeGroups(spaceId)
  const seed = useSeedEnvelopes(spaceId)
  const hasEnvelopes = (groups.data?.length ?? 0) > 0

  return (
    <Card className="gap-4">
      <h1 className="m-0 font-display text-2xl font-bold tracking-tight">Tus sobres</h1>
      <p className="m-0 text-sm text-muted">
        Un sobre es lo que destinas cada mes a algo: supermercado, transporte, entretención… Así
        controlas tu gasto y ves en el histórico si te pasaste.
      </p>
      {hasEnvelopes ? (
        <p className="m-0 font-bold">Listo: ya tienes sobres. Ponles monto en Presupuesto.</p>
      ) : (
        <Button variant="secondary" disabled={seed.isPending} onClick={() => seed.mutate()}>
          {seed.isPending ? 'Creando…' : 'Usar sobres sugeridos'}
        </Button>
      )}
      {seed.error && (
        <p role="alert" className="m-0 text-sm text-over">
          {errorMessage(seed.error)}
        </p>
      )}
      <Button disabled={finishing} onClick={onNext}>
        {finishing ? 'Terminando…' : 'Ir al inicio'}
      </Button>
    </Card>
  )
}
