import { consumeRedirect, rememberRedirect, safeRedirect } from './redirect'

describe('safeRedirect', () => {
  it.each(['/', '/movimientos', '/ahorros?x=1#y'])('acepta la ruta interna %s', (path) => {
    expect(safeRedirect(path)).toBe(path)
  })

  it.each([
    'https://evil.example',
    '//evil.example',
    '/\\evil.example',
    'movimientos',
    '/login',
    '/login?redirect=%2F',
    undefined,
    42,
  ])('rechaza %s', (value) => {
    expect(safeRedirect(value)).toBeUndefined()
  })
})

describe('rememberRedirect / consumeRedirect', () => {
  beforeEach(() => sessionStorage.clear())

  it('guarda el destino y lo entrega una sola vez', () => {
    rememberRedirect('/presupuesto')
    expect(consumeRedirect()).toBe('/presupuesto')
    expect(consumeRedirect()).toBeUndefined()
  })

  it('sin destino, borra el anterior', () => {
    rememberRedirect('/ahorros')
    rememberRedirect(undefined)
    expect(consumeRedirect()).toBeUndefined()
  })
})
