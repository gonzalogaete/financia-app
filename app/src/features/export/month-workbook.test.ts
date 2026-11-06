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
import { toWorkbook } from './write-xlsx'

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
    const rows = sheet(sheets, 'Por sobre').rows
    expect(rows.find((r) => r[1] === 'Sin sobre')?.[3]).toEqual({ value: 15000, format: 'money' })
    expect(rows.at(-1)?.[3]).toEqual({ value: 35000, format: 'money' })
    const salio = sheet(sheets, 'Resumen').rows.find((r) => r[0] === 'Salió')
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
    const rows = sheet(sheets, 'Movimientos').rows
    expect(rows[0]).not.toContain('Registró')
    expect(rows[1]?.slice(1, 4)).toEqual(['Transferencia', 'A Visa', ''])
    expect(rows[2]?.[2]).toBe('Lider')
  })

  it('en un espacio compartido agrega quién registró cada movimiento', () => {
    const sheets = buildMonthWorkbook(
      input({ shared: true, current: { ...empty, transactions: [tx({})] } }),
    )
    const rows = sheet(sheets, 'Movimientos').rows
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

  it('las fechas y montos quedan como números con formato de Excel', async () => {
    const { book } = await toWorkbook([
      {
        name: 'Hoja',
        widths: [12, 12],
        rows: [
          [
            { value: '2026-10-01', format: 'date' },
            { value: -4990, format: 'money' },
          ],
        ],
      },
    ])
    const ws = book.Sheets.Hoja!
    expect(ws.A1).toMatchObject({ t: 'n', v: 46296, z: 'dd-mm-yyyy' })
    expect(ws.B1).toMatchObject({ t: 'n', v: -4990 })
    expect(ws['!ref']).toBe('A1:B1')
  })
})
