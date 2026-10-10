import { z } from 'zod'
import { cn } from '@/lib/cn'
import type { PayRuleInput } from './api'

/** Clases de los campos de texto de los formularios del presupuesto. */
export const inputClass = (invalid: boolean) =>
  cn(
    'min-h-11 rounded-tile border bg-surface px-3 text-base text-ink',
    'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent',
    invalid ? 'border-over' : 'border-line',
  )

const wholeIn = (value: string, min: number, max: number) =>
  /^\d{1,2}$/.test(value.trim()) && Number(value) >= min && Number(value) <= max

const label = z
  .string()
  .trim()
  .min(1, 'Escribe una etiqueta.')
  .max(60, 'La etiqueta puede tener hasta 60 caracteres.')

/** Monto de `MoneyInput` (entero en pesos o `null` si está vacío) que no puede quedar vacío. */
const requiredAmount = z
  .number()
  .int()
  .nullable()
  .refine((value) => value !== null, 'Escribe un monto.')

/** Ingreso esperado del período (`upsert_income`). */
export const incomeSchema = z.object({
  userId: z.string(),
  label,
  expectedAmount: requiredAmount.refine((value) => value === null || value >= 0, {
    message: 'El monto no puede ser negativo.',
  }),
})

/** Confirmar llegada (`confirm_income`): monto > 0 y fecha. */
export const confirmIncomeSchema = z.object({
  amount: requiredAmount.refine((value) => value === null || value > 0, {
    message: 'El monto debe ser mayor que 0.',
  }),
  on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Elige la fecha en que llegó.'),
  move: z.boolean(),
})

/**
 * Regla de pago (misma validación que `member_pay_rules`): día 1–31 obligatorio en "Día fijo",
 * opcional en "Variable" (día aproximado) y sin día en "Último día hábil"; etiqueta de 1–60.
 */
export const payRuleSchema = z
  .object({
    rule: z.enum(['fixed_day', 'last_business_day', 'variable']),
    day: z.string(),
    label,
    expectedAmount: z.number().int().nullable(),
  })
  .superRefine((values, ctx) => {
    if (values.rule === 'last_business_day') return
    if (values.rule === 'variable' && values.day.trim() === '') return
    if (!wholeIn(values.day, 1, 31)) {
      ctx.addIssue({ code: 'custom', path: ['day'], message: 'Usa un día entre 1 y 31.' })
    }
  })

export type PayRuleValues = z.input<typeof payRuleSchema>

/** Valores validados → `set_pay_rule`: el día solo con "Día fijo" o "Variable" (si se escribió). */
export function toPayRuleInput(values: PayRuleValues): PayRuleInput {
  const day =
    values.rule === 'last_business_day' || values.day.trim() === '' ? null : Number(values.day)
  return {
    rule: values.rule,
    day,
    label: values.label.trim(),
    expectedAmount: values.expectedAmount ?? 0,
  }
}

/** Ciclo del espacio (`update_cycle`): inicio 1–28 y anticipación 0–15. */
export const cycleSchema = z.object({
  startDay: z.string().refine((value) => wholeIn(value, 1, 28), 'Usa un día entre 1 y 28.'),
  lookahead: z.string().refine((value) => wholeIn(value, 0, 15), 'Usa entre 0 y 15 días.'),
})
