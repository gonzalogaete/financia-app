import type { Cell, CellFormat, SheetSpec } from './month-workbook'

const FORMATS: Record<CellFormat, string> = {
  money: '"$"#,##0;-"$"#,##0',
  percent: '0.0%',
  date: 'dd-mm-yyyy',
}

/** 'AAAA-MM-DD' → número de serie de Excel (días desde 1899-12-30), sin pasar por la zona horaria. */
function excelDate(text: string) {
  const [year = 1970, month = 1, day = 1] = text.split('-').map(Number)
  return Date.UTC(year, month - 1, day) / 86_400_000 + 25_569
}

/** Arma el libro de SheetJS. La librería se carga solo aquí (pesa ~400 kB). */
export async function toWorkbook(sheets: SheetSpec[]) {
  const XLSX = await import('xlsx')
  const book = XLSX.utils.book_new()
  for (const sheet of sheets) {
    const ws = XLSX.utils.aoa_to_sheet(sheet.rows.map((row) => row.map(plain)))
    sheet.rows.forEach((row, r) =>
      row.forEach((cell, c) => {
        if (cell == null || typeof cell !== 'object') return
        const ref = XLSX.utils.encode_cell({ r, c })
        ws[ref] = {
          t: 'n',
          v: cell.format === 'date' ? excelDate(String(cell.value)) : Number(cell.value),
          z: FORMATS[cell.format],
        }
      }),
    )
    ws['!cols'] = sheet.widths.map((wch) => ({ wch }))
    XLSX.utils.book_append_sheet(book, ws, sheet.name)
  }
  return { XLSX, book }
}

/** Genera el .xlsx en el dispositivo y lo descarga. */
export async function downloadWorkbook(sheets: SheetSpec[], fileName: string) {
  const { XLSX, book } = await toWorkbook(sheets)
  XLSX.writeFile(book, fileName, { compression: true })
}

function plain(cell: Cell) {
  return cell != null && typeof cell === 'object' ? null : cell
}
