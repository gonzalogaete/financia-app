import { formatMoneyInput, parseMoneyInput } from './money-input'

describe('parseMoneyInput', () => {
  it.each([
    ['0', 0],
    ['1500', 1500],
    ['1.500', 1500],
    ['1.500.000', 1500000],
    ['$ 250.000', 250000],
    ['-35.000', -35000],
  ])('CLP %s → %d', (text, minor) => {
    expect(parseMoneyInput(text, 'CLP')).toBe(minor)
  })

  it.each([
    ['12', 1200],
    ['12,5', 1250],
    ['1.234,56', 123456],
    ['12.5', 1250],
    ['12.50', 1250],
    ['1.500', 150000],
    ['0,07', 7],
  ])('USD %s → %d centavos', (text, minor) => {
    expect(parseMoneyInput(text, 'USD')).toBe(minor)
  })

  it.each([
    ['', 'CLP'],
    ['abc', 'CLP'],
    ['1,5', 'CLP'],
    ['1.50', 'CLP'],
    ['12,345', 'USD'],
    ['1,2,3', 'USD'],
    ['99999999999999999999', 'CLP'],
  ] as const)('rechaza %s en %s', (text, currency) => {
    expect(parseMoneyInput(text, currency)).toBeNull()
  })
})

describe('formatMoneyInput', () => {
  it('formatea para editar y vuelve al mismo entero', () => {
    expect(formatMoneyInput(1500000, 'CLP')).toBe('1.500.000')
    expect(formatMoneyInput(123456, 'USD')).toBe('1.234,56')
    expect(formatMoneyInput(7, 'USD')).toBe('0,07')
    expect(formatMoneyInput(-35000, 'CLP')).toBe('-35.000')
    for (const [minor, currency] of [
      [1500000, 'CLP'],
      [123456, 'USD'],
      [7, 'USD'],
    ] as const) {
      expect(parseMoneyInput(formatMoneyInput(minor, currency), currency)).toBe(minor)
    }
  })
})
