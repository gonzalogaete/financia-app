import type { AccountType } from './api'

export const ACCOUNT_TYPE_LABEL: Record<AccountType, string> = {
  debit: 'Débito',
  credit: 'Crédito',
  tracking: 'Solo seguimiento',
}

export const ACCOUNT_TYPE_OPTIONS: { value: AccountType; label: string }[] = [
  { value: 'debit', label: 'Débito' },
  { value: 'credit', label: 'Crédito' },
  { value: 'tracking', label: 'Seguimiento' },
]

export const INSTITUTION_KIND_LABEL: Record<string, string> = {
  bank: 'Bancos',
  cooperative: 'Cooperativas',
  prepaid: 'Prepago y billeteras',
}
