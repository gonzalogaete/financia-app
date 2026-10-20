import {
  closestCenter,
  closestCorners,
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  useDroppable,
  useSensor,
  useSensors,
  type CollisionDetection,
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
import { useReorderEnvelopes, useReorderGroups, type BudgetLine, type EnvelopeGroup } from '../api'
import { markDragEnd } from '../drag-guard'
import { GroupHandleContext } from '../group-handle'

/**
 * Mantener apretado (dedo o mouse) para tomar un sobre; antes de eso, tocar abre el sobre y
 * deslizar hace scroll. La tolerancia deja que el dedo tiemble un poco sin cancelar.
 */
const LONG_PRESS = { delay: 300, tolerance: 8 }
const GROUP = 'group:'
/** Id de la tarjeta de un grupo al arrastrarla (el grupo como lugar donde soltar sobres es GROUP). */
const CARD = 'card:'

/** Un sobre solo cae en sobres o grupos; una tarjeta de grupo, solo entre tarjetas. */
const collision: CollisionDetection = (args) => {
  const card = String(args.active.id).startsWith(CARD)
  const droppableContainers = args.droppableContainers.filter(
    (target) => String(target.id).startsWith(CARD) === card,
  )
  return (card ? closestCenter : closestCorners)({ ...args, droppableContainers })
}

type Layout = Record<string, string[]>

/**
 * Presupuesto ordenable (Finan-036): sin modo ni botón, se mantiene apretado un sobre y se arrastra
 * dentro de su grupo o a otro; o el título de un grupo (`useGroupHandle`) para mover el grupo.
 * Al soltar se guarda el orden. `children` dibuja cada grupo con sus sobres en el orden actual
 * (también mientras se arrastra).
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
  const reorderGroups = useReorderGroups(spaceId)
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
  const groupById = useMemo(() => new Map(groups.map((group) => [group.id, group])), [groups])
  const [layout, setLayout] = useState<Layout | null>(null)
  const [groupOrder, setGroupOrder] = useState<string[] | null>(null)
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
  useEffect(() => {
    if (!dragging.current) setGroupOrder(null)
  }, [groups])

  const current = layout ?? base
  const order = groupOrder ?? groups.map((group) => group.id)
  const containerOf = (id: string, of: Layout) =>
    id.startsWith(GROUP)
      ? id.slice(GROUP.length)
      : Object.keys(of).find((group) => of[group]?.includes(id))

  const onDragStart = ({ active }: DragStartEvent) => {
    dragging.current = true
    setActiveId(String(active.id))
    if (!String(active.id).startsWith(CARD)) setLayout(base)
  }

  // Al pasar sobre otro grupo, el sobre se mueve ahí (para ver dónde va a quedar).
  const onDragOver = ({ active, over }: DragOverEvent) => {
    if (!over || String(active.id).startsWith(CARD)) return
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

  const dropGroup = (activeCard: string, overCard: string | null) => {
    const from = order.indexOf(activeCard.slice(CARD.length))
    const to = overCard ? order.indexOf(overCard.slice(CARD.length)) : -1
    if (from < 0 || to < 0 || from === to) return
    const next = arrayMove(order, from, to)
    setGroupOrder(next)
    reorderGroups.mutate(next)
  }

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    dragging.current = false
    markDragEnd()
    setActiveId(null)
    if (String(active.id).startsWith(CARD)) {
      return dropGroup(String(active.id), over ? String(over.id) : null)
    }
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
    if (changed.length === 0) return setLayout(null)
    setLayout(next)
    reorder.mutate(
      changed.map((group) => ({ groupId: group.id, envelopeIds: next[group.id] ?? [] })),
    )
  }

  const active = activeId ? byId.get(activeId) : undefined
  const activeGroup = activeId?.startsWith(CARD)
    ? groupById.get(activeId.slice(CARD.length))
    : undefined

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collision}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDragCancel={() => {
        dragging.current = false
        setActiveId(null)
        setLayout(null)
      }}
    >
      <SortableContext
        items={order.map((id) => `${CARD}${id}`)}
        strategy={verticalListSortingStrategy}
      >
        {order.flatMap((id) => {
          const group = groupById.get(id)
          if (!group) return []
          const groupLines = (current[id] ?? []).flatMap((lineId) => byId.get(lineId) ?? [])
          return (
            <SortableCard key={id} id={id}>
              {children(group, groupLines)}
            </SortableCard>
          )
        })}
      </SortableContext>
      <DragOverlay>
        {active ? (
          <LiftedEnvelope line={active} />
        ) : activeGroup ? (
          <LiftedGroup group={activeGroup} />
        ) : null}
      </DragOverlay>
      {(reorder.error ?? reorderGroups.error) && (
        <p role="alert" className="m-0 rounded-tile bg-warn-soft p-3 text-sm text-warn-ink">
          No pudimos guardar el orden. Inténtalo de nuevo.
        </p>
      )}
    </DndContext>
  )
}

/** Tarjeta de un grupo que se puede mover; la manilla la pone quien la dibuja (`useGroupHandle`). */
function SortableCard({ id, children }: { id: string; children: ReactNode }) {
  const { setNodeRef, setActivatorNodeRef, listeners, transform, transition, isDragging } =
    useSortable({ id: `${CARD}${id}` })
  const handle = useMemo(
    () => ({ listeners, setActivatorNodeRef }),
    [listeners, setActivatorNodeRef],
  )
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(isDragging && 'opacity-30')}
    >
      <GroupHandleContext value={handle}>{children}</GroupHandleContext>
    </div>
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

/** El grupo "levantado": solo su nombre, para ver bien dónde cae. */
function LiftedGroup({ group }: { group: EnvelopeGroup }) {
  return (
    <div className="flex cursor-grabbing items-center gap-2 rounded-card bg-surface p-4 shadow-[0_14px_32px_-10px_rgb(27_21_48/0.45)] ring-2 ring-accent">
      <span className="min-w-0 flex-1 truncate font-extrabold">{group.name}</span>
      <span className="shrink-0 text-[13px] text-muted">
        {group.envelope_count === 1 ? '1 sobre' : `${group.envelope_count} sobres`}
      </span>
    </div>
  )
}
