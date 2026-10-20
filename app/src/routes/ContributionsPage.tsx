import { Link, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { PageError, PageLoading } from '@/components/layout/PageStatus'
import { Amount } from '@/components/ui/Amount'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { MonthNav } from '@/components/ui/MonthNav'
import { ProgressBar } from '@/components/ui/ProgressBar'
import {
  useContributions,
  useHouseholdMonth,
  useReverseContribution,
} from '@/features/contributions/api'
import { ContributeDialog } from '@/features/contributions/components/ContributeDialog'
import { ShareDialog } from '@/features/contributions/components/ShareDialog'
import { PageTitle } from '@/features/help/components/PageTitle'
import { useMe } from '@/features/household/api'
import { useActiveSpace } from '@/features/space/active-space'
import { errorMessage } from '@/lib/api-error'
import { formatMoney } from '@/lib/money'
import { currentMonth, dayLabel } from '@/lib/month'

const percent = (bp: number) =>
  `${(bp / 100).toLocaleString('es-CL', { maximumFractionDigits: 2 })}%`
const first = (name: string | null) => name?.split(' ')[0] ?? 'Alguien'

/**
 * Aportes al Hogar (D-038): lo que el Hogar necesita este mes (sus gastos fijos), la parte de cada
 * uno y lo aportado. Se ve igual desde Personal y desde el Hogar.
 */
export function ContributionsPage() {
  const { spaces } = useActiveSpace()
  const household = spaces.find((space) => space.kind === 'shared')
  if (!household) {
    return (
      <>
        <PageTitle topic="contributions">Aportes al hogar</PageTitle>
        <Card className="items-start">
          <p className="m-0 font-bold">Aún no perteneces a un hogar</p>
          <Link to="/ajustes" className="font-extrabold text-accent">
            Crear o unirte a un hogar
          </Link>
        </Card>
      </>
    )
  }
  return <HouseholdContributions householdId={household.id} name={household.name} />
}

function HouseholdContributions({ householdId, name }: { householdId: string; name: string }) {
  const me = useMe()
  const { setSpace } = useActiveSpace()
  const navigate = useNavigate()
  const [month, setMonth] = useState(currentMonth)
  const split = useHouseholdMonth(householdId, month)
  const list = useContributions(householdId, month)
  const reverse = useReverseContribution()
  const [dialog, setDialog] = useState<'contribute' | 'share' | null>(null)

  if (split.isPending) return <PageLoading />
  if (split.isError) {
    return <PageError message={errorMessage(split.error)} onRetry={() => void split.refetch()} />
  }
  const rows = split.data
  const mine = rows.find((row) => row.is_me)
  const total = rows[0]?.total_required ?? 0
  const contributed = rows.reduce((sum, row) => sum + row.contributed, 0)
  const isCurrent = month === currentMonth()

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col">
          <PageTitle topic="contributions">Aportes al hogar</PageTitle>
          <span className="text-sm text-muted">{name}</span>
        </div>
        <MonthNav month={month} onChange={setMonth} />
      </header>

      <Card tone="accent">
        <span className="text-sm font-bold opacity-85">El hogar necesita este mes</span>
        <Amount value={total} className="font-display text-4xl font-bold" />
        <ProgressBar label="Aportado" spent={contributed} budget={total} tone="onAccent" />
        <span className="text-sm opacity-85">
          Aportado {formatMoney(contributed, 'CLP')} de {formatMoney(total, 'CLP')}
        </span>
        <span className="text-sm">
          {total === 0
            ? 'Marca los sobres del Hogar como "Gasto fijo del hogar" en Presupuesto para calcularlo.'
            : 'Es la suma de los sobres fijos del hogar.'}{' '}
          <button
            type="button"
            className="cursor-pointer bg-transparent p-0 font-extrabold text-inherit underline"
            onClick={() => {
              // Los sobres fijos están en el Presupuesto del Hogar.
              setSpace(householdId)
              void navigate({ to: '/presupuesto' })
            }}
          >
            Ver sobres fijos
          </button>
        </span>
      </Card>

      {!rows[0]?.shares_ok && (
        <p role="alert" className="m-0 rounded-tile bg-warn-soft p-3 text-sm text-warn-ink">
          Los porcentajes no suman 100%. Ajusten sus partes para que el hogar quede cubierto.
        </p>
      )}

      <Card as="section" aria-labelledby="split-title">
        <h2 id="split-title" className="m-0 text-base font-extrabold">
          La parte de cada uno
        </h2>
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {rows.map((row) => (
            <li key={row.user_id} className="flex flex-col gap-1.5">
              <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                <span className="min-w-0 font-bold break-words">
                  {row.is_me ? 'Tú' : first(row.display_name)} · {percent(row.share_bp)}
                  <span className="ml-1.5 text-[12px] font-semibold text-muted">
                    {row.is_custom ? 'fijo' : 'propuesto'}
                  </span>
                </span>
                <span className="text-sm">
                  <Amount value={row.contributed} className="font-extrabold" /> de{' '}
                  <Amount value={row.required} />
                </span>
              </span>
              <ProgressBar
                label={first(row.display_name)}
                spent={row.contributed}
                budget={row.required}
              />
            </li>
          ))}
        </ul>
        {mine && (
          <div className="flex flex-wrap gap-2">
            {isCurrent && <Button onClick={() => setDialog('contribute')}>Aportar</Button>}
            <Button variant="secondary" onClick={() => setDialog('share')}>
              Cambiar mi parte
            </Button>
          </div>
        )}
      </Card>

      <Card as="section" aria-labelledby="list-title">
        <h2 id="list-title" className="m-0 text-base font-extrabold">
          Aportes del mes
        </h2>
        {reverse.error && (
          <p role="alert" className="m-0 text-sm text-over">
            {errorMessage(reverse.error)}
          </p>
        )}
        {list.data?.length === 0 && <p className="m-0 text-sm text-muted">Aún no hay aportes.</p>}
        <ul className="m-0 flex list-none flex-col p-0">
          {list.data?.map((item) => (
            <li
              key={item.id}
              className="flex items-center gap-3 border-t border-line py-2.5 first:border-t-0"
            >
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-bold">
                  {item.is_mine ? 'Tu aporte' : `Aporte de ${first(item.user_name)}`}
                </span>
                <span className="truncate text-[13px] text-muted">
                  {[
                    dayLabel(item.date),
                    item.from_account_name && `desde ${item.from_account_name}`,
                    item.to_account_name && `a ${item.to_account_name}`,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </span>
              <Amount value={item.amount} className="font-extrabold" />
              {item.is_mine && (
                <Button
                  variant="ghost"
                  aria-label="Anular aporte"
                  disabled={reverse.isPending}
                  onClick={() => reverse.mutate(item.id)}
                >
                  ×
                </Button>
              )}
            </li>
          ))}
        </ul>
      </Card>

      {dialog === 'contribute' && me.data?.personal_space_id && (
        <ContributeDialog
          householdId={householdId}
          personalId={me.data.personal_space_id}
          suggested={mine ? mine.required - mine.contributed : null}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === 'share' && mine && (
        <ShareDialog householdId={householdId} me={mine} onClose={() => setDialog(null)} />
      )}
    </>
  )
}
