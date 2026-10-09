import { z } from 'zod'
import type { SpaceKind } from '@/features/space/api'
import { formatMoneyInput, parseMoneyInput } from '@/lib/money-input'
import type { Account, AccountFields } from './model'

/** Valor del selector para "Otra" (institución con nombre libre). */
export const OTHER_INSTITUTION = '__other__'

const day = (value: string) =>
  /^\d{1,2}$/.test(value.trim()) && Number(value) >= 1 && Number(value) <= 31

/**
 * Mismas reglas que la tabla y la API (financia-api#5): institución del catálogo o nombre libre de
 * 1–40 caracteres (si hay ambos gana el catálogo: se envía solo uno; en efectivo, ninguno); nombre de 1–60; CLP o USD;
 * con crédito, días de facturación y de pago obligatorios (1–31) y cupo opcional (≥ 0); con otro
 * tipo, los campos de crédito no se envían.
 */
export const accountFormSchema = z
  .object({
    institutionId: z.string(),
    institutionName: z.string(),
    type: z.enum(['debit', 'credit', 'cash', 'savings']),
    name: z
      .string()
      .trim()
      .min(1, 'Escribe un nombre para la cuenta.')
      .max(60, 'El nombre puede tener hasta 60 caracteres.'),
    currency: z.enum(['CLP', 'USD']),
    ownerId: z.string(),
    initialBalance: z.string(),
    creditLimit: z.string(),
    statementDay: z.string(),
    dueDay: z.string(),
  })
  .superRefine((values, ctx) => {
    if (values.type === 'cash') {
      // Efectivo: sin institución (la API devuelve "Efectivo").
    } else if (!values.institutionId) {
      ctx.addIssue({ code: 'custom', path: ['institutionId'], message: 'Elige una institución.' })
    } else if (values.institutionId === OTHER_INSTITUTION) {
      const length = values.institutionName.trim().length
      if (length < 1 || length > 40) {
        ctx.addIssue({
          code: 'custom',
          path: ['institutionName'],
          message:
            length < 1
              ? 'Escribe el nombre de la institución.'
              : 'El nombre de la institución puede tener hasta 40 caracteres.',
        })
      }
    }

    if (
      values.initialBalance.trim() &&
      parseMoneyInput(values.initialBalance, values.currency) === null
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['initialBalance'],
        message: moneyHint(values.currency),
      })
    }

    if (values.type === 'credit') {
      // Cupo opcional; si se escribe, debe ser un monto válido (≥ 0).
      if (values.creditLimit.trim()) {
        const limit = parseMoneyInput(values.creditLimit, values.currency)
        if (limit === null || limit < 0) {
          ctx.addIssue({
            code: 'custom',
            path: ['creditLimit'],
            message: moneyHint(values.currency),
          })
        }
      }
      if (!day(values.statementDay)) {
        ctx.addIssue({
          code: 'custom',
          path: ['statementDay'],
          message: 'Usa un día entre 1 y 31.',
        })
      }
      if (!day(values.dueDay)) {
        ctx.addIssue({ code: 'custom', path: ['dueDay'], message: 'Usa un día entre 1 y 31.' })
      }
    }
  })

export type AccountFormValues = z.input<typeof accountFormSchema>

function moneyHint(currency: 'CLP' | 'USD') {
  return currency === 'CLP'
    ? 'Escribe un monto en pesos, sin decimales (por ejemplo, 150.000).'
    : 'Escribe un monto en dólares, con hasta 2 decimales (por ejemplo, 1.250,50).'
}

export function emptyAccountForm(defaultOwnerId = ''): AccountFormValues {
  return {
    institutionId: '',
    institutionName: '',
    type: 'debit',
    name: '',
    currency: 'CLP',
    ownerId: defaultOwnerId,
    initialBalance: '',
    creditLimit: '',
    statementDay: '',
    dueDay: '',
  }
}

/** Cuenta existente → valores del formulario de edición. */
export function accountToForm(account: Account): AccountFormValues {
  const money = (minor: number | null) =>
    minor === null ? '' : formatMoneyInput(minor, account.currency)
  return {
    institutionId: account.institution_id ?? OTHER_INSTITUTION,
    institutionName: account.institution_id ? '' : account.institution_name,
    type: account.type,
    name: account.name,
    currency: account.currency,
    ownerId: account.owner_id ?? '',
    initialBalance: account.initial_balance === 0 ? '' : money(account.initial_balance),
    creditLimit: money(account.credit_limit),
    statementDay: account.statement_day?.toString() ?? '',
    dueDay: account.due_day?.toString() ?? '',
  }
}

/**
 * Valores ya validados → argumentos de la API. Los campos que no aplican se omiten (la API los
 * deja en `null`): crédito solo con tipo crédito; titular solo en el Hogar (vacío = conjunta).
 */
export function toAccountFields(values: AccountFormValues, spaceKind: SpaceKind): AccountFields {
  const fields: AccountFields = {
    p_type: values.type,
    p_name: values.name.trim(),
    p_currency: values.currency,
    p_initial_balance: parseMoneyInput(values.initialBalance, values.currency) ?? 0,
  }
  if (values.type === 'cash') {
    // Efectivo: no se envía institución.
  } else if (values.institutionId === OTHER_INSTITUTION) {
    fields.p_institution_name = values.institutionName.trim()
  } else {
    fields.p_institution_id = values.institutionId
  }
  if (spaceKind === 'shared' && values.ownerId) fields.p_owner_id = values.ownerId
  if (values.type === 'credit') {
    const limit = parseMoneyInput(values.creditLimit, values.currency)
    if (limit !== null) fields.p_credit_limit = limit
    fields.p_statement_day = Number(values.statementDay)
    fields.p_due_day = Number(values.dueDay)
  }
  return fields
}
