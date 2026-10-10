import { balanceTotals, type Account } from '@/features/accounts/model'
import { account, income } from '@/test/fake-supabase'
import {
  fundedEarlyCount,
  fundedPeriodFor,
  incomeDetail,
  periodTitle,
  shortDate,
  unassignedTone,
  type PayRule,
} from './model'
import { cycleSchema, payRuleSchema, toPayRuleInput, type PayRuleValues } from './schema'

// fake-supabase solo aporta las fábricas de filas; no se usa el cliente.

describe('fechas del período', () => {
  it('formatea sin correrse por la zona horaria', () => {
    expect(shortDate('2026-10-01')).toBe('1 oct')
    expect(shortDate('2026-12-31')).toBe('31 dic')
  })

  it('nombra el período por el mes con más días, aunque el ciclo no empiece el 1', () => {
    expect(periodTitle({ starts_on: '2026-10-01', ends_on: '2026-10-31' })).toBe(
      'Octubre · 1 – 31 oct',
    )
    expect(periodTitle({ starts_on: '2026-09-25', ends_on: '2026-10-24' })).toBe(
      'Octubre · 25 sep – 24 oct',
    )
    expect(periodTitle({ starts_on: '2027-01-28', ends_on: '2027-02-27' })).toBe(
      'Febrero · 28 ene – 27 feb',
    )
  })
})

describe('ingresos', () => {
  const rule: PayRule = {
    user_id: 'u1',
    user_name: 'Gonzalo Gaete',
    rule: 'last_business_day',
    day: null,
    label: 'Sueldo',
    expected_amount: 0,
    next_expected_on: null,
  }

  it('muestra la regla solo si el ingreso es el de esa regla', () => {
    expect(incomeDetail(income({ expected_on: '2026-09-30' }), rule)).toBe(
      'Último día hábil · esperado el 30 sep',
    )
    expect(incomeDetail(income({ label: 'Bono', expected_on: '2026-10-15' }), rule)).toBe(
      'Esperado el 15 oct',
    )
    expect(
      incomeDetail(income({ status: 'confirmed', received_on: '2026-09-29' }), {
        ...rule,
        user_id: 'u2',
      }),
    ).toBe('Llegó el 29 sep')
    expect(incomeDetail(income({ expected_on: null }))).toBe('Sin fecha')
  })

  it('cuenta como anticipado lo que llega antes del inicio, con la fecha real si se confirmó', () => {
    const period = { starts_on: '2026-10-01' }
    expect(fundedEarlyCount([income({ expected_on: '2026-10-01' })], period)).toBe(0)
    expect(fundedEarlyCount([income({ expected_on: '2026-09-30' })], period)).toBe(1)
    // Se esperaba dentro del período, pero llegó antes.
    expect(
      fundedEarlyCount(
        [
          income({
            expected_on: '2026-10-02',
            status: 'confirmed',
            received_on: '2026-09-29',
            received_amount: 1,
          }),
        ],
        period,
      ),
    ).toBe(1)
  })
})

it('el período que financia un pago considera la anticipación, el ciclo y el cambio de año', () => {
  expect(fundedPeriodFor('2026-09-30', 1, 5)).toEqual({
    starts_on: '2026-10-01',
    ends_on: '2026-10-31',
  })
  expect(fundedPeriodFor('2026-09-20', 1, 5).starts_on).toBe('2026-09-01')
  expect(fundedPeriodFor('2026-10-22', 25, 5)).toEqual({
    starts_on: '2026-10-25',
    ends_on: '2026-11-24',
  })
  expect(fundedPeriodFor('2026-12-28', 1, 5).starts_on).toBe('2027-01-01')
  expect(fundedPeriodFor('2027-02-27', 28, 0)).toEqual({
    starts_on: '2027-01-28',
    ends_on: '2027-02-27',
  })
})

it('"Por asignar": 0 es verde, lo que sobra ámbar y lo asignado de más rojo', () => {
  expect(unassignedTone(0)).toBe('ok')
  expect(unassignedTone(1)).toBe('left')
  expect(unassignedTone(-1)).toBe('over')
})

describe('regla de pago y ciclo', () => {
  const values: PayRuleValues = {
    rule: 'fixed_day',
    day: '',
    label: 'Sueldo',
    expectedAmount: null,
  }
  const dayError = (input: typeof values) =>
    payRuleSchema.safeParse(input).error?.issues.map((issue) => issue.path[0])

  it('el día es obligatorio en día fijo, opcional en variable y no se envía en último día hábil', () => {
    expect(dayError(values)).toEqual(['day'])
    expect(dayError({ ...values, day: '32' })).toEqual(['day'])
    expect(dayError({ ...values, rule: 'variable' })).toBeUndefined()
    expect(toPayRuleInput({ ...values, rule: 'variable' })).toMatchObject({ day: null })
    expect(toPayRuleInput({ ...values, rule: 'last_business_day', day: '15' })).toEqual({
      rule: 'last_business_day',
      day: null,
      label: 'Sueldo',
      expectedAmount: 0,
    })
  })

  it('limita el inicio del ciclo a 1–28 y la anticipación a 0–15', () => {
    const ok = (startDay: string, lookahead: string) =>
      cycleSchema.safeParse({ startDay, lookahead }).success
    expect(ok('1', '0')).toBe(true)
    expect(ok('28', '15')).toBe(true)
    expect(ok('0', '5')).toBe(false)
    expect(ok('29', '5')).toBe(false)
    expect(ok('1', '16')).toBe(false)
    expect(ok('1,5', '5')).toBe(false)
  })
})

it('totales de Cuentas: CLP y USD por separado; sin cuentas en USD no hay total en dólares', () => {
  const rows = [account({ balance: 100_000 }), account({ id: 'a2', balance: -30_000 })] as Account[]
  expect(balanceTotals(rows)).toEqual({ CLP: 70_000, USD: null })
  const usd = account({ id: 'a3', currency: 'USD', balance: 123_456 }) as Account
  expect(balanceTotals([...rows, usd])).toEqual({ CLP: 70_000, USD: 123_456 })
})
