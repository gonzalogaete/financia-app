import { Link } from '@tanstack/react-router'
import { Amount } from '@/components/ui/Amount'
import { AreaChart } from '@/components/ui/AreaChart'
import { formatMoney } from '@/lib/money'
import { useDailyBalance, type HomeSummary } from '../api'

/**
 * Saldo en cuentas con la curva del mes (saldo al cierre de cada día) y lo que entró y salió.
 * Toda la tarjeta lleva a Cuentas.
 */
export function BalanceHero({ summary, spaceId }: { summary: HomeSummary; spaceId: string }) {
  const days = useDailyBalance(spaceId, summary.month)
  const points = (days.data ?? []).map((day) => ({ value: day.balance }))
  const low = points.length > 1 ? Math.min(...points.map((p) => p.value)) : null

  return (
    <Link
      to="/cuentas"
      className="flex flex-col gap-3 rounded-hero p-5 text-surface no-underline shadow-[0_12px_32px_-16px_var(--color-accent-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      style={{
        background:
          'linear-gradient(135deg, var(--color-accent) 0%, var(--color-accent-strong) 60%, var(--color-env-plum-ink) 120%)',
      }}
    >
      <span className="flex items-center justify-between text-sm font-bold opacity-85">
        Saldo en cuentas
        <span aria-hidden="true">›</span>
      </span>
      <Amount value={summary.balance} className="font-display text-4xl font-bold" />

      {points.length > 1 && (
        <div className="-mx-1 flex flex-col gap-1">
          <AreaChart
            points={points}
            color="var(--color-surface)"
            height={64}
            label={`Saldo día a día este mes: hoy ${formatMoney(summary.balance, 'CLP')}${
              low !== null ? `, el más bajo ${formatMoney(low, 'CLP')}` : ''
            }`}
          />
          <span className="flex justify-between px-1 text-[11px] font-semibold opacity-75">
            <span>Día 1</span>
            <span>Hoy</span>
          </span>
        </div>
      )}

      <span className="flex flex-wrap gap-2 text-[13px] font-bold">
        <span className="rounded-full bg-white/15 px-3 py-1">
          ↑ Entró {formatMoney(summary.month_income, 'CLP')}
        </span>
        <span className="rounded-full bg-white/15 px-3 py-1">
          ↓ Salió {formatMoney(summary.month_expense, 'CLP')}
        </span>
      </span>

      <span className="text-sm opacity-85">
        {summary.account_count === 0
          ? 'Agrega tus cuentas para ver tu saldo'
          : [
              `${summary.account_count} ${summary.account_count === 1 ? 'cuenta' : 'cuentas'}`,
              summary.credit_debt > 0 &&
                `deuda en tarjetas ${formatMoney(summary.credit_debt, 'CLP')}`,
              summary.credit_available != null &&
                `cupo disponible ${formatMoney(summary.credit_available, 'CLP')}`,
              summary.tracking_balance !== 0 &&
                `seguimiento ${formatMoney(summary.tracking_balance, 'CLP')}`,
            ]
              .filter(Boolean)
              .join(' · ')}
      </span>
    </Link>
  )
}
