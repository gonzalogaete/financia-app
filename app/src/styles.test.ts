// @vitest-environment node
import { readFileSync } from 'node:fs'

// Se lee el archivo directamente: con `css: false`, Vitest entrega los .css vacíos.
const css = readFileSync(new URL('./styles.css', import.meta.url), 'utf8')
const parse = (block: string) =>
  Object.fromEntries(
    [...block.matchAll(/--color-([\w-]+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => [m[1], m[2]]),
  )
// Claro: el bloque @theme. Oscuro: lo que redefine el modo oscuro, sobre la base clara.
const light = parse(css.slice(css.indexOf('@theme'), css.indexOf('}', css.indexOf('@theme'))))
const dark = {
  ...light,
  ...parse(css.slice(css.indexOf('/*dark-start*/'), css.indexOf('/*dark-end*/'))),
}

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  const [r, g, b] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}

function contrast(fg: string, bg: string): number {
  const [a, b] = [luminance(fg), luminance(bg)].sort((x, y) => y - x)
  return (a! + 0.05) / (b! + 0.05)
}

function token(name: string, tokens: Record<string, string> = light): string {
  const value = tokens[name]
  if (!value) throw new Error(`Token --color-${name} no existe en styles.css`)
  return value
}

describe('design tokens — contraste AA (≥ 4,5:1 para texto)', () => {
  const textPairs: [string, string][] = [
    ['ink', 'bg'],
    ['ink', 'surface'],
    ['muted', 'bg'],
    ['muted', 'surface'],
    ['surface', 'accent'],
    ['accent', 'surface'],
    ['accent-strong', 'accent-soft'],
    ['warn-ink', 'surface'],
    ['warn-ink', 'warn-soft'],
    ['over', 'surface'],
    ['ok-ink', 'surface'],
    ['ok-ink', 'env-green'],
    ['income-ink', 'income-soft'],
    ['income-ink', 'surface'],
    ['expense-ink', 'expense-soft'],
    ['expense-ink', 'surface'],
    ...[
      'orange',
      'pink',
      'yellow',
      'blue',
      'green',
      'violet',
      'gray',
      'teal',
      'coral',
      'sky',
      'lime',
      'plum',
    ].map((c): [string, string] => [`env-${c}-ink`, `env-${c}`]),
  ]

  it.each(textPairs)('%s sobre %s', (fg, bg) => {
    expect(contrast(token(fg), token(bg))).toBeGreaterThanOrEqual(4.5)
  })

  it.each(textPairs)('modo oscuro: %s sobre %s', (fg, bg) => {
    expect(contrast(token(fg, dark), token(bg, dark))).toBeGreaterThanOrEqual(4.5)
  })
})
