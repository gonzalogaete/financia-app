import { describe, expect, it } from 'vitest'
import type { BudgetLine } from '@/features/budget/api'
import type { Installment, Transaction } from '@/features/transactions/api'
import {
  buildMonthWorkbook,
  monthTotals,
  workbookFileName,
  type MonthData,
  type MonthExportInput,
} from './month-workbook'
import { toSheets } from './write-xlsx'

const tx = (over: Partial<Transaction>): Transaction => ({
  id: crypto.randomUUID(),
  date: '2026-10-05',
  kind: 'expense',
  amount: -1000,
  account_id: 'a1',
  account_name: 'Cuenta RUT',
  envelope_id: 'e1',
  envelope_name: 'Supermercado',
  payee_name: 'Jumbo',
  notes: null,
  transfer_account_id: null,
  transfer_account_name: null,
  created_by: 'u1',
  created_by_name: 'Gonzalo',
  created_at: '2026-10-05T12:00:00Z',
  installments: null,
  installments_from: null,
  ...over,
})

const cuota = (over: Partial<Installment>): Installment => ({
  id: 'i1',
  date: '2026-08-20',
  account_id: 'c1',
  account_name: 'Visa',
  envelope_id: null,
  envelope_name: null,
  payee_name: 'Falabella',
  notes: null,
  total: 120000,
  installments: 12,
  installments_from: '2026-09',
  last_month: '2027-08',
  installment_no: 2,
  month_amount: 10000,
  billed: 20000,
  remaining: 100000,
  next_amount: 10000,
  ...over,
})

const line = (over: Partial<BudgetLine>): BudgetLine => ({
  envelope_id: 'e1',
  group_id: 'g1',
  name: 'Supermercado',
  is_mandatory: false,
  sort_order: 0,
  plan_amount: null,
  plan_currency: null,
  plan_from: null,
  planned: null,
  budgeted: 50000,
  is_override: false,
  spent: 0,
  available: 50000,
  pays_once: false,
  last_account_id: null,
  is_contribution: false,
  movement_count: 0,
  ...over,
})

const empty: MonthData = { transactions: [], installments: [], budget: [] }

const input = (over: Partial<MonthExportInput>): MonthExportInput => ({
  spaceName: 'Hogar',
  shared: false,
  month: '2026-10',
  current: empty,
  previous: empty,
  groups: [{ id: 'g1', name: 'Casa', sort_order: 0, envelope_count: 1 }],
  today: '2026-11-06',
  ...over,
})

const sheet = (sheets: ReturnType<typeof buildMonthWorkbook>, name: string) =>
  sheets.find((s) => s.name === name)!
/** Filas de la tabla de una hoja (encabezado y cuerpo), solo las celdas. */
const table = (sheets: ReturnType<typeof buildMonthWorkbook>, name: string) =>
  sheet(sheets, name)
    .rows.filter((r) => r.role === 'header' || r.role === 'body' || r.role === 'total')
    .map((r) => r.cells)

describe('monthTotals', () => {
  it('una compra en cuotas pesa solo con su cuota y las transferencias no son gasto', () => {
    const data: MonthData = {
      transactions: [
        tx({ amount: -30000 }),
        tx({ amount: -120000, installments: 12, installments_from: '2026-11' }),
        tx({ kind: 'transfer', amount: -200000, envelope_id: null }),
        tx({ kind: 'opening', amount: 500000, envelope_id: null }),
        tx({ kind: 'income', amount: 1000000, envelope_id: null }),
      ],
      installments: [cuota({}), cuota({ id: 'i2', installment_no: null, month_amount: 0 })],
      budget: [],
    }
    expect(monthTotals(data)).toEqual({ income: 1000000, expense: 40000, left: 960000 })
  })
})

describe('buildMonthWorkbook', () => {
  it('agrega "Sin sobre" con gastos y cuotas sin sobre, y sin cambio si el mes anterior fue 0', () => {
    const sheets = buildMonthWorkbook(
      input({
        current: {
          transactions: [tx({ amount: -20000 }), tx({ amount: -5000, envelope_id: null })],
          installments: [cuota({})],
          budget: [line({ spent: 20000, available: 30000 })],
        },
      }),
    )
    const rows = table(sheets, 'Por sobre')
    expect(rows.find((r) => r[1] === 'Sin sobre')?.[3]).toMatchObject({ value: 15000 })
    expect(rows.at(-1)?.[3]).toMatchObject({ value: 35000 })
    const salio = table(sheets, 'Resumen').find((r) => r[0] === 'Salió')
    expect(salio?.[1]).toMatchObject({ value: 35000, tone: 'bad' })
    expect(salio?.[3]).toBeNull()
  })

  it('ordena los movimientos por fecha y nombra el otro lado de una transferencia', () => {
    const sheets = buildMonthWorkbook(
      input({
        current: {
          ...empty,
          transactions: [
            tx({ date: '2026-10-20', payee_name: 'Lider' }),
            tx({
              date: '2026-10-02',
              kind: 'transfer',
              amount: -50000,
              envelope_id: null,
              envelope_name: null,
              payee_name: null,
              transfer_account_name: 'Visa',
            }),
          ],
        },
      }),
    )
    const rows = table(sheets, 'Movimientos')
    expect(rows[0]).not.toContain('Registró')
    expect(rows[1]?.slice(1, 4)).toEqual(['Transferencia', 'A Visa', ''])
    expect(rows[2]?.[2]).toBe('Lider')
  })

  it('en un espacio compartido agrega quién registró cada movimiento', () => {
    const sheets = buildMonthWorkbook(
      input({ shared: true, current: { ...empty, transactions: [tx({})] } }),
    )
    const rows = table(sheets, 'Movimientos')
    expect(rows[0]?.at(-1)).toBe('Registró')
    expect(rows[1]?.at(-1)).toBe('Gonzalo')
  })
})

describe('archivo', () => {
  it('el nombre no lleva tildes ni símbolos', () => {
    expect(workbookFileName('Hogar Gaete & Ñuñoa', '2026-10')).toBe(
      'Financia_Hogar_Gaete_Nunoa_2026-10.xlsx',
    )
    expect(workbookFileName('!!!', '2026-10')).toBe('Financia_espacio_2026-10.xlsx')
  })

  it('la tabla lleva bordes en todo su ancho, cebra y montos en color según el tono', () => {
    const [hoja] = toSheets([
      {
        name: 'Hoja',
        widths: [12, 12, 12],
        rows: [
          { role: 'title', cells: ['Financia'] },
          { role: 'header', cells: ['Fecha', 'Monto', 'Nota'] },
          {
            role: 'body',
            cells: [
              { value: '2026-10-01', format: 'date' },
              { value: -4990, format: 'money', tone: 'bad' },
            ],
          },
          { role: 'body', cells: ['', { value: 1000, format: 'money' }] },
        ],
      },
    ])
    const [title, header, first, second] = hoja!.data
    expect(title).toHaveLength(1)
    expect(header).toHaveLength(3)
    expect(header?.[1]).toMatchObject({
      value: 'Monto',
      align: 'right',
      backgroundColor: '#5B3FD9',
    })
    expect(first?.[0]).toMatchObject({ value: new Date(Date.UTC(2026, 9, 1)), type: Date })
    expect(first?.[1]).toMatchObject({ value: -4990, textColor: '#9A2A1C', borderStyle: 'thin' })
    expect(first?.[2]).toMatchObject({ borderStyle: 'thin' })
    expect(first?.[0]).not.toHaveProperty('backgroundColor')
    expect(second?.[0]).toMatchObject({ backgroundColor: '#F8F7FC' })
  })
})
