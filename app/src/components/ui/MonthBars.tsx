import { cn } from '@/lib/cn'
import { formatMoney } from '@/lib/money'

export interface MonthBar {
  /** Etiqueta corta del mes: "oct". */
  label: string
  /** Nombre completo para el tooltip y la lectura: "octubre de 2026". */
  name: string
  value: number
  /** Resalta el mes (por ejemplo, el actual). */
  current?: boolean
}

/**
 * Una serie por mes en barras (por ejemplo, cuotas que se vienen). Un solo color, sin leyenda: el
 * título de la tarjeta dice qué es. Se rotula solo el mes resaltado y el mayor; cada barra muestra su
 * monto al pasar o tocar.
 */
export function MonthBars({
  months,
  label,
  height = 96,
}: {
  months: MonthBar[]
  /** Qué mide, para lectores de pantalla: "Cuotas por mes". */
  label: string
  height?: number
}) {
  const max = Math.max(1, ...months.map((m) => m.value))
  const peak = months.reduce(
    (best, m, index) => (m.value > (months[best]?.value ?? 0) ? index : best),
    0,
  )
  const summary = months.map((m) => `${m.name}: ${formatMoney(m.value, 'CLP')}`).join('; ')

  return (
    <div role="img" aria-label={`${label}. ${summary}`} className="flex gap-2">
      {months.map((m, index) => {
        const labeled = m.value > 0 && (m.current || index === peak)
        return (
          <div
            key={m.name}
            title={`${m.name}: ${formatMoney(m.value, 'CLP')}`}
            className="group flex min-w-0 flex-1 flex-col items-center gap-1.5"
          >
            <span
              className={cn(
                'h-4 text-[10px] font-bold whitespace-nowrap text-muted tabular-nums',
                !labeled && 'invisible group-hover:visible',
              )}
            >
              {formatMoney(m.value, 'CLP')}
            </span>
            <div className="flex w-full items-end justify-center" style={{ height }}>
              <div
                className={cn(
                  'w-[55%] max-w-7 rounded-t-[4px] bg-accent transition-opacity',
                  !m.current && 'opacity-60 group-hover:opacity-100',
                )}
                style={{
                  height: `${Math.max((m.value / max) * 100, m.value > 0 ? 3 : 0).toFixed(1)}%`,
                }}
              />
            </div>
            <span
              className={cn(
                'text-[11px] font-bold text-muted first-letter:uppercase',
                m.current && 'text-ink',
              )}
            >
              {m.label}
            </span>
          </div>
        )
      })}
    </div>
  )
}
