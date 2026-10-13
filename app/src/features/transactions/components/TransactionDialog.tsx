import { Amount } from '@/components/ui/Amount'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { errorMessage } from '@/lib/api-error'
import { dayLabel } from '@/lib/month'
import { useDeleteTransaction, type Transaction } from '../api'
import { TransactionForm } from './TransactionForm'
import { transactionTitle } from '../labels'

/**
 * Abrir un movimiento: gastos e ingresos se editan; una transferencia solo se elimina (con su
 * par); el saldo inicial se cambia desde la cuenta.
 */
export function TransactionDialog({
  spaceId,
  transaction,
  onClose,
}: {
  spaceId: string
  transaction: Transaction
  onClose: () => void
}) {
  const remove = useDeleteTransaction(spaceId)
  const editable = transaction.kind === 'expense' || transaction.kind === 'income'

  return (
    <Dialog
      title={
        editable
          ? transaction.kind === 'income'
            ? 'Editar ingreso'
            : 'Editar gasto'
          : transactionTitle(transaction)
      }
      onClose={onClose}
    >
      {editable ? (
        <TransactionForm
          spaceId={spaceId}
          transaction={transaction}
          onDone={onClose}
          onCancel={onClose}
        />
      ) : (
        <>
          <p className="m-0">
            <Amount value={transaction.amount} className="font-extrabold" /> ·{' '}
            {transaction.account_name} · {dayLabel(transaction.date)}
          </p>
          <p className="m-0 text-sm text-muted">
            {transaction.kind === 'opening'
              ? 'El saldo inicial se cambia desde la cuenta, en Cuentas.'
              : 'Una transferencia no se edita: elimínala y vuelve a registrarla.'}
          </p>
          {remove.error && (
            <p role="alert" className="m-0 text-sm text-over">
              {errorMessage(remove.error)}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {transaction.kind === 'transfer' && (
              <Button
                variant="secondary"
                className="text-over"
                disabled={remove.isPending}
                onClick={() => remove.mutate(transaction.id, { onSuccess: onClose })}
              >
                {remove.isPending ? 'Eliminando…' : 'Eliminar transferencia'}
              </Button>
            )}
            <Button variant="ghost" onClick={onClose}>
              Cerrar
            </Button>
          </div>
        </>
      )}
    </Dialog>
  )
}
