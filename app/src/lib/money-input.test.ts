import { formatMoneyInput, formatMoneyTyping, parseMoneyInput, rescaleMinor } from './money-input'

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

describe('formatMoneyTyping', () => {
  const at = (text: string, currency: 'CLP' | 'USD' | 'CLF' = 'CLP', allowNegative = true) =>
    formatMoneyTyping(text, text.length, currency, allowNegative).text

  it.each([
    ['1500000', '1.500.000'],
    ['1.500.000', '1.500.000'],
    ['15000.00', '1.500.000'],
    ['0001500', '1.500'],
    ['0', '0'],
    ['-35000', '-35.000'],
    ['35-000', '-35.000'],
    ['1,5', '15'],
    ['$ 2.000', '2.000'],
    ['', ''],
    ['-', '-'],
  ])('CLP %s → %s', (raw, expected) => {
    expect(at(raw)).toBe(expected)
  })

  it.each([
    ['1234,56', '1.234,56'],
    ['1234,567', '1.234,56'],
    [',5', '0,5'],
    ['1234,', '1.234,'],
    ['12,3,4', '12,34'],
    ['1.234.5', '12.345'],
  ])('USD %s → %s', (raw, expected) => {
    expect(at(raw, 'USD')).toBe(expected)
  })

  it('sin negativos, ignora el signo menos', () => {
    expect(at('-500', 'CLP', false)).toBe('500')
  })

  it('limita la parte entera a 13 dígitos', () => {
    expect(at('12345678901234567')).toBe('1.234.567.890.123')
  })

  it('mantiene el cursor al escribir en medio', () => {
    // "1.500.000" con el cursor después del "1": se escribe "2".
    expect(formatMoneyTyping('12.500.000', 2, 'CLP')).toEqual({ text: '12.500.000', caret: 2 })
    // Escribir "9" antes del último grupo: "1.500.|000" → "1.500.9|000".
    expect(formatMoneyTyping('1.500.9000', 7, 'CLP')).toEqual({ text: '15.009.000', caret: 6 })
  })

  it('mantiene el cursor al borrar en medio', () => {
    // "1.5|00.000" + Retroceso → "1.|00.000" → "100.000" con el cursor después del "1".
    expect(formatMoneyTyping('1.00.000', 2, 'CLP')).toEqual({ text: '100.000', caret: 1 })
    // "1.500.|000" + Supr → "1.500.00" → "150.0|00": quedan los mismos 4 dígitos antes.
    expect(formatMoneyTyping('1.500.00', 6, 'CLP')).toEqual({ text: '150.000', caret: 5 })
  })

  it('el valor formateado se lee como entero en unidad mínima', () => {
    expect(parseMoneyInput(at('1234,5', 'USD'), 'USD')).toBe(123450)
    expect(parseMoneyInput(at('-1500000'), 'CLP')).toBe(-1500000)
    expect(parseMoneyInput(at('1234,', 'USD'), 'USD')).toBe(123400)
  })

  it('en UF, "1.200" escrito o pegado son mil doscientas UF (bug del QA)', () => {
    expect(parseMoneyInput(at('1200', 'CLF'), 'CLF')).toBe(12_000_000)
    expect(parseMoneyInput('1.200', 'CLF')).toBe(12_000_000)
    expect(parseMoneyInput('1.2', 'CLF')).toBe(12_000)
  })
})

describe('rescaleMinor', () => {
  it('mantiene los dígitos visibles al cambiar de moneda', () => {
    expect(rescaleMinor(1500, 'CLP', 'USD')).toBe(150000)
    expect(rescaleMinor(150099, 'USD', 'CLP')).toBe(1500)
    expect(rescaleMinor(-150099, 'USD', 'CLP')).toBe(-1500)
    expect(rescaleMinor(1500, 'CLP', 'CLP')).toBe(1500)
  })
})
