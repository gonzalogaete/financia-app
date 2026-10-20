import { Link, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { PageError, PageLoading } from '@/components/layout/PageStatus'
import { Amount } from '@/components/ui/Amount'
import { Button } from '@/components/ui/Button'
import { CategoryIcon } from '@/components/ui/CategoryIcon'
import { Card } from '@/components/ui/Card'
import { Icon } from '@/components/ui/Icon'
import { MonthNav } from '@/components/ui/MonthNav'
import { ProgressBar } from '@/components/ui/ProgressBar'
import {
  isPaymentPending,
  useBudget,
  useEnvelopeGroups,
  useSeedEnvelopes,
  type BudgetLine,
  type EnvelopeGroup,
} from '@/features/budget/api'
import {
  EnvelopeBoard,
  SortableEnvelope,
  SortableGroup,
} from '@/features/budget/components/EnvelopeBoard'
import { useAccounts, type Account } from '@/features/accounts/api'
import { AccountDialog } from '@/features/accounts/components/AccountDialog'
import { EnvelopeDialog } from '@/features/budget/components/EnvelopeDialog'
import { GroupDialog } from '@/features/budget/components/GroupDialog'
import { wasJustDragged } from '@/features/budget/drag-guard'
import { useGroupHandle } from '@/features/budget/group-handle'
import { PayDialog } from '@/features/budget/components/PayDialog'
import { CardEnvelopes } from '@/features/cards/components/CardEnvelopes'
import { PageTitle } from '@/features/help/components/PageTitle'
import { useActiveSpace } from '@/features/space/active-space'
import { errorMessage } from '@/lib/api-error'
import { cn } from '@/lib/cn'
import { envelopeTone, toneFill } from '@/lib/envelope-tone'
import { formatMoney } from '@/lib/money'
import { currentMonth } from '@/lib/month'

type Editing =
  | { kind: 'envelope'; line?: BudgetLine; groupId?: string }
  | { kind: 'group'; group?: EnvelopeGroup }

const UF_SCALE = 10_000

/** Presupuesto del mes: sobres por grupo con lo asignado, lo gastado y lo disponible. */
export function BudgetPage() {
  const { space } = useActiveSpace()
  const [month, setMonth] = useState(currentMonth)
  const groups = useEnvelopeGroups(space.id)
  const budget = useBudget(space.id, month)
  const seed = useSeedEnvelopes(space.id)
  const [editing, setEditing] = useState<Editing | null>(null)
  const [paying, setPaying] = useState<BudgetLine | null>(null)
  // Finan-043: un sobre por tarjeta de crédito, con el cupo como tope (no suma al mes).
  const accounts = useAccounts(space.id)
  const cards = (accounts.data ?? []).filter((a) => a.type === 'credit' && !a.closed_at)
  const [limitFor, setLimitFor] = useState<Account | null>(null)
  const shared = space.kind === 'shared'
  const navigate = useNavigate()

  if (groups.isPending || budget.isPending) return <PageLoading />
  if (groups.isError || budget.isError) {
    return (
      <PageError
        message={errorMessage(groups.error ?? budget.error)}
        onRetry={() => void Promise.all([groups.refetch(), budget.refetch()])}
      />
    )
  }

  const lines = budget.data
  const budgeted = lines.reduce((total, line) => total + line.budgeted, 0)
  const spent = lines.reduce((total, line) => total + line.spent, 0)
  // Lo que el Hogar necesita al mes (D-038): la suma de sus sobres fijos, la base de los aportes.
  const fixed = lines.filter((line) => line.is_mandatory)
  const fixedTotal = fixed.reduce((total, line) => total + line.budgeted, 0)

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle topic="budget">Presupuesto</PageTitle>
        <MonthNav month={month} onChange={setMonth} />
      </header>

      <Card tone="accent">
        <span className="text-sm font-bold opacity-85">Disponible en sobres</span>
        <Amount value={budgeted - spent} className="font-display text-4xl font-bold" />
        <ProgressBar label="Gastado del mes" spent={spent} budget={budgeted} tone="onAccent" />
        <span className="text-sm opacity-85">
          Gastado {formatMoney(spent, 'CLP')} de {formatMoney(budgeted, 'CLP')} asignados
        </span>
      </Card>

      {shared && fixed.length > 0 && (
        <Link
          to="/aportes"
          className="flex items-center gap-3 rounded-card bg-surface p-4 text-ink no-underline focus-visible:outline-2 focus-visible:outline-accent"
        >
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="font-extrabold">Gastos fijos del hogar</span>
            <span className="text-sm text-muted">
              {fixed.length === 1 ? '1 sobre fijo' : `${fixed.length} sobres fijos`} · es lo que se
              reparte en Aportes
            </span>
          </span>
          <Amount value={fixedTotal} className="shrink-0 text-xl font-extrabold" />
          <span aria-hidden="true" className="text-muted">
            ›
          </span>
        </Link>
      )}

      {groups.data.length === 0 ? (
        <Card className="items-start">
          <p className="m-0 font-bold">Aún no tienes sobres</p>
          <p className="m-0 text-sm text-muted">
            Un sobre es lo que destinas cada mes a algo: supermercado, transporte, cuentas… Así ves
            cuánto llevas y si te pasaste.
          </p>
          {seed.error && (
            <p role="alert" className="m-0 text-sm text-over">
              {errorMessage(seed.error)}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button disabled={seed.isPending} onClick={() => seed.mutate()}>
              {seed.isPending ? 'Creando…' : 'Usar sobres sugeridos'}
            </Button>
            <Button variant="ghost" onClick={() => setEditing({ kind: 'group' })}>
              Crear desde cero
            </Button>
          </div>
        </Card>
      ) : (
        <>
          <EnvelopeBoard spaceId={space.id} month={month} groups={groups.data} lines={lines}>
            {(group, groupLines) => (
              <GroupCard
                group={group}
                lines={groupLines}
                onEditGroup={() => {
                  if (wasJustDragged()) return
                  setEditing({ kind: 'group', group })
                }}
                onAdd={() => setEditing({ kind: 'envelope', groupId: group.id })}
                onPay={month === currentMonth() ? setPaying : undefined}
                onSelect={(line) => {
                  // Soltar un sobre no lo abre.
                  if (wasJustDragged()) return
                  // Lo que te toca aportar se ve y se aporta en Aportes.
                  if (line.is_contribution) return void navigate({ to: '/aportes' })
                  void navigate({
                    to: '/presupuesto/$envelopeId',
                    params: { envelopeId: line.envelope_id },
                    search: { mes: month },
                  })
                }}
              />
            )}
          </EnvelopeBoard>
          <p className="m-0 text-center text-[13px] text-muted">
            Mantén apretado un sobre o el nombre de un grupo para moverlo.
          </p>
        </>
      )}

      <CardEnvelopes cards={cards} onAddLimit={setLimitFor} />
      {limitFor && (
        <AccountDialog spaceId={space.id} account={limitFor} onClose={() => setLimitFor(null)} />
      )}

      {groups.data.length > 0 && (
        <Button variant="secondary" onClick={() => setEditing({ kind: 'group' })}>
          <Icon name="plus" size={18} />
          Nuevo grupo
        </Button>
      )}

      {editing?.kind === 'envelope' && (
        <EnvelopeDialog
          spaceId={space.id}
          shared={shared}
          month={month}
          groups={groups.data}
          groupId={editing.groupId}
          line={editing.line}
          onClose={() => setEditing(null)}
        />
      )}
      {paying && <PayDialog spaceId={space.id} line={paying} onClose={() => setPaying(null)} />}
      {editing?.kind === 'group' && (
        <GroupDialog spaceId={space.id} group={editing.group} onClose={() => setEditing(null)} />
      )}
    </>
  )
}

function GroupCard({
  group,
  lines,
  onEditGroup,
  onAdd,
  onSelect,
  onPay,
}: {
  group: EnvelopeGroup
  lines: BudgetLine[]
  onEditGroup: () => void
  onAdd: () => void
  onSelect: (line: BudgetLine) => void
  /** Solo en el mes actual: el pago se registra con fecha de hoy. */
  onPay?: (line: BudgetLine) => void
}) {
  const headingId = `group-${group.id}`
  const total = lines.reduce((sum, line) => sum + line.budgeted, 0)
  const { className: handleClass, ...handle } = useGroupHandle()
  return (
    <Card as="section" aria-labelledby={headingId}>
      <div className="flex items-center justify-between gap-2">
        {/* El nombre del grupo usa todo el ancho (hasta 2 líneas); el total va debajo.
            Mantenerlo apretado mueve el grupo. */}
        <div {...handle} className={cn('flex min-w-0 flex-1 flex-col', handleClass)}>
          <button
            type="button"
            id={headingId}
            onClick={onEditGroup}
            className="line-clamp-2 cursor-pointer bg-transparent p-0 text-left text-base font-extrabold break-words text-ink focus-visible:outline-2 focus-visible:outline-accent"
          >
            {group.name}
          </button>
          {lines.length > 0 && (
            <span className="text-[13px] text-muted">
              Total <Amount value={total} className="font-extrabold text-ink" />
            </span>
          )}
        </div>
        <Button
          className="shrink-0"
          variant="ghost"
          onClick={onAdd}
          aria-label={`Agregar sobre a ${group.name}`}
        >
          <Icon name="plus" size={18} />
          Sobre
        </Button>
      </div>
      {lines.length === 0 && <p className="m-0 text-sm text-muted">Sin sobres todavía.</p>}
      <SortableGroup groupId={group.id} ids={lines.map((line) => line.envelope_id)}>
        {lines.map((line) => (
          <SortableEnvelope key={line.envelope_id} id={line.envelope_id}>
            <EnvelopeRow line={line} onSelect={() => onSelect(line)} />
            {onPay && isPaymentPending(line) && (
              <Button
                variant="secondary"
                className="shrink-0"
                aria-label={`Pagar ${line.name}`}
                onClick={() => onPay(line)}
              >
                Pagar
              </Button>
            )}
          </SortableEnvelope>
        ))}
      </SortableGroup>
    </Card>
  )
}

function EnvelopeRow({ line, onSelect }: { line: BudgetLine; onSelect: () => void }) {
  const over = line.available < 0
  const tone = envelopeTone(line.envelope_id)
  const uf =
    line.plan_currency === 'UF' && line.plan_amount != null && !line.is_override
      ? formatMoney(Math.round(Number(line.plan_amount) * UF_SCALE), 'CLF')
      : null

  return (
    <button
      type="button"
      onClick={onSelect}
      className="flex min-w-0 flex-1 cursor-pointer flex-col gap-2 bg-transparent py-3 text-left text-ink focus-visible:outline-2 focus-visible:outline-accent"
    >
      <span className="flex items-center justify-between gap-3">
        <span className="flex min-w-0 items-center gap-2">
          <CategoryIcon label={line.name} tone={tone} size="sm" />
          <span className="truncate font-bold">{line.name}</span>
          {line.pays_once && line.budgeted > 0 && !isPaymentPending(line) && (
            <span className="shrink-0 rounded-full bg-accent-soft px-2 text-[11px] font-extrabold text-accent-strong">
              Pagado
            </span>
          )}
          {line.is_mandatory && (
            <span className="shrink-0 rounded-full bg-accent-soft px-2 text-[11px] font-extrabold text-accent-strong">
              Fijo
            </span>
          )}
        </span>
        <Amount value={line.budgeted} className="shrink-0 font-extrabold" />
      </span>
      <ProgressBar
        label={line.name}
        spent={line.spent}
        budget={line.budgeted}
        fill={toneFill(tone)}
      />
      <span className="flex flex-wrap justify-between gap-x-3 text-[13px] text-muted">
        <span className={cn(over && !line.is_contribution && 'font-bold text-over')}>
          {line.is_contribution
            ? line.available > 0
              ? `Te falta aportar ${formatMoney(line.available, 'CLP')}`
              : 'Aportado este mes'
            : over
              ? `Te pasaste ${formatMoney(-line.available, 'CLP')}`
              : `Quedan ${formatMoney(line.available, 'CLP')}`}
        </span>
        <span>{uf ? `${uf} al mes` : line.is_override ? 'Cambiado este mes' : ''}</span>
      </span>
    </button>
  )
}
