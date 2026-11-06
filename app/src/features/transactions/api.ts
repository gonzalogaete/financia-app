import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { spaceQueryKey } from '@/features/space/api'
import { ensureOk, unwrap } from '@/lib/api-error'
import { api } from '@/lib/supabase'

/** opening = saldo inicial de la cuenta; transfer = una de las dos partes de una transferencia. */
export type TransactionKind = 'opening' | 'income' | 'expense' | 'transfer'

export interface Transaction {
  id: string
  date: string
  kind: TransactionKind
  /** CLP con signo: negativo sale de la cuenta, positivo entra. */
  amount: number
  account_id: string
  account_name: string
  envelope_id: string | null
  envelope_name: string | null
  payee_name: string | null
  notes: string | null
  transfer_account_id: string | null
  transfer_account_name: string | null
  created_by: string | null
  created_by_name: string | null
  created_at: string
  /** Compra en cuotas (Finan-038): cuántas; el monto es el total. */
  installments: number | null
  /** Mes en que se factura la primera cuota. */
  installments_from: string | null
}

export interface TransactionFilters {
  month?: string
  accountId?: string
  envelopeId?: string
  uncategorized?: boolean
  limit?: number
}

const KINDS: TransactionKind[] = ['opening', 'income', 'expense', 'transfer']
const toKind = (kind: string): TransactionKind =>
  KINDS.includes(kind as TransactionKind) ? (kind as TransactionKind) : 'expense'

export const transactionsKey = (spaceId: string, filters: TransactionFilters = {}) =>
  spaceQueryKey(spaceId, 'transactions', filters)

/** Movimientos del espacio, los más recientes primero (`api.transactions`). */
export function transactionsQueryOptions(spaceId: string, filters: TransactionFilters = {}) {
  return {
    queryKey: transactionsKey(spaceId, filters),
    queryFn: async (): Promise<Transaction[]> =>
      unwrap(
        await api().rpc('transactions', {
          p_space_id: spaceId,
          p_month: filters.month,
          p_account_id: filters.accountId,
          p_envelope_id: filters.envelopeId,
          p_uncategorized: filters.uncategorized,
          p_limit: filters.limit,
        }),
      ).map((row) => ({ ...row, kind: toKind(row.kind) })),
  }
}

export function useTransactions(spaceId: string, filters: TransactionFilters = {}) {
  return useQuery(transactionsQueryOptions(spaceId, filters))
}

export function usePayees(spaceId: string) {
  return useQuery({
    queryKey: spaceQueryKey(spaceId, 'payees'),
    queryFn: async () => unwrap(await api().rpc('payees', { p_space_id: spaceId })),
  })
}

export interface EnvelopeMonth {
  month: string
  budgeted: number
  spent: number
  available: number
}

/** Histórico de un sobre: los últimos `months` meses hasta `month`. */
export function useEnvelopeHistory(spaceId: string, envelopeId: string, month: string, months = 6) {
  return useQuery({
    queryKey: spaceQueryKey(spaceId, 'envelope-history', envelopeId, month, months),
    queryFn: async (): Promise<EnvelopeMonth[]> =>
      unwrap(
        await api().rpc('envelope_history', {
          p_envelope_id: envelopeId,
          p_month: month,
          p_months: months,
        }),
      ),
  })
}

/** Un movimiento cambia saldos, presupuesto, histórico y Home: se refresca todo el espacio. */
function useRefreshSpace(spaceId: string) {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: spaceQueryKey(spaceId) })
}

export interface MovementInput {
  kind: 'expense' | 'income'
  /** null = dinero sin cuenta del espacio. */
  accountId: string | null
  /** CLP en positivo; el signo lo pone el tipo. */
  amount: number
  date: string
  envelopeId: string | null
  payee: string
  notes: string
  /** Solo un gasto con tarjeta de crédito; null = de una vez. */
  installments?: number | null
  installmentsFrom?: string | null
}

/** Una compra en cuotas vista desde un mes (`api.installments`). */
export interface Installment {
  id: string
  date: string
  account_id: string
  account_name: string
  envelope_id: string | null
  envelope_name: string | null
  payee_name: string | null
  notes: string | null
  /** Deuda total de la compra. */
  total: number
  installments: number
  installments_from: string
  last_month: string
  /** Cuota que se factura en el mes (null si ese mes no tiene). */
  installment_no: number | null
  month_amount: number
  /** Facturado hasta el mes, incluido. */
  billed: number
  /** Lo que falta facturar después del mes. */
  remaining: number
  next_amount: number
}

/** Compras en cuotas vigentes en `month`: ya compradas y con alguna cuota ese mes o después. */
export function installmentsQueryOptions(spaceId: string, month: string) {
  return {
    queryKey: spaceQueryKey(spaceId, 'installments', month),
    queryFn: async (): Promise<Installment[]> =>
      unwrap(await api().rpc('installments', { p_space_id: spaceId, p_month: month })),
  }
}

export function useInstallments(spaceId: string, month: string) {
  return useQuery(installmentsQueryOptions(spaceId, month))
}

export function useCreateTransaction(spaceId: string) {
  const refresh = useRefreshSpace(spaceId)
  return useMutation({
    mutationFn: async (input: MovementInput) =>
      unwrap(
        await api().rpc('create_transaction', {
          p_account_id: input.accountId ?? undefined,
          p_space_id: spaceId,
          p_kind: input.kind,
          p_amount: input.amount,
          p_date: input.date,
          p_envelope_id: input.envelopeId ?? undefined,
          p_payee: input.payee || undefined,
          p_notes: input.notes || undefined,
          p_installments: input.installments ?? undefined,
          p_installments_from: input.installmentsFrom ?? undefined,
        }),
      ),
    onSuccess: refresh,
  })
}

export function useUpdateTransaction(spaceId: string) {
  const refresh = useRefreshSpace(spaceId)
  return useMutation({
    mutationFn: async ({ id, ...input }: MovementInput & { id: string }) =>
      ensureOk(
        await api().rpc('update_transaction', {
          p_id: id,
          p_account_id: input.accountId ?? undefined,
          p_amount: input.amount,
          p_date: input.date,
          p_envelope_id: input.envelopeId ?? undefined,
          p_payee: input.payee || undefined,
          p_notes: input.notes || undefined,
          p_installments: input.installments ?? undefined,
          p_installments_from: input.installmentsFrom ?? undefined,
        }),
      ),
    onSuccess: refresh,
  })
}

export interface TransferInput {
  /** null = dinero sin cuenta del espacio. */
  fromAccountId: string | null
  toAccountId: string | null
  amount: number
  date: string
  notes: string
}

export function useCreateTransfer(spaceId: string) {
  const refresh = useRefreshSpace(spaceId)
  return useMutation({
    mutationFn: async (input: TransferInput) =>
      unwrap(
        await api().rpc('create_transfer', {
          p_from_account_id: input.fromAccountId ?? undefined,
          p_to_account_id: input.toAccountId ?? undefined,
          p_space_id: spaceId,
          p_amount: input.amount,
          p_date: input.date,
          p_notes: input.notes || undefined,
        }),
      ),
    onSuccess: refresh,
  })
}

export function useDeleteTransaction(spaceId: string) {
  const refresh = useRefreshSpace(spaceId)
  return useMutation({
    mutationFn: async (id: string) => ensureOk(await api().rpc('delete_transaction', { p_id: id })),
    onSuccess: refresh,
  })
}

/** Clasificar un gasto en un sobre. */
export function useSetTransactionEnvelope(spaceId: string) {
  const refresh = useRefreshSpace(spaceId)
  return useMutation({
    mutationFn: async ({ id, envelopeId }: { id: string; envelopeId: string }) =>
      ensureOk(
        await api().rpc('set_transaction_envelope', { p_id: id, p_envelope_id: envelopeId }),
      ),
    onSuccess: refresh,
  })
}
