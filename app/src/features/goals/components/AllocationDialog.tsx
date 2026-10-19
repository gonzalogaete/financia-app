import { useState } from 'react'
import { Amount } from '@/components/ui/Amount'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { MoneyInput } from '@/components/ui/MoneyInput'
import type { Account } from '@/features/accounts/api'
import { errorMessage } from '@/lib/api-error'
import { cn } from '@/lib/cn'
import { formatMoney } from '@/lib/money'
import { useAllocateAccount, type GoalAllocation } from '../api'

/**
 * Repartir el saldo de una cuenta entre sus metas (Finan-037): cuánto es de cada una y cuál
 * recibe el resto. Lo asignado no puede pasar del saldo.
 */
export function AllocationDialog({
  account,
  goals,
  onClose,
}: {
  account: Account
  goals: GoalAllocation[]
  onClose: () => void
}) {
  const save = useAllocateAccount()
  const [remainderId, setRemainderId] = useState(
    goals.find((goal) => goal.takes_remainder)?.goal_id ?? '',
  )
  const [amounts, setAmounts] = useState<Record<string, number | null>>(() =>
    Object.fromEntries(goals.map((goal) => [goal.goal_id, goal.allocated])),
  )

  const balance = account.balance
  const assigned = goals
    .filter((goal) => goal.goal_id !== remainderId)
    .reduce((sum, goal) => sum + (amounts[goal.goal_id] ?? 0), 0)
  const rest = balance - assigned
  const over = rest < 0

  return (
    <Dialog title={`Repartir ${account.name}`} onClose={onClose}>
      <form
        className="flex flex-col gap-4"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          if (over) return
          save.mutate(
            {
              accountId: account.id,
              remainderGoalId: remainderId || null,
              allocations: Object.fromEntries(
                goals
                  .filter((goal) => goal.goal_id !== remainderId)
                  .map((goal) => [goal.goal_id, amounts[goal.goal_id] ?? 0]),
              ),
            },
            { onSuccess: onClose },
          )
        }}
      >
        <p className="m-0 flex items-baseline justify-between gap-3 text-sm">
          <span className="text-muted">Saldo de la cuenta</span>
          <Amount value={balance} className="text-lg font-extrabold" />
        </p>

        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {goals.map((goal) => {
            const isRemainder = goal.goal_id === remainderId
            return (
              <li
                key={goal.goal_id}
                className="flex flex-col gap-2 rounded-tile border border-line p-3"
              >
                <span className="min-w-0 font-bold break-words">{goal.goal_name}</span>
                {isRemainder ? (
                  <span className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="text-muted">Recibe el resto</span>
                    <Amount value={Math.max(rest, 0)} className="font-extrabold" />
                  </span>
                ) : (
                  <MoneyInput
                    aria-label={`Asignado a ${goal.goal_name}`}
                    value={amounts[goal.goal_id] ?? null}
                    onChange={(value) => setAmounts((prev) => ({ ...prev, [goal.goal_id]: value }))}
                    currency="CLP"
                    allowNegative={false}
                    placeholder="$0"
                  />
                )}
                <label className="flex items-center gap-2 text-[13px] font-bold text-muted">
                  <input
                    type="radio"
                    name="remainder"
                    className="size-4 accent-(--color-accent)"
                    checked={isRemainder}
                    onChange={() => setRemainderId(goal.goal_id)}
                  />
                  Que reciba lo que no asigne
                </label>
              </li>
            )
          })}
        </ul>
        <label className="flex items-center gap-2 text-[13px] font-bold text-muted">
          <input
            type="radio"
            name="remainder"
            className="size-4 accent-(--color-accent)"
            checked={remainderId === ''}
            onChange={() => setRemainderId('')}
          />
          Ninguna: lo que sobre queda sin asignar
        </label>

        <p
          role={over ? 'alert' : undefined}
          className={cn(
            'm-0 rounded-tile p-3 text-sm font-bold',
            over ? 'bg-warn-soft text-warn-ink' : 'bg-accent-soft text-accent-strong',
          )}
        >
          {over
            ? `Asignaste ${formatMoney(-rest, 'CLP')} más de lo que hay en la cuenta.`
            : remainderId
              ? 'Todo el saldo queda repartido.'
              : `Sin asignar: ${formatMoney(rest, 'CLP')}`}
        </p>
        {save.error && (
          <p role="alert" className="m-0 rounded-tile bg-warn-soft p-3 text-sm text-warn-ink">
            {errorMessage(save.error)}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={save.isPending || over}>
            {save.isPending ? 'Guardando…' : 'Guardar reparto'}
          </Button>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
