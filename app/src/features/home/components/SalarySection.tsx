import { useState } from 'react'
import { PageError, PageLoading } from '@/components/layout/PageStatus'
import { Amount } from '@/components/ui/Amount'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Dialog } from '@/components/ui/Dialog'
import { errorMessage } from '@/lib/api-error'
import { useMySalary } from '../api'
import { SalaryForm } from './SalaryForm'

/** Ajustes → Sueldo: privado, nadie del Hogar lo ve. Un cambio rige desde este mes. */
export function SalarySection() {
  const salary = useMySalary()
  const [editing, setEditing] = useState(false)

  return (
    <Card as="section" aria-labelledby="salary-title">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col">
          <h2 id="salary-title" className="m-0 text-base font-extrabold">
            Sueldo
          </h2>
          <span className="text-sm text-muted">Solo tú lo ves</span>
        </div>
        {salary.isSuccess && (
          <Button variant="ghost" onClick={() => setEditing(true)}>
            {salary.data ? 'Cambiar' : 'Agregar'}
          </Button>
        )}
      </div>
      {salary.isPending && <PageLoading />}
      {salary.isError && (
        <PageError message={errorMessage(salary.error)} onRetry={() => void salary.refetch()} />
      )}
      {salary.isSuccess &&
        (salary.data ? (
          <p className="m-0">
            <Amount value={salary.data.amount} className="font-extrabold" /> líquido, el día{' '}
            {salary.data.pay_day} de cada mes
          </p>
        ) : (
          <p className="m-0 text-sm text-muted">
            Con tu sueldo y día de pago te avisamos si no llegó.
          </p>
        ))}
      {editing && salary.isSuccess && (
        <Dialog title="Tu sueldo" onClose={() => setEditing(false)}>
          <SalaryForm initial={salary.data} submitLabel="Guardar" onSaved={() => setEditing(false)}>
            <Button variant="ghost" onClick={() => setEditing(false)}>
              Cancelar
            </Button>
          </SalaryForm>
        </Dialog>
      )}
    </Card>
  )
}
