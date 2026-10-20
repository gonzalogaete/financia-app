import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { PageError, PageLoading } from '@/components/layout/PageStatus'
import { Amount } from '@/components/ui/Amount'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Icon } from '@/components/ui/Icon'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { useAccounts } from '@/features/accounts/api'
import {
  useDeleteContribution,
  useGoalContributions,
  useGoalAllocations,
  useGoalMembers,
  useGoals,
} from '@/features/goals/api'
import { AllocationDialog } from '@/features/goals/components/AllocationDialog'
import { ContributionDialog } from '@/features/goals/components/ContributionDialog'
import { ContributionHelp } from '@/features/goals/components/ContributionHelp'
import { DepositDialog } from '@/features/goals/components/DepositDialog'
import { GoalDialog } from '@/features/goals/components/GoalDialog'
import { projectionLines, targetText } from '@/features/goals/projection'
import { useActiveSpace } from '@/features/space/active-space'
import { errorMessage } from '@/lib/api-error'
import { cn } from '@/lib/cn'
import { formatMoney } from '@/lib/money'
import { dayLabel, fullDateLabel } from '@/lib/month'

/** Detalle de una meta: avance, proyección, cuánto lleva cada uno y los apartados. */
export function GoalPage({ goalId }: { goalId: string }) {
  const { space } = useActiveSpace()
  const goals = useGoals(space.id)
  const members = useGoalMembers(space.id, goalId)
  const contributions = useGoalContributions(space.id, goalId)
  const removeContribution = useDeleteContribution()
  const [dialog, setDialog] = useState<'edit' | 'add' | 'use' | 'help' | 'split' | null>(null)
  const accounts = useAccounts(space.id)
  const allocations = useGoalAllocations(space.id)
  const shared = space.kind === 'shared'

  if (goals.isPending) return <PageLoading />
  if (goals.isError) {
    return <PageError message={errorMessage(goals.error)} onRetry={() => void goals.refetch()} />
  }
  const goal = goals.data.find((item) => item.id === goalId)
  if (!goal) {
    return (
      <Card className="items-start">
        <p className="m-0 font-bold">Esta meta ya no existe en este espacio</p>
        <Link to="/ahorros" className="font-extrabold text-accent">
          Volver a Ahorros
        </Link>
      </Card>
    )
  }

  const target = targetText(goal)
  // Con cuenta ligada, el dinero se mueve de verdad (transferencias); sin ella, se aparta.
  const linked = Boolean(goal.account_id)
  // Finan-037: si la cuenta financia varias metas, se muestra el reparto.
  const linkedAccount = accounts.data?.find((account) => account.id === goal.account_id)
  const siblings = allocations.data?.filter((x) => x.account_id === goal.account_id) ?? []
  const inAccount = goal.saved - (members.data ?? []).reduce((sum, m) => sum + m.saved, 0)

  return (
    <>
      <Link to="/ahorros" className="text-sm font-bold text-accent">
        ‹ Ahorros
      </Link>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="m-0 min-w-0 font-display text-3xl font-bold tracking-tight break-words">
          {goal.name}
        </h1>
        <Button variant="secondary" onClick={() => setDialog('edit')}>
          Editar meta
        </Button>
      </header>

      <Card tone="accent">
        <span className="text-sm font-bold opacity-85">
          {target ? `Llevas de ${target}` : 'Llevas ahorrado'}
        </span>
        <Amount value={goal.saved} className="font-display text-4xl font-bold" />
        {goal.target_date && (
          <span className="text-sm opacity-85">
            Fecha meta: {fullDateLabel(goal.target_date)}
            {goal.months_left !== null &&
              (goal.months_left === 0
                ? ' · es este mes'
                : ` · faltan ${goal.months_left === 1 ? '1 mes' : `${goal.months_left} meses`}`)}
          </span>
        )}
        {goal.target_clp !== null && (
          <ProgressBar
            label={goal.name}
            spent={goal.saved}
            budget={goal.target_clp}
            tone="onAccent"
          />
        )}
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            className="bg-surface text-accent-strong"
            onClick={() => setDialog('add')}
          >
            {linked ? 'Depositar' : 'Apartar'}
          </Button>
          <Button variant="ghost" className="text-surface" onClick={() => setDialog('use')}>
            {linked ? 'Retirar' : 'Usar'}
          </Button>
          <Button
            variant="ghost"
            className="ml-auto px-3 text-surface"
            aria-label={linked ? '¿Cómo avanza esta meta?' : '¿Qué son Apartar y Usar?'}
            onClick={() => setDialog('help')}
          >
            <Icon name="info" size={22} />
          </Button>
        </div>
      </Card>

      {linkedAccount && siblings.length > 1 && (
        <Card className="flex-row items-center gap-3">
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-sm font-bold">
              {linkedAccount.name} financia {siblings.length} metas
            </span>
            <span className="text-[13px] text-muted">
              Esta meta tiene {formatMoney(goal.saved, 'CLP')} de los{' '}
              {formatMoney(linkedAccount.balance, 'CLP')} de la cuenta.
            </span>
          </span>
          <Button variant="secondary" className="shrink-0" onClick={() => setDialog('split')}>
            Repartir
          </Button>
        </Card>
      )}

      <Card as="section" aria-labelledby="projection-title">
        <h2 id="projection-title" className="m-0 text-base font-extrabold">
          Proyección
        </h2>
        {projectionLines(goal, shared).map((line) => (
          <p key={line} className="m-0 text-sm">
            {line}
          </p>
        ))}
        {projectionLines(goal, shared).length === 0 && (
          <p className="m-0 text-sm text-muted">
            Con un monto mensual o un par de meses de historia te mostramos tu ritmo.
          </p>
        )}
      </Card>

      <Card as="section" aria-labelledby="split-title">
        <h2 id="split-title" className="m-0 text-base font-extrabold">
          De dónde sale
        </h2>
        <ul className="m-0 flex list-none flex-col p-0">
          {goal.account_name && (
            <li className="flex justify-between gap-3 border-t border-line py-2 first:border-t-0">
              <span>En {goal.account_name}</span>
              <Amount value={inAccount} className="font-bold" />
            </li>
          )}
          {members.data?.map((member) => (
            <li
              key={member.user_id}
              className="flex justify-between gap-3 border-t border-line py-2 first:border-t-0"
            >
              <span>Apartado por {member.display_name?.split(' ')[0] ?? 'alguien'}</span>
              <Amount value={member.saved} className="font-bold" />
            </li>
          ))}
          {!goal.account_name && members.data?.length === 0 && (
            <li className="text-sm text-muted">Aún no hay nada apartado.</li>
          )}
        </ul>
      </Card>

      <Card as="section" aria-labelledby="contributions-title">
        <h2 id="contributions-title" className="m-0 text-base font-extrabold">
          Apartados y usos
        </h2>
        {contributions.isPending && <PageLoading />}
        {removeContribution.error && (
          <p role="alert" className="m-0 text-sm text-over">
            {errorMessage(removeContribution.error)}
          </p>
        )}
        {contributions.data?.length === 0 && (
          <p className="m-0 text-sm text-muted">Sin movimientos todavía.</p>
        )}
        <ul className="m-0 flex list-none flex-col p-0">
          {contributions.data?.map((item) => (
            <li
              key={item.id}
              className="flex items-center gap-3 border-t border-line py-2.5 first:border-t-0"
            >
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-bold">
                  {item.amount > 0 ? 'Apartado' : 'Usado'}
                  {shared && item.user_name ? ` por ${item.user_name.split(' ')[0]}` : ''}
                </span>
                <span className="truncate text-[13px] text-muted">
                  {[dayLabel(item.date), item.account_name, item.notes].filter(Boolean).join(' · ')}
                </span>
              </span>
              <span className={cn('font-extrabold tabular-nums', item.amount > 0 && 'text-accent')}>
                {item.amount > 0 ? '+' : '−'}
                {formatMoney(Math.abs(item.amount), 'CLP')}
              </span>
              {item.is_mine && (
                <Button
                  variant="ghost"
                  aria-label="Eliminar"
                  disabled={removeContribution.isPending}
                  onClick={() => removeContribution.mutate(item.id)}
                >
                  ×
                </Button>
              )}
            </li>
          ))}
        </ul>
      </Card>

      {dialog === 'help' && (
        <ContributionHelp
          shared={shared}
          accountName={goal.account_name}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === 'split' && linkedAccount && (
        <AllocationDialog
          account={linkedAccount}
          goals={siblings}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === 'edit' && (
        <GoalDialog spaceId={space.id} goal={goal} onClose={() => setDialog(null)} />
      )}
      {(dialog === 'add' || dialog === 'use') && goal.account_id && (
        <DepositDialog
          goal={{ ...goal, account_id: goal.account_id }}
          spaceId={space.id}
          mode={dialog === 'add' ? 'in' : 'out'}
          onClose={() => setDialog(null)}
        />
      )}
      {(dialog === 'add' || dialog === 'use') && !goal.account_id && (
        <ContributionDialog
          goal={goal}
          spaceId={space.id}
          mode={dialog}
          onClose={() => setDialog(null)}
        />
      )}
    </>
  )
}
