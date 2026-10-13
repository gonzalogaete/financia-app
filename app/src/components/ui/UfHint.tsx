import { formatMoney } from '@/lib/money'

/** Equivalente en pesos de un monto en UF (unidad mínima, 4 decimales), en gris y pequeño. */
export function UfHint({ ufMinor, ufValue }: { ufMinor: number | null; ufValue: number | null }) {
  if (!ufMinor || ufValue === null) return null
  return (
    <span className="text-[13px] text-muted">
      ≈ {formatMoney(Math.round((ufMinor / 10_000) * ufValue), 'CLP')} con la UF de hoy
    </span>
  )
}
