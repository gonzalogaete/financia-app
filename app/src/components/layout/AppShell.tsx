import { Link, Outlet } from '@tanstack/react-router'
import { Avatar } from '@/components/ui/Avatar'
import { Icon, type IconName } from '@/components/ui/Icon'
import { useCurrentHousehold, useMe } from '@/features/household/api'
import { roleLabel } from '@/features/household/labels'
import { Logo } from './Logo'

type AppPath = '/' | '/movimientos' | '/presupuesto' | '/metas' | '/cuentas' | '/ajustes'

interface NavItem {
  to: AppPath
  label: string
  icon: IconName
}

const MAIN_ITEMS: NavItem[] = [
  { to: '/', label: 'Inicio', icon: 'home' },
  { to: '/movimientos', label: 'Movimientos', icon: 'list' },
  { to: '/presupuesto', label: 'Presupuesto', icon: 'wallet' },
  { to: '/metas', label: 'Metas', icon: 'target' },
]

const SIDEBAR_ITEMS: NavItem[] = [
  ...MAIN_ITEMS,
  { to: '/cuentas', label: 'Cuentas', icon: 'bank' },
  { to: '/ajustes', label: 'Ajustes', icon: 'settings' },
]

/**
 * Armazón de la app (maqueta v1): barra lateral en escritorio (≥ 1024 px) y barra inferior con el
 * botón "+" en el celular. Las dos usan la misma etiqueta porque solo una es visible a la vez.
 */
export function AppShell() {
  return (
    <div className="min-h-dvh lg:flex">
      <Sidebar />
      <main className="min-w-0 flex-1 pb-32 lg:pb-10">
        <div className="mx-auto flex max-w-310 flex-col gap-5 px-5 py-6 lg:px-8 lg:py-7">
          <Outlet />
        </div>
      </main>
      <BottomNav />
    </div>
  )
}

function Sidebar() {
  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-6 border-r border-line bg-surface px-4.5 py-7 lg:flex">
      <Logo className="px-2" />
      <nav aria-label="Navegación principal" className="flex flex-col gap-1">
        {SIDEBAR_ITEMS.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            activeOptions={{ exact: item.to === '/' }}
            className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-bold text-muted no-underline transition-colors hover:bg-bg focus-visible:outline-2 focus-visible:outline-accent"
            activeProps={{ className: 'bg-accent-soft font-extrabold text-accent-strong' }}
          >
            <Icon name={item.icon} />
            {item.label}
          </Link>
        ))}
      </nav>
      <HouseholdCard />
    </aside>
  )
}

function HouseholdCard() {
  const { household } = useCurrentHousehold()
  const me = useMe()
  if (!household) return null
  const name = me.data?.display_name || me.data?.email || household.name
  const members = household.member_count === 1 ? '1 miembro' : `${household.member_count} miembros`

  return (
    <div className="mt-auto flex items-center gap-2.5 rounded-2xl bg-bg p-3">
      <Avatar name={name} src={me.data?.avatar_url} size={30} />
      <div className="flex min-w-0 flex-col">
        <span className="truncate text-[13px] font-extrabold">{household.name}</span>
        <span className="text-[11px] text-muted">
          {roleLabel(household.role)} · {members}
        </span>
      </div>
    </div>
  )
}

function BottomNav() {
  return (
    <nav
      aria-label="Navegación principal"
      className="fixed inset-x-0 bottom-0 z-10 flex items-center justify-between border-t border-line bg-surface px-3.5 pt-2.5 pb-[max(env(safe-area-inset-bottom),14px)] lg:hidden"
    >
      {MAIN_ITEMS.slice(0, 2).map((item) => (
        <BottomItem key={item.to} item={item} />
      ))}
      <Link
        to="/agregar"
        aria-label="Agregar gasto"
        className="-mt-6.5 flex size-14.5 items-center justify-center rounded-[20px] bg-accent text-surface transition-colors hover:bg-accent-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <Icon name="plus" size={28} strokeWidth={2.4} />
      </Link>
      {MAIN_ITEMS.slice(2).map((item) => (
        <BottomItem key={item.to} item={item} />
      ))}
    </nav>
  )
}

function BottomItem({ item }: { item: NavItem }) {
  return (
    <Link
      to={item.to}
      activeOptions={{ exact: item.to === '/' }}
      className="flex min-h-11 min-w-15 flex-col items-center gap-0.75 text-[11px] font-bold text-muted no-underline focus-visible:outline-2 focus-visible:outline-accent"
      activeProps={{ className: 'font-extrabold text-accent' }}
    >
      <Icon name={item.icon} size={24} />
      {item.label}
    </Link>
  )
}
