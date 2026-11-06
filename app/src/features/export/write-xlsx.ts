import type { Cell as XlsxCell, CellObject, Sheet } from 'write-excel-file/browser'
import type { Cell, CellFormat, Row, SheetSpec, Tone } from './month-workbook'

const FORMATS: Record<CellFormat, string> = {
  money: '"$"#,##0;-"$"#,##0',
  percent: '0.0%',
  date: 'dd-mm-yyyy',
}

// Colores de la app (styles.css), en claro: el Excel no tiene modo oscuro.
const COLOR = {
  accent: '#5B3FD9',
  accentSoft: '#F1EDFF',
  ink: '#1B1530',
  muted: '#5E5873',
  line: '#D9D4E6',
  zebra: '#F8F7FC',
  white: '#FFFFFF',
}
const TONE: Record<Tone, string> = { good: '#17603C', bad: '#9A2A1C' }

/** Estilo de cada tipo de fila; las tablas (header, body, total) llevan bordes en todo su ancho. */
const ROLE: Record<Row['role'], CellObject> = {
  title: { fontSize: 16, fontWeight: 'bold', textColor: COLOR.accent, height: 26 },
  subtitle: { textColor: COLOR.muted },
  section: { fontSize: 12, fontWeight: 'bold', textColor: COLOR.ink, height: 20 },
  header: {
    fontWeight: 'bold',
    textColor: COLOR.white,
    backgroundColor: COLOR.accent,
    borderColor: COLOR.accent,
    borderStyle: 'thin',
    alignVertical: 'center',
    height: 22,
  },
  body: { textColor: COLOR.ink, borderColor: COLOR.line, borderStyle: 'thin' },
  total: {
    fontWeight: 'bold',
    textColor: COLOR.ink,
    backgroundColor: COLOR.accentSoft,
    borderColor: COLOR.line,
    borderStyle: 'thin',
    topBorderColor: COLOR.accent,
    topBorderStyle: 'medium',
  },
  note: { fontStyle: 'italic', textColor: COLOR.muted },
}

const TABLE_ROLES = new Set<Row['role']>(['header', 'body', 'total'])

/** 'AAAA-MM-DD' → fecha UTC (la librería escribe la fecha sin correrla por zona horaria). */
function toDate(text: string) {
  const [year = 1970, month = 1, day = 1] = text.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day))
}

function toCell(cell: Cell, style: CellObject, alignRight: boolean): XlsxCell {
  if (cell == null || cell === '') return { ...style }
  if (typeof cell === 'string') return { ...style, value: cell, type: String }
  if (typeof cell === 'number') return { ...style, value: cell, type: Number }
  const tone = cell.tone ? { textColor: TONE[cell.tone] } : {}
  if (cell.format === 'date') {
    return {
      ...style,
      align: 'left',
      value: toDate(String(cell.value)),
      type: Date,
      format: FORMATS.date,
    }
  }
  return {
    ...style,
    ...tone,
    ...(alignRight ? { align: 'right' as const } : {}),
    value: Number(cell.value),
    type: Number,
    format: FORMATS[cell.format],
  }
}

/** Las hojas en el formato de write-excel-file, con estilos. Separado para poder probarlo. */
export function toSheets(sheets: SheetSpec[]): Sheet<Blob>[] {
  return sheets.map((sheet) => {
    // Columnas de montos y porcentajes: se alinean a la derecha, también en el encabezado.
    const numeric = sheet.widths.map((_, c) =>
      sheet.rows.some((r) => {
        const cell = r.cells[c]
        return cell != null && typeof cell === 'object' && cell.format !== 'date'
      }),
    )
    let bodyIndex = 0
    // Ancho de la tabla en curso: el de su encabezado (una hoja puede tener dos tablas).
    let tableWidth = sheet.widths.length
    const data = sheet.rows.map((r) => {
      if (r.role !== 'body') bodyIndex = 0
      if (r.role === 'header') tableWidth = r.cells.length
      const zebra = r.role === 'body' && bodyIndex++ % 2 === 1
      const base = { ...ROLE[r.role], ...(zebra ? { backgroundColor: COLOR.zebra } : {}) }
      const width = TABLE_ROLES.has(r.role) ? tableWidth : r.cells.length
      return Array.from({ length: width }, (_, c) => {
        const style =
          r.role === 'header' && numeric[c] ? { ...base, align: 'right' as const } : base
        return toCell(r.cells[c] ?? null, style, numeric[c] ?? false)
      })
    })
    return {
      sheet: sheet.name,
      data,
      columns: sheet.widths.map((width) => ({ width })),
      stickyRowsCount: sheet.sticky,
      showGridLines: false,
    }
  })
}

/** Genera el .xlsx en el dispositivo y lo descarga. La librería se carga solo aquí. */
export async function downloadWorkbook(sheets: SheetSpec[], fileName: string) {
  const { default: writeXlsxFile } = await import('write-excel-file/browser')
  await writeXlsxFile(toSheets(sheets), { fontFamily: 'Calibri', fontSize: 11 }).toFile(fileName)
}
