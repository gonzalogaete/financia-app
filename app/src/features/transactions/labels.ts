import type { Transaction } from './api'

/** Título de un movimiento en listas: el comercio, el sobre o la cuenta de la transferencia. */
export function transactionTitle(transaction: Transaction): string {
  switch (transaction.kind) {
    case 'expense':
      return transaction.payee_name ?? transaction.envelope_name ?? 'Gasto'
    case 'income':
      return transaction.payee_name ?? 'Ingreso'
    case 'transfer':
      return transaction.amount < 0
        ? `A ${transaction.transfer_account_name ?? 'otra cuenta'}`
        : `Desde ${transaction.transfer_account_name ?? 'otra cuenta'}`
    case 'opening':
      return 'Saldo inicial'
  }
}
