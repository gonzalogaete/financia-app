/** Modelo del presupuesto del mes (sin dependencias de Supabase ni React, para probarlo directo). */

/** Fila de `api.period_for`. Fechas `YYYY-MM-DD`. */
export interface Period {
  id: string
  space_id: string
  starts_on: string
  ends_on: string
  day_index: number
  days_total: number
  prev_starts_on: string
  next_starts_on: string
}

/** Fila de `api.budget_summary` (montos en CLP). */
export interface BudgetSummary {
  income_expected: number
  income_confirmed: number
  allocated: number
  unassigned: number
}

/** Fila de `api.budget_lines`: un sobre activo con su monto asignado en el período. */
export interface BudgetLine {
  envelope_id: string
  group_kind: string
  name: string
  icon: string
  color: string
  pace_profile: string
  pace_share: number | null
  pace_days: number | null
  sort: number
  allocated: number
}

/** Fila de `api.period_incomes`. */
export interface Income {
  id: string
  user_id: string
  user_name: string | null
  label: string
  expected_amount: number
  expected_on: string | null
  received_amount: number | null
  received_on: string | null
  status: string
}

export type PayRuleKind = 'fixed_day' | 'last_business_day' | 'variable'

/** Fila de `api.pay_rules`. */
export interface PayRule {
  user_id: string
  user_name: string | null
  rule: string
  day: number | null
  label: string
  expected_amount: number
  next_expected_on: string | null
}

export const PAY_RULES: { value: PayRuleKind; label: string }[] = [
  { value: 'fixed_day', label: 'Día fijo' },
  { value: 'last_business_day', label: 'Último día hábil' },
  { value: 'variable', label: 'Variable' },
]

const MONTHS = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
]
const SHORT_MONTHS = MONTHS.map((month) => month.slice(0, 3))

/** `YYYY-MM-DD` → [año, mes 0–11, día], sin pasar por zonas horarias. */
function parts(iso: string): [number, number, number] {
  const [year, month, day] = iso.split('-').map(Number)
  return [year ?? 0, (month ?? 1) - 1, day ?? 1]
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/** "2026-09-30" → "30 sep". */
export function shortDate(iso: string): string {
  const [, month, day] = parts(iso)
  return `${day} ${SHORT_MONTHS[month]}`
}

/**
 * Mes al que corresponde el período: el que tiene más días dentro de él (con ciclo el 25, el
 * período 25 sep – 24 oct es "octubre").
 */
export function periodMonth(period: Pick<Period, 'starts_on' | 'ends_on'>): string {
  const start = Date.UTC(...parts(period.starts_on))
  const end = Date.UTC(...parts(period.ends_on))
  const middle = new Date((start + end) / 2)
  return MONTHS[middle.getUTCMonth()] ?? ''
}

/** "Octubre · 1 – 31 oct" o "Octubre · 25 sep – 24 oct". */
export function periodTitle(period: Pick<Period, 'starts_on' | 'ends_on'>): string {
  const [, startMonth, startDay] = parts(period.starts_on)
  const [, endMonth] = parts(period.ends_on)
  const from = startMonth === endMonth ? String(startDay) : shortDate(period.starts_on)
  return `${capitalize(periodMonth(period))} · ${from} – ${shortDate(period.ends_on)}`
}

const iso = (time: number) => new Date(time).toISOString().slice(0, 10)

/**
 * Período que financia un pago en la fecha `date`, con la misma regla que la API
 * (financia-api#15): el que contiene `date + lookahead` días, con períodos que empiezan el día
 * `cycleStart` (1–28) de cada mes. Solo se usa para ofrecer "Mover este ingreso a <mes>".
 */
export function fundedPeriodFor(date: string, cycleStart: number, lookahead: number) {
  const [year, month, day] = parts(date)
  const target = new Date(Date.UTC(year, month, day + lookahead))
  const startMonth =
    target.getUTCDate() >= cycleStart ? target.getUTCMonth() : target.getUTCMonth() - 1
  const start = Date.UTC(target.getUTCFullYear(), startMonth, cycleStart)
  const next = Date.UTC(target.getUTCFullYear(), startMonth + 1, cycleStart)
  return { starts_on: iso(start), ends_on: iso(next - 24 * 60 * 60 * 1000) }
}

/** Nombre del mes anterior al del período ("septiembre"), para la nota de anticipación. */
export function previousMonth(period: Pick<Period, 'starts_on' | 'ends_on'>): string {
  const index = MONTHS.indexOf(periodMonth(period))
  return MONTHS[(index + 11) % 12] ?? ''
}

export function ruleLabel(rule: string): string {
  return PAY_RULES.find((item) => item.value === rule)?.label ?? 'Variable'
}

export const isConfirmed = (income: Income) => income.status === 'confirmed'

/** Fecha que cuenta para el ingreso: la de llegada si se confirmó; si no, la esperada. */
export const incomeDate = (income: Income) =>
  isConfirmed(income) ? income.received_on : income.expected_on

/**
 * Detalle del ingreso: "Último día hábil · 30 sep" o "llegó el 29 sep". La regla viene de la
 * regla de pago de esa persona, solo si es la de ese ingreso (misma etiqueta).
 */
export function incomeDetail(income: Income, rule?: PayRule): string {
  const date = incomeDate(income)
  const ruleText =
    rule && rule.user_id === income.user_id && rule.label === income.label
      ? ruleLabel(rule.rule)
      : undefined
  const when = date
    ? isConfirmed(income)
      ? `llegó el ${shortDate(date)}`
      : `esperado el ${shortDate(date)}`
    : 'sin fecha'
  return ruleText ? `${ruleText} · ${when}` : capitalize(when)
}

/** Cuántos ingresos llegaron (o llegan) antes de que empiece el período que financian. */
export function fundedEarlyCount(incomes: Income[], period: Pick<Period, 'starts_on'>): number {
  return incomes.filter((income) => {
    const date = incomeDate(income)
    return date !== null && date < period.starts_on
  }).length
}

export type UnassignedTone = 'ok' | 'left' | 'over'

/** 0 = todo asignado (verde); > 0 sobra (ámbar); < 0 se asignó de más (rojo). */
export function unassignedTone(unassigned: number): UnassignedTone {
  if (unassigned === 0) return 'ok'
  return unassigned > 0 ? 'left' : 'over'
}

/** Monto que se muestra: el recibido si se confirmó; si no, el esperado. */
export const incomeAmount = (income: Income) =>
  isConfirmed(income) ? (income.received_amount ?? 0) : income.expected_amount
