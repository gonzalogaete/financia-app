import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { PageError, PageLoading } from '@/components/layout/PageStatus'
import { Amount } from '@/components/ui/Amount'
import { Card } from '@/components/ui/Card'
import { Icon, type IconName } from '@/components/ui/Icon'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { useHouseholdMonth } from '@/features/contributions/api'
import { useGoals } from '@/features/goals/api'
import { GoalCard } from '@/features/goals/components/GoalCard'
import { PageTitle } from '@/features/help/components/PageTitle'
import { useHome, type HomeSummary } from '@/features/home/api'
import { useMe } from '@/features/household/api'
import { firstName } from '@/features/household/labels'
import { useActiveSpace } from '@/features/space/active-space'
import { useTransactions } from '@/features/transactions/api'
import { TransactionList } from '@/features/transactions/components/TransactionList'
import { errorMessage } from '@/lib/api-error'
import { useDismissed } from '@/lib/dismissed'
import { formatMoney } from '@/lib/money'
import { currentMonth, dayLabel, monthLabel } from '@/lib/month'

/**
 * Home: resume cada módulo del espacio activo y lleva a su detalle. Cada capa nueva agrega aquí
 * su resumen (D-035): sueldo, cuentas, presupuesto y, después, movimientos y ahorros.
 */
export function HomePage() {
  const me = useMe()
  const { space } = useActiveSpace()
  const month = currentMonth()
  const home = useHome(space.id, month)

  if (me.isPending || home.isPending) return <PageLoading />
  if (me.isError || home.isError) {
    return (
      <PageError
        message={errorMessage(me.error ?? home.error)}
        onRetry={() => void Promise.all([me.refetch(), home.refetch()])}
      />
    )
  }

  const personal = space.kind === 'personal'
  const summary = home.data

  return (
    <>
      <header className="flex flex-col gap-0.5">
        <p className="m-0 text-[13px] font-semibold text-muted first-letter:uppercase">
          {personal ? 'Personal' : space.name} · {monthLabel(month)}
        </p>
        <PageTitle topic="home">Hola, {firstName(me.data.display_name, me.data.email)}</PageTitle>
      </header>

      {summary && personal && <IncomeCard summary={summary} spaceId={space.id} />}
      {summary && summary.uncategorized_count > 0 && (
        <UncategorizedCard count={summary.uncategorized_count} />
      )}
      {summary && <BalanceCard summary={summary} />}
      {summary && <LastMonthCard summary={summary} />}
      {summary && <BudgetCard summary={summary} />}
      <RecentCard spaceId={space.id} shared={!personal} />
      <ContributionCard month={month} />
      <SavingsCard spaceId={space.id} shared={!personal} />
      {summary && <RatesLine summary={summary} />}
    </>
  )
}

/**
 * Recordatorio del sueldo: solo si pasó el día de pago y no se registró el ingreso. Se puede
 * cerrar y no vuelve ese mes; el sueldo también se registra desde Movimientos.
 */
function IncomeCard({ summary, spaceId }: { summary: HomeSummary; spaceId: string }) {
  const [nudgeClosed, closeNudge] = useDismissed(`salary-nudge.${spaceId}`)
  const [reminderClosed, closeReminder] = useDismissed(
    `salary-reminder.${spaceId}.${summary.month}`,
  )

  if (summary.salary === null || !summary.pay_date) {
    if (nudgeClosed) return null
    return (
      <Card className="flex-row items-center gap-3">
        <Icon name="bell" className="shrink-0 text-muted" />
        <Link to="/ajustes" className="flex min-w-0 flex-1 flex-col text-ink no-underline">
          <span className="font-extrabold">Agrega tu sueldo</span>
          <span className="text-sm text-muted">
            Con tu día de pago te recordamos registrarlo. Solo tú lo ves.
          </span>
        </Link>
        <DismissButton label="Cerrar aviso del sueldo" onClick={closeNudge} />
      </Card>
    )
  }
  if (!summary.awaiting_income || reminderClosed) return null
  return (
    <Card role="status" className="flex-row items-start gap-3 bg-warn-soft text-warn-ink">
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <span className="font-extrabold">Recordatorio: ¿llegó tu sueldo?</span>
        <span className="text-sm">Debía llegar el {dayLabel(summary.pay_date)}.</span>
        <Link
          to="/agregar"
          search={{ tipo: 'income', monto: summary.salary, de: 'Sueldo' }}
          className="inline-flex min-h-11 items-center justify-center self-start rounded-2xl bg-accent px-4 text-sm font-extrabold text-surface no-underline hover:bg-accent-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          Llegó: registrarlo
        </Link>
      </div>
      <DismissButton label="Cerrar recordatorio" onClick={closeReminder} />
    </Card>
  )
}

function DismissButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-transparent text-xl text-current focus-visible:outline-2 focus-visible:outline-accent"
    >
      ×
    </button>
  )
}

function UncategorizedCard({ count }: { count: number }) {
  return (
    <Link
      to="/clasificar"
      className="flex items-center gap-3 rounded-card bg-warn-soft p-4 font-bold text-warn-ink no-underline focus-visible:outline-2 focus-visible:outline-accent"
    >
      <Icon name="bell" />
      {count === 1 ? 'Tienes 1 gasto sin sobre' : `Tienes ${count} gastos sin sobre`}
      <span className="ml-auto text-sm font-extrabold">Clasificar ›</span>
    </Link>
  )
}

/** Cierre del mes anterior: lo que realmente quedó (ingresos menos gastos registrados). */
function LastMonthCard({ summary }: { summary: HomeSummary }) {
  if (summary.prev_income === 0 && summary.prev_expense === 0) return null
  const leftover = summary.prev_income - summary.prev_expense
  return (
    <Card className="gap-1">
      <span className="font-extrabold">
        {leftover >= 0
          ? `Te sobraron ${formatMoney(leftover, 'CLP')} de ${monthName(summary.prev_month)}`
          : `En ${monthName(summary.prev_month)} gastaste ${formatMoney(-leftover, 'CLP')} más de lo que entró`}
      </span>
      <span className="text-[13px] text-muted">
        Entraron {formatMoney(summary.prev_income, 'CLP')} y salieron{' '}
        {formatMoney(summary.prev_expense, 'CLP')} en gastos.
      </span>
    </Card>
  )
}

const monthName = (month: string) => monthLabel(month).replace(/ de \d{4}$/, '')

function RecentCard({ spaceId, shared }: { spaceId: string; shared: boolean }) {
  const recent = useTransactions(spaceId, { limit: 5 })
  if (!recent.data) return null
  return (
    <Card as="section" aria-labelledby="recent-title">
      <div className="flex items-center justify-between">
        <h2 id="recent-title" className="m-0 text-base font-extrabold">
          Últimos movimientos
        </h2>
        <Link to="/movimientos" className="text-sm font-extrabold text-accent">
          Ver todos
        </Link>
      </div>
      {recent.data.length === 0 ? (
        <p className="m-0 text-sm text-muted">
          Aún no registras movimientos.{' '}
          <Link to="/agregar" className="font-extrabold text-accent">
            Registrar uno
          </Link>
        </p>
      ) : (
        <TransactionList transactions={recent.data} showAuthor={shared} />
      )}
    </Card>
  )
}

/** Ahorros: total en metas y la meta más cercana a cumplirse. */
function SavingsCard({ spaceId, shared }: { spaceId: string; shared: boolean }) {
  const goals = useGoals(spaceId)
  if (!goals.data) return null
  if (goals.data.length === 0) {
    return (
      <ModuleCard
        to="/ahorros"
        icon="target"
        title="Ahorros"
        detail="Crea una meta (en pesos o UF) y te decimos en cuánto tiempo llegas."
      />
    )
  }
  const total = goals.data.reduce((sum, goal) => sum + goal.saved, 0)
  // La más cercana: la de mayor avance que aún no se cumple; si ninguna tiene objetivo, la primera.
  const next =
    [...goals.data]
      .filter((goal) => goal.progress !== null && goal.progress < 1)
      .sort((a, b) => (b.progress ?? 0) - (a.progress ?? 0))[0] ?? goals.data[0]
  return (
    <section aria-label="Ahorros" className="flex flex-col gap-2">
      <span className="flex items-baseline justify-between px-1">
        <span className="font-extrabold">Ahorros</span>
        <span className="text-sm text-muted">
          Total <Amount value={total} className="font-extrabold text-ink" />
        </span>
      </span>
      {next && <GoalCard goal={next} shared={shared} />}
    </section>
  )
}

/**
 * Aportes al Hogar: en Personal, lo que te toca y llevas; en el Hogar, lo que necesita y lo
 * aportado entre todos. Solo si el usuario tiene Hogar.
 */
function ContributionCard({ month }: { month: string }) {
  const { space, spaces } = useActiveSpace()
  const household = spaces.find((item) => item.kind === 'shared')
  const split = useHouseholdMonth(household?.id, month)
  if (!household || !split.data || split.data.length === 0) return null
  const total = split.data[0]?.total_required ?? 0
  if (total === 0) return null
  const mine = split.data.find((row) => row.is_me)
  const personal = space.kind === 'personal'
  const done = personal
    ? (mine?.contributed ?? 0)
    : split.data.reduce((s, r) => s + r.contributed, 0)
  const goal = personal ? (mine?.required ?? 0) : total
  const left = Math.max(goal - done, 0)
  return (
    <Link
      to="/aportes"
      className="flex flex-col gap-2.5 rounded-card bg-surface p-4 text-ink no-underline focus-visible:outline-2 focus-visible:outline-accent"
    >
      <span className="flex items-center justify-between gap-3">
        <span className="font-extrabold">
          {personal ? `Tu aporte a ${household.name}` : 'Aportes del mes'}
        </span>
        <span aria-hidden="true" className="text-muted">
          ›
        </span>
      </span>
      <ProgressBar label="Aportado" spent={done} budget={goal} />
      <span className="text-[13px] text-muted">
        {left === 0
          ? personal
            ? `Listo: aportaste ${formatMoney(done, 'CLP')} este mes`
            : `El hogar está cubierto: ${formatMoney(done, 'CLP')}`
          : personal
            ? `Te faltan ${formatMoney(left, 'CLP')} de ${formatMoney(goal, 'CLP')}`
            : `Faltan ${formatMoney(left, 'CLP')} de ${formatMoney(goal, 'CLP')}`}
      </span>
    </Link>
  )
}

function BalanceCard({ summary }: { summary: HomeSummary }) {
  return (
    <Link
      to="/cuentas"
      className="flex flex-col gap-2 rounded-hero bg-accent p-5 text-surface no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <span className="flex items-center justify-between text-sm font-bold opacity-85">
        Saldo en cuentas
        <span aria-hidden="true">›</span>
      </span>
      <Amount value={summary.balance} className="font-display text-4xl font-bold" />
      <span className="text-sm opacity-85">
        {summary.account_count === 0
          ? 'Agrega tus cuentas para ver tu saldo'
          : [
              `${summary.account_count} ${summary.account_count === 1 ? 'cuenta' : 'cuentas'}`,
              summary.credit_debt > 0 &&
                `deuda en crédito ${formatMoney(summary.credit_debt, 'CLP')}`,
              summary.tracking_balance !== 0 &&
                `seguimiento ${formatMoney(summary.tracking_balance, 'CLP')}`,
            ]
              .filter(Boolean)
              .join(' · ')}
      </span>
    </Link>
  )
}

function BudgetCard({ summary }: { summary: HomeSummary }) {
  if (summary.envelope_count === 0) {
    return (
      <ModuleCard
        to="/presupuesto"
        icon="wallet"
        title="Presupuesto"
        detail="Crea tus sobres para controlar lo que destinas a cada cosa."
      />
    )
  }
  return (
    <Link
      to="/presupuesto"
      className="flex flex-col gap-3 rounded-card bg-surface p-4 text-ink no-underline focus-visible:outline-2 focus-visible:outline-accent"
    >
      <span className="flex items-center justify-between">
        <span className="font-extrabold">Presupuesto del mes</span>
        <span aria-hidden="true" className="text-muted">
          ›
        </span>
      </span>
      <span className="flex items-baseline justify-between gap-3">
        <span className="text-sm text-muted">Disponible</span>
        <Amount value={summary.available} className="text-xl font-extrabold" />
      </span>
      <ProgressBar label="Gastado del mes" spent={summary.spent} budget={summary.budgeted} />
      <span className="text-[13px] text-muted">
        {formatMoney(summary.spent, 'CLP')} gastado de {formatMoney(summary.budgeted, 'CLP')} ·{' '}
        {summary.overspent_count > 0
          ? `te pasaste en ${summary.overspent_count} ${summary.overspent_count === 1 ? 'sobre' : 'sobres'}`
          : `${summary.envelope_count} sobres al día`}
      </span>
      {summary.pending_payments > 0 && (
        <span className="text-[13px] font-bold text-warn-ink">
          {summary.pending_payments === 1
            ? '1 pago pendiente'
            : `${summary.pending_payments} pagos pendientes`}{' '}
          por {formatMoney(summary.pending_amount, 'CLP')}
        </span>
      )}
    </Link>
  )
}

function ModuleCard({
  to,
  icon,
  title,
  detail,
}: {
  to: '/ahorros' | '/ajustes' | '/presupuesto'
  icon: IconName
  title: string
  detail: ReactNode
}) {
  return (
    <Link
      to={to}
      className="flex items-center gap-3 rounded-card bg-surface p-4 text-ink no-underline focus-visible:outline-2 focus-visible:outline-accent"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-tile bg-accent-soft text-accent-strong">
        <Icon name={icon} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-extrabold">{title}</span>
        <span className="text-sm text-muted">{detail}</span>
      </span>
      <span aria-hidden="true" className="text-muted">
        ›
      </span>
    </Link>
  )
}

const RATE_FORMAT = new Intl.NumberFormat('es-CL', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

/** Valores del día de la CMF: la base para los montos en UF. */
function RatesLine({ summary }: { summary: HomeSummary }) {
  if (summary.uf_value === null) return null
  return (
    <p className="m-0 text-center text-[13px] text-muted">
      UF ${RATE_FORMAT.format(Number(summary.uf_value))}
      {summary.usd_value !== null && ` · Dólar $${RATE_FORMAT.format(Number(summary.usd_value))}`}
      {summary.uf_date && ` · CMF ${dayLabel(summary.uf_date)}`}
    </p>
  )
}
