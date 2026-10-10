import { firstName } from '@/features/household/labels'

/** Modelo de Cuentas (sin dependencias de Supabase ni React, para probarlo directo). */

export type AccountType = 'debit' | 'credit' | 'cash' | 'savings'
export type AccountCurrency = 'CLP' | 'USD'
export type InstitutionKind = 'bank' | 'cooperative' | 'prepaid' | 'other'

export interface Institution {
  id: string
  name: string
  kind: InstitutionKind
}

/** Fila de `api.accounts` (montos en unidad mínima). */
export interface Account {
  id: string
  space_id: string
  institution_id: string | null
  institution_name: string
  type: AccountType
  name: string
  currency: AccountCurrency
  owner_id: string | null
  owner_name: string | null
  initial_balance: number
  /** Saldo actual (issue #14): saldo inicial ± movimientos confirmados y no borrados. */
  balance: number
  credit_limit: number | null
  statement_day: number | null
  due_day: number | null
  archived_at: string | null
  sort: number
}

/** Campos editables que reciben `api.create_account` y `api.update_account`. */
export type AccountFields = {
  p_type: AccountType
  p_name: string
  p_institution_id?: string
  p_institution_name?: string
  p_currency?: AccountCurrency
  p_owner_id?: string
  p_initial_balance?: number
  p_credit_limit?: number
  p_statement_day?: number
  p_due_day?: number
}

export const ACCOUNT_TYPES: { value: AccountType; label: string }[] = [
  { value: 'debit', label: 'Débito' },
  { value: 'credit', label: 'Crédito' },
  { value: 'cash', label: 'Efectivo' },
  { value: 'savings', label: 'Ahorro' },
]

export const CURRENCIES: { value: AccountCurrency; label: string }[] = [
  { value: 'CLP', label: 'CLP' },
  { value: 'USD', label: 'USD' },
]

/** Suma de saldos por moneda (CLP y USD no se mezclan); `USD` es `null` si no hay cuentas en USD. */
export function balanceTotals(accounts: Account[]): { CLP: number; USD: number | null } {
  let clp = 0
  let usd: number | null = null
  for (const account of accounts) {
    if (account.currency === 'USD') usd = (usd ?? 0) + account.balance
    else clp += account.balance
  }
  return { CLP: clp, USD: usd }
}

export function accountTypeLabel(type: string): string {
  return ACCOUNT_TYPES.find((option) => option.value === type)?.label ?? type
}

export const INSTITUTION_GROUPS: { kind: InstitutionKind; label: string }[] = [
  { kind: 'bank', label: 'Bancos' },
  { kind: 'cooperative', label: 'Cooperativas' },
  { kind: 'prepaid', label: 'Prepago y billeteras' },
  { kind: 'other', label: 'Otras instituciones' },
]

/** Normaliza para buscar sin tildes ni mayúsculas: "Itaú" ≈ "itau". */
export function normalizeSearch(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
}

/** Instituciones que calzan con la búsqueda, agrupadas por tipo (solo grupos no vacíos). */
export function groupInstitutions(institutions: Institution[], query: string) {
  const needle = normalizeSearch(query)
  const matches = needle
    ? institutions.filter((institution) => normalizeSearch(institution.name).includes(needle))
    : institutions
  return INSTITUTION_GROUPS.map((group) => ({
    ...group,
    institutions: matches.filter((institution) => institution.kind === group.kind),
  })).filter((group) => group.institutions.length > 0)
}

export interface OwnerGroup {
  key: string
  label: string
  accounts: Account[]
}

export const JOINT_LABEL = 'Conjunta'

/** Cuentas del Hogar agrupadas por titular: primero tú, luego los demás y al final "Conjunta". */
export function groupByOwner(accounts: Account[], meId: string | undefined): OwnerGroup[] {
  const groups = new Map<string, OwnerGroup>()
  for (const account of accounts) {
    const key = account.owner_id ?? 'joint'
    const label = account.owner_id ? firstName(account.owner_name, 'Miembro') : JOINT_LABEL
    const group = groups.get(key) ?? { key, label, accounts: [] }
    group.accounts.push(account)
    groups.set(key, group)
  }
  const rank = (group: OwnerGroup) => (group.key === meId ? 0 : group.key === 'joint' ? 2 : 1)
  return [...groups.values()].sort(
    (a, b) => rank(a) - rank(b) || a.label.localeCompare(b.label, 'es'),
  )
}

export interface OwnerOption {
  id: string
  label: string
}

/** Titulares posibles en el Hogar: los miembros del espacio (`api.space_members`). */
export function ownerOptions(
  members: { user_id: string; display_name: string | null }[],
  meId: string | undefined,
): OwnerOption[] {
  return members.map((member) => {
    const name = firstName(member.display_name, 'Miembro')
    return { id: member.user_id, label: member.user_id === meId ? `${name} (tú)` : name }
  })
}
