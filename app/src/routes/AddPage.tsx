import { useNavigate, useRouter } from '@tanstack/react-router'
import { Card } from '@/components/ui/Card'
import { useActiveSpace } from '@/features/space/active-space'
import { TransactionForm, type FormKind } from '@/features/transactions/components/TransactionForm'

export interface AddSearch {
  tipo?: FormKind
  monto?: number
  de?: string
  /** Sobre o cuenta desde donde se entró (se preseleccionan). */
  sobre?: string
  cuenta?: string
}

/** Registro rápido ("+"). Desde el aviso del sueldo llega con el ingreso ya rellenado. */
export function AddPage({ search }: { search: AddSearch }) {
  const { space } = useActiveSpace()
  const navigate = useNavigate()
  const router = useRouter()
  const back = () =>
    router.history.length > 1 ? router.history.back() : void navigate({ to: '/movimientos' })

  return (
    <>
      <h1 className="m-0 font-display text-3xl font-bold tracking-tight">
        {search.tipo === 'income' ? 'Registrar ingreso' : 'Registrar movimiento'}
      </h1>
      <Card>
        <TransactionForm
          key={space.id}
          spaceId={space.id}
          defaults={{
            kind: search.tipo,
            amount: search.monto,
            payee: search.de,
            envelopeId: search.sobre,
            accountId: search.cuenta,
          }}
          onDone={back}
          onCancel={back}
        />
      </Card>
    </>
  )
}
