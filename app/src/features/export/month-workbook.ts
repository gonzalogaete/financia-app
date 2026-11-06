import type { BudgetLine, EnvelopeGroup } from '@/features/budget/api'
import type { Installment, Transaction } from '@/features/transactions/api'
import { addMonths, fullDateLabel, monthLabel, shortMonthLabel, type Month } from '@/lib/month'

/** Datos de un mes que van al Excel; los del mes anterior son solo para comparar. */
export interface MonthData {
  transactions: Transaction[]
  installments: Installment[]
  budget: BudgetLine[]
}

export interface MonthExportInput {
  spaceName: string
  shared: boolean
  month: Month
  current: MonthData
  previous: MonthData
  groups: EnvelopeGroup[]
  /** 'AAAA-MM-DD' en Chile. */
  today: string
}

export type CellFormat = 'money' | 'percent' | 'date'
/** good = verde (entra, baja el gasto); bad = rojo (sale, se pasa del presupuesto). */
export type Tone = 'good' | 'bad'
/** Celda: texto, número, o número/fecha con formato. Las fechas van como 'AAAA-MM-DD'. */
export type Cell =
  string | number | null | { value: number | string; format: CellFormat; tone?: Tone }

/** Cómo se ve la fila: el estilo lo pone `write-xlsx`. */
export type RowRole = 'title' | 'subtitle' | 'section' | 'header' | 'body' | 'total' | 'note'

export interface Row {
  role: RowRole
  cells: Cell[]
}

export interface SheetSpec {
  name: string
  rows: Row[]
  /** Ancho de cada columna, en caracteres. */
  widths: number[]
  /** Filas fijas arriba al desplazarse (el encabezado de la tabla). */
  sticky?: number
}

const toneOf = (value: number, positiveIsGood = true): Tone | undefined =>
  value === 0 ? undefined : value > 0 === positiveIsGood ? 'good' : 'bad'
const money = (value: number, tone?: Tone): Cell => ({ value, format: 'money', tone })
const date = (value: string): Cell => ({ value, format: 'date' })
const percent = (value: number | null, tone?: Tone): Cell =>
  value == null ? null : { value, format: 'percent', tone }

const row = (role: RowRole, ...cells: Cell[]): Row => ({ role, cells })
/** '2026-11' → 'nov 2026'. */
const shortMonth = (month: string) => `${shortMonthLabel(month)} ${month.slice(0, 4)}`
const blank: Row = { role: 'note', cells: [] }

/** Cuotas que se facturan en el mes. */
const billed = (data: MonthData) => data.installments.filter((item) => item.installment_no != null)

/** Entró y salió como en Movimientos: una compra en cuotas pesa solo con la cuota del mes. */
export function monthTotals(data: MonthData) {
  const income = data.transactions
    .filter((t) => t.kind === 'income')
    .reduce((sum, t) => sum + t.amount, 0)
  const expense =
    data.transactions
      .filter((t) => t.kind === 'expense' && !t.installments)
      .reduce((sum, t) => sum - t.amount, 0) +
    billed(data).reduce((sum, item) => sum + item.month_amount, 0)
  return { income, expense, left: income - expense }
}

/** Gasto sin sobre del mes (incluye cuotas de compras sin sobre). */
function uncategorizedSpent(data: MonthData) {
  return (
    data.transactions
      .filter((t) => t.kind === 'expense' && !t.installments && !t.envelope_id)
      .reduce((sum, t) => sum - t.amount, 0) +
    billed(data)
      .filter((item) => !item.envelope_id)
      .reduce((sum, item) => sum + item.month_amount, 0)
  )
}

/** Cambio relativo; null si el mes anterior fue 0 (no hay con qué comparar). */
const change = (now: number, before: number) => (before === 0 ? null : (now - before) / before)

const KIND_LABEL: Record<Transaction['kind'], string> = {
  expense: 'Gasto',
  income: 'Ingreso',
  transfer: 'Transferencia',
  opening: 'Saldo inicial',
}

function describe(t: Transaction) {
  if (t.kind === 'transfer' && t.transfer_account_name) {
    return t.amount < 0 ? `A ${t.transfer_account_name}` : `Desde ${t.transfer_account_name}`
  }
  return t.payee_name ?? ''
}

/** Las 4 hojas del Excel del mes: Resumen, Por sobre, Movimientos y Cuotas. */
export function buildMonthWorkbook(input: MonthExportInput): SheetSpec[] {
  const { current, previous } = input
  const now = monthTotals(current)
  const before = monthTotals(previous)
  const prevLabel = monthLabel(addMonths(input.month, -1))
  const title = row('title', `Financia · ${input.spaceName}`)

  const groupOrder = new Map(input.groups.map((g) => [g.id, g]))
  const prevSpent = new Map(previous.budget.map((line) => [line.envelope_id, line.spent]))
  const lines = [...current.budget].sort(
    (a, b) =>
      (groupOrder.get(a.group_id)?.sort_order ?? 0) -
        (groupOrder.get(b.group_id)?.sort_order ?? 0) || a.sort_order - b.sort_order,
  )
  const share = (spent: number) => (now.expense > 0 ? spent / now.expense : null)
  const sinSobre = uncategorizedSpent(current)
  const prevSinSobre = uncategorizedSpent(previous)

  const top = [...lines]
    .filter((line) => line.spent > 0)
    .sort((a, b) => b.spent - a.spent)
    .slice(0, 5)

  const incomeChange = change(now.income, before.income)
  const expenseChange = change(now.expense, before.expense)
  const resumen: SheetSpec = {
    name: 'Resumen',
    widths: [30, 18, 18, 12],
    rows: [
      title,
      row('subtitle', `Resumen de ${monthLabel(input.month)}`),
      blank,
      row('header', '', monthLabel(input.month), prevLabel, 'Cambio'),
      row(
        'body',
        'Entró',
        money(now.income, 'good'),
        money(before.income),
        percent(incomeChange, incomeChange == null ? undefined : toneOf(incomeChange)),
      ),
      row(
        'body',
        'Salió',
        money(now.expense, 'bad'),
        money(before.expense),
        percent(expenseChange, expenseChange == null ? undefined : toneOf(expenseChange, false)),
      ),
      row('total', 'Quedó', money(now.left, toneOf(now.left)), money(before.left), null),
      blank,
      row('section', 'Dónde más gastaste'),
      row('header', 'Sobre', 'Gastado', '% del gasto'),
      ...top.map((line) => row('body', line.name, money(line.spent), percent(share(line.spent)))),
      blank,
      row('note', 'Las compras en cuotas cuentan solo con la cuota que se factura en el mes.'),
      row('note', `Generado el ${fullDateLabel(input.today)}.`),
    ],
  }

  const porSobre: SheetSpec = {
    name: 'Por sobre',
    widths: [20, 24, 15, 15, 15, 12, 20],
    sticky: 3,
    rows: [
      title,
      row('subtitle', `Gasto por sobre · ${monthLabel(input.month)}`),
      row(
        'header',
        'Grupo',
        'Sobre',
        'Presupuestado',
        'Gastado',
        'Disponible',
        '% del gasto',
        prevLabel,
      ),
      ...lines.map((line) =>
        row(
          'body',
          groupOrder.get(line.group_id)?.name ?? '',
          line.name,
          money(line.budgeted),
          money(line.spent),
          money(line.available, line.available < 0 ? 'bad' : undefined),
          percent(share(line.spent)),
          money(prevSpent.get(line.envelope_id) ?? 0),
        ),
      ),
      ...(sinSobre > 0 || prevSinSobre > 0
        ? [
            row(
              'body',
              '',
              'Sin sobre',
              null,
              money(sinSobre),
              null,
              percent(share(sinSobre)),
              money(prevSinSobre),
            ),
          ]
        : []),
      row(
        'total',
        'Total',
        '',
        money(lines.reduce((sum, line) => sum + line.budgeted, 0)),
        money(now.expense),
        money(lines.reduce((sum, line) => sum + line.available, 0)),
        null,
        money(before.expense),
      ),
    ],
  }

  const movements = [...current.transactions].sort(
    (a, b) => a.date.localeCompare(b.date) || a.created_at.localeCompare(b.created_at),
  )
  const movimientos: SheetSpec = {
    name: 'Movimientos',
    widths: [12, 14, 28, 22, 20, 14, 20, 30, ...(input.shared ? [18] : [])],
    sticky: 3,
    rows: [
      title,
      row('subtitle', `Movimientos · ${monthLabel(input.month)}`),
      row(
        'header',
        'Fecha',
        'Tipo',
        'Comercio o descripción',
        'Sobre',
        'Cuenta',
        'Monto',
        'Cuotas',
        'Nota',
        ...(input.shared ? ['Registró'] : []),
      ),
      ...movements.map((t) =>
        row(
          'body',
          date(t.date),
          KIND_LABEL[t.kind],
          describe(t),
          t.kind === 'expense' ? (t.envelope_name ?? 'Sin sobre') : (t.envelope_name ?? ''),
          t.account_name,
          money(t.amount, t.kind === 'income' ? 'good' : t.kind === 'expense' ? 'bad' : undefined),
          t.installments
            ? `${t.installments} cuotas desde ${t.installments_from ? shortMonth(t.installments_from) : ''}`
            : '',
          t.notes ?? '',
          ...(input.shared ? [t.created_by_name ?? ''] : []),
        ),
      ),
    ],
  }

  const cuotas: SheetSpec = {
    name: 'Cuotas',
    widths: [12, 26, 22, 20, 14, 9, 14, 14, 16, 12],
    sticky: 3,
    rows: [
      title,
      row('subtitle', `Cuotas que se facturan en ${monthLabel(input.month)}`),
      row(
        'header',
        'Compra',
        'Comercio',
        'Sobre',
        'Tarjeta',
        'Total',
        'Cuota',
        'Este mes',
        'Facturado',
        'Queda por pagar',
        'Última',
      ),
      ...billed(current).map((item) =>
        row(
          'body',
          date(item.date),
          item.payee_name ?? item.notes ?? '',
          item.envelope_name ?? 'Sin sobre',
          item.account_name,
          money(item.total),
          `${item.installment_no}/${item.installments}`,
          money(item.month_amount),
          money(item.billed),
          money(item.remaining),
          shortMonth(item.last_month),
        ),
      ),
    ],
  }

  return [resumen, porSobre, movimientos, cuotas]
}

/** 'Hogar Gaete', '2026-10' → 'Financia_Hogar_Gaete_2026-10.xlsx'. */
export function workbookFileName(spaceName: string, month: Month) {
  const slug = spaceName
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
  return `Financia_${slug || 'espacio'}_${month}.xlsx`
}
