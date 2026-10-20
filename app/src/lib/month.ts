/** Período = mes calendario 'AAAA-MM' en hora de Chile (D-032), igual que la DB. */
export type Month = string

/** Mes actual en Chile. */
export function currentMonth(now: Date = new Date()): Month {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Santiago',
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(now)
  const year = parts.find((part) => part.type === 'year')?.value
  const month = parts.find((part) => part.type === 'month')?.value
  return `${year}-${month}`
}

/** Hoy en Chile, 'AAAA-MM-DD'. */
export function todayCl(now: Date = new Date()): string {
  return now.toLocaleDateString('en-CA', { timeZone: 'America/Santiago' })
}

/** Suma (o resta) meses: addMonths('2026-12', 1) → '2027-01'. */
export function addMonths(month: Month, delta: number): Month {
  const [year = 0, index = 1] = month.split('-').map(Number)
  const total = year * 12 + (index - 1) + delta
  const nextYear = Math.floor(total / 12)
  const nextMonth = (total % 12) + 1
  return `${nextYear}-${String(nextMonth).padStart(2, '0')}`
}

const MONTH_FORMAT = new Intl.DateTimeFormat('es-CL', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

/** '2026-10' → 'octubre de 2026'. */
export function monthLabel(month: Month): string {
  const [year = 0, index = 1] = month.split('-').map(Number)
  return MONTH_FORMAT.format(new Date(Date.UTC(year, index - 1, 1)))
}

const DAY_FORMAT = new Intl.DateTimeFormat('es-CL', {
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
})

/** '2026-10-25' → '25 de octubre'. */
export function dayLabel(date: string): string {
  const [year = 0, month = 1, day = 1] = date.split('-').map(Number)
  return DAY_FORMAT.format(new Date(Date.UTC(year, month - 1, day)))
}

const FULL_DATE_FORMAT = new Intl.DateTimeFormat('es-CL', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

/** '2027-03-15' → '15 de marzo de 2027'. */
export function fullDateLabel(date: string): string {
  const [year = 0, month = 1, day = 1] = date.split('-').map(Number)
  return FULL_DATE_FORMAT.format(new Date(Date.UTC(year, month - 1, day)))
}

const SHORT_MONTH_FORMAT = new Intl.DateTimeFormat('es-CL', { month: 'short', timeZone: 'UTC' })

/** '2026-10' → 'oct'. */
export function shortMonthLabel(month: Month): string {
  const [year = 0, index = 1] = month.split('-').map(Number)
  return SHORT_MONTH_FORMAT.format(new Date(Date.UTC(year, index - 1, 1))).replace('.', '')
}
