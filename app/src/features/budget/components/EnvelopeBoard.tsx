import {
  closestCorners,
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Amount } from '@/components/ui/Amount'
import { CategoryIcon } from '@/components/ui/CategoryIcon'
import { cn } from '@/lib/cn'
import { envelopeTone } from '@/lib/envelope-tone'
import { useReorderEnvelopes, type BudgetLine, type EnvelopeGroup } from '../api'
import { markDragEnd } from '../drag-guard'

/**
 * Mantener apretado (dedo o mouse) para tomar un sobre; antes de eso, tocar abre el sobre y
 * deslizar hace scroll. La tolerancia deja que el dedo tiemble un poco sin cancelar.
 */
const LONG_PRESS = { delay: 300, tolerance: 8 }
const GROUP = 'group:'

type Layout = Record<string, string[]>

/**
 * Presupuesto ordenable (Finan-036): sin modo ni botón, se mantiene apretado un sobre y se arrastra
 * dentro de su grupo o a otro. Al soltar se guarda el orden de los grupos que cambiaron.
 * `children` dibuja cada grupo con sus sobres en el orden actual (también mientras se arrastra).
 */
export function EnvelopeBoard({
  spaceId,
  month,
  groups,
  lines,
  children,
}: {
  spaceId: string
  month: string
  groups: EnvelopeGroup[]
  lines: BudgetLine[]
  children: (group: EnvelopeGroup, lines: BudgetLine[]) => ReactNode
}) {
  const reorder = useReorderEnvelopes(spaceId, month)
  const base = useMemo<Layout>(
    () =>
      Object.fromEntries(
        groups.map((group) => [
          group.id,
          lines.filter((line) => line.group_id === group.id).map((line) => line.envelope_id),
        ]),
      ),
    [groups, lines],
  )
  const byId = useMemo(() => new Map(lines.map((line) => [line.envelope_id, line])), [lines])
  const [layout, setLayout] = useState<Layout | null>(null)
  const [activeId, setActiveId] = useState<string | null>(null)
  const dragging = useRef(false)
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: LONG_PRESS }),
    useSensor(TouchSensor, { activationConstraint: LONG_PRESS }),
  )

  // Lo soltado se mantiene hasta que llega el presupuesto con el nuevo orden (sin "salto").
  useEffect(() => {
    if (!dragging.current) setLayout(null)
  }, [lines])

  const current = layout ?? base
  const containerOf = (id: string, of: Layout) =>
    id.startsWith(GROUP)
      ? id.slice(GROUP.length)
      : Object.keys(of).find((group) => of[group]?.includes(id))

  const onDragStart = ({ active }: DragStartEvent) => {
    dragging.current = true
    setActiveId(String(active.id))
    setLayout(base)
  }

  // Al pasar sobre otro grupo, el sobre se mueve ahí (para ver dónde va a quedar).
  const onDragOver = ({ active, over }: DragOverEvent) => {
    if (!over) return
    setLayout((prev) => {
      const now = prev ?? base
      const from = containerOf(String(active.id), now)
      const to = containerOf(String(over.id), now)
      if (!from || !to || from === to) return now
      const target = [...(now[to] ?? [])]
      const at = String(over.id).startsWith(GROUP) ? target.length : target.indexOf(String(over.id))
      target.splice(at < 0 ? target.length : at, 0, String(active.id))
      return {
        ...now,
        [from]: (now[from] ?? []).filter((id) => id !== active.id),
        [to]: target,
      }
    })
  }

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    dragging.current = false
    markDragEnd()
    let next = layout ?? base
    if (over) {
      const group = containerOf(String(active.id), next)
      if (
        group &&
        group === containerOf(String(over.id), next) &&
        !String(over.id).startsWith(GROUP)
      ) {
        const items = next[group] ?? []
        const from = items.indexOf(String(active.id))
        const to = items.indexOf(String(over.id))
        if (from !== to) next = { ...next, [group]: arrayMove(items, from, to) }
      }
    }
    const changed = groups
      .filter((group) => (next[group.id] ?? []).join() !== (base[group.id] ?? []).join())
      // Primero el grupo que recibe (tiene más sobres que antes), después el que entrega.
      .sort(
        (a, b) =>
          (next[b.id]?.length ?? 0) -
          (base[b.id]?.length ?? 0) -
          ((next[a.id]?.length ?? 0) - (base[a.id]?.length ?? 0)),
      )
    setActiveId(null)
    if (changed.length === 0) return setLayout(null)
    setLayout(next)
    reorder.mutate(
      changed.map((group) => ({ groupId: group.id, envelopeIds: next[group.id] ?? [] })),
    )
  }

  const active = activeId ? byId.get(activeId) : undefined

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDragCancel={() => {
        dragging.current = false
        setActiveId(null)
        setLayout(null)
      }}
    >
      {groups.map((group) =>
        children(
          group,
          (current[group.id] ?? []).flatMap((id) => byId.get(id) ?? []),
        ),
      )}
      <DragOverlay>{active ? <LiftedEnvelope line={active} /> : null}</DragOverlay>
      {reorder.error && (
        <p role="alert" className="m-0 rounded-tile bg-warn-soft p-3 text-sm text-warn-ink">
          No pudimos guardar el orden. Inténtalo de nuevo.
        </p>
      )}
    </DndContext>
  )
}

/** Lista de sobres de un grupo; también recibe sobres soltados aunque esté vacía. */
export function SortableGroup({
  groupId,
  ids,
  children,
}: {
  groupId: string
  ids: string[]
  children: ReactNode
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `${GROUP}${groupId}` })
  return (
    <SortableContext items={ids} strategy={verticalListSortingStrategy}>
      <ul
        ref={setNodeRef}
        className={cn(
          'm-0 flex min-h-10 list-none flex-col rounded-tile p-0 transition-colors',
          isOver && ids.length === 0 && 'bg-accent-soft',
        )}
      >
        {children}
      </ul>
    </SortableContext>
  )
}

/** Fila arrastrable: toda la fila es la manilla (mantener apretado). */
export function SortableEnvelope({ id, children }: { id: string; children: ReactNode }) {
  const { setNodeRef, listeners, transform, transition, isDragging } = useSortable({ id })
  return (
    <li
      ref={setNodeRef}
      {...listeners}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        'flex touch-manipulation items-center gap-3 border-t border-line select-none first:border-t-0 [-webkit-touch-callout:none]',
        isDragging && 'opacity-30',
      )}
    >
      {children}
    </li>
  )
}

/** El sobre "levantado" que sigue al dedo mientras se arrastra. */
function LiftedEnvelope({ line }: { line: BudgetLine }) {
  return (
    <div className="flex cursor-grabbing items-center gap-2 rounded-tile bg-surface px-3 py-3 shadow-[0_14px_32px_-10px_rgb(27_21_48/0.45)] ring-2 ring-accent">
      <CategoryIcon label={line.name} tone={envelopeTone(line.envelope_id)} size="sm" />
      <span className="min-w-0 flex-1 truncate font-bold">{line.name}</span>
      <Amount value={line.budgeted} className="shrink-0 font-extrabold" />
    </div>
  )
}
