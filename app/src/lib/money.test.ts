import { formatMoney } from './money'

describe('formatMoney', () => {
  it.each([
    [1234567, 'CLP', '$1.234.567'],
    [1234, 'CLP', '$1.234'],
    [0, 'CLP', '$0'],
    [-3990, 'CLP', '-$3.990'],
    [123456, 'USD', 'US$1.234,56'],
    [5, 'USD', 'US$0,05'],
    [4499600, 'CLF', '449,96 UF'],
    [12000000, 'CLF', '1.200,00 UF'],
  ] as const)('formatMoney(%i, %s) → %s', (amount, currency, expected) => {
    expect(formatMoney(amount, currency)).toBe(expected)
  })

  it('permite más decimales para la UF', () => {
    expect(formatMoney(4499612, 'CLF', { decimals: 4 })).toBe('449,9612 UF')
  })

  it('rechaza montos que no son enteros', () => {
    expect(() => formatMoney(10.5, 'CLP')).toThrow(RangeError)
  })
})
