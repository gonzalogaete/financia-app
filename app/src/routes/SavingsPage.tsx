import { useState } from 'react'
import { PageError, PageLoading } from '@/components/layout/PageStatus'
import { Amount } from '@/components/ui/Amount'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Icon } from '@/components/ui/Icon'
import { useGoals } from '@/features/goals/api'
import { GoalCard } from '@/features/goals/components/GoalCard'
import { GoalDialog } from '@/features/goals/components/GoalDialog'
import { PageTitle } from '@/features/help/components/PageTitle'
import { useActiveSpace } from '@/features/space/active-space'
import { errorMessage } from '@/lib/api-error'

/** Ahorros: metas del espacio con lo que llevas y cuándo llegas. */
export function SavingsPage() {
  const { space } = useActiveSpace()
  const goals = useGoals(space.id)
  const [creating, setCreating] = useState(false)
  const shared = space.kind === 'shared'

  if (goals.isPending) return <PageLoading />
  if (goals.isError) {
    return <PageError message={errorMessage(goals.error)} onRetry={() => void goals.refetch()} />
  }
  const total = goals.data.reduce((sum, goal) => sum + goal.saved, 0)

  return (
    <>
      <header className="flex items-center justify-between gap-3">
        <PageTitle topic="savings">Ahorros</PageTitle>
        <Button className="shrink-0 whitespace-nowrap" onClick={() => setCreating(true)}>
          <Icon name="plus" size={18} />
          Nueva meta
        </Button>
      </header>

      <Card tone="accent">
        <span className="text-sm font-bold opacity-85">
          {shared ? 'Ahorrado entre todos' : 'Ahorrado en tus metas'}
        </span>
        <Amount value={total} className="font-display text-4xl font-bold" />
      </Card>

      {goals.data.length === 0 ? (
        <Card className="items-start">
          <p className="m-0 font-bold">Aún no tienes metas</p>
          <p className="m-0 text-sm text-muted">
            {shared
              ? 'Una meta del Hogar, como un viaje juntos, suma lo que aparta cada uno.'
              : 'Puede ser el pie de un depto en UF, un fondo en Fintual o un viaje. Te decimos en cuánto tiempo llegas.'}
          </p>
        </Card>
      ) : (
        goals.data.map((goal) => <GoalCard key={goal.id} goal={goal} shared={shared} />)
      )}

      {creating && <GoalDialog spaceId={space.id} onClose={() => setCreating(false)} />}
    </>
  )
}
