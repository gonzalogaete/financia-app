import { formatMoney } from '@/lib/money'
import { addMonths, currentMonth, monthLabel } from '@/lib/month'
import type { Goal } from './api'

const clp = (amount: number) => formatMoney(amount, 'CLP')
const monthsText = (months: number) => (months === 1 ? '1 mes' : `${months} meses`)
/** Mes en que se llega, contando desde el actual: 14 meses en oct-2026 → diciembre de 2027. */
const arrival = (months: number) => monthLabel(addMonths(currentMonth(), months))

/**
 * Frases de proyección de una meta, de la más a la menos importante. Sin objetivo, la meta muestra
 * su ritmo y, si tiene fecha, cuánto habrá entonces. `shared`: meta del Hogar (en plural).
 */
export function projectionLines(goal: Goal, shared = false): string[] {
  const lines: string[] = []
  const reached = goal.target_clp !== null && goal.saved >= goal.target_clp

  if (reached) return [shared ? '¡Llegaron a la meta!' : '¡Llegaste a la meta!']

  if (goal.target_clp !== null) {
    if (goal.months_to_goal !== null && goal.monthly_amount !== null) {
      lines.push(
        `Con ${clp(goal.monthly_amount)} al mes llegas en ${monthsText(goal.months_to_goal)} (${arrival(goal.months_to_goal)}).`,
      )
    }
    if (goal.needed_monthly !== null && goal.target_date && goal.months_left !== null) {
      lines.push(
        goal.months_left === 0
          ? `Para llegar este mes te faltan ${clp(goal.needed_monthly)}.`
          : `Para llegar a tiempo necesitas ${clp(goal.needed_monthly)} al mes; te faltan ${monthsText(goal.months_left)}.`,
      )
    }
    if (goal.pace_monthly !== null && goal.pace_monthly > 0 && goal.months_at_pace !== null) {
      lines.push(
        `A tu ritmo real (${clp(goal.pace_monthly)} al mes) tardarías ${monthsText(goal.months_at_pace)}.`,
      )
    }
    if (lines.length === 0) {
      lines.push('Define cuánto destinas al mes para saber cuándo llegas.')
    }
    return lines
  }

  // Sin objetivo: ahorrar lo más posible.
  if (goal.pace_monthly !== null && goal.pace_monthly > 0) {
    lines.push(`Vas ahorrando ${clp(goal.pace_monthly)} al mes en promedio.`)
  }
  if (goal.projected_at_date !== null && goal.target_date) {
    lines.push(
      `A este ritmo, para ${monthLabel(goal.target_date.slice(0, 7))} ${shared ? 'tendrán' : 'tendrás'} ${clp(goal.projected_at_date)}.`,
    )
  }
  return lines
}

/** Objetivo legible: "1.200 UF (≈ $47.000.000)" o "$3.000.000". */
export function targetText(goal: Goal): string | null {
  if (goal.target_amount === null) return null
  if (goal.currency === 'CLP') return formatMoney(goal.target_amount, 'CLP')
  const uf = formatMoney(Math.round(goal.target_amount * 10_000), 'CLF')
  return goal.target_clp === null ? uf : `${uf} (≈ ${formatMoney(goal.target_clp, 'CLP')})`
}
