import { Link, Outlet, useRouterState } from '@tanstack/react-router'
import { Avatar } from '@/components/ui/Avatar'
import { Icon, type IconName } from '@/components/ui/Icon'
import { useMe } from '@/features/household/api'
import { firstName, membersLabel } from '@/features/household/labels'
import { ActiveSpaceProvider } from '@/features/space/ActiveSpaceProvider'
import { useActiveSpace } from '@/features/space/active-space'
import { Logo } from './Logo'
import { SpaceSwitcher } from './SpaceSwitcher'

type AppPath =
  '/' | '/movimientos' | '/presupuesto' | '/ahorros' | '/aportes' | '/cuentas' | '/ajustes'

interface NavItem {
  to: AppPath
  label: string
  icon: IconName
}

const MAIN_ITEMS: NavItem[] = [
  { to: '/', label: 'Inicio', icon: 'home' },
  { to: '/movimientos', label: 'Movimientos', icon: 'list' },
  { to: '/presupuesto', label: 'Presupuesto', icon: 'wallet' },
  { to: '/ahorros', label: 'Ahorros', icon: 'target' },
]

const SIDEBAR_ITEMS: NavItem[] = [
  ...MAIN_ITEMS,
  { to: '/cuentas', label: 'Cuentas', icon: 'bank' },
  { to: '/ajustes', label: 'Ajustes', icon: 'settings' },
]

/** Aportes solo aparece si el usuario pertenece a un Hogar. */
const CONTRIBUTIONS_ITEM: NavItem = { to: '/aportes', label: 'Aportes al hogar', icon: 'home' }

/**
 * Armazón de la app (maqueta v1): barra lateral en escritorio (≥ 1024 px) y barra inferior con el
 * botón "+" en el celular. Las dos usan la misma etiqueta porque solo una es visible a la vez.
 * El selector Personal | Hogar va en la barra lateral (escritorio) o arriba del contenido (celular).
 */
export function AppShell() {
  return (
    <ActiveSpaceProvider>
      <Shell />
    </ActiveSpaceProvider>
  )
}

function Shell() {
  return (
    <div className="min-h-dvh lg:flex">
      <Sidebar />
      <main className="min-w-0 flex-1 pb-32 lg:pb-10">
        <div className="mx-auto flex max-w-310 flex-col gap-5 px-5 py-6 lg:px-8 lg:py-7">
          {/* En el celular: selector de espacio y, a la derecha, el perfil. */}
          <div className="flex items-center gap-3 lg:hidden">
            <SpaceSwitcher className="flex-1" />
            <ProfileButton />
          </div>
          <Outlet />
        </div>
      </main>
      <BottomNav />
    </div>
  )
}

function Sidebar() {
  const { spaces } = useActiveSpace()
  const hasHousehold = spaces.some((space) => space.kind === 'shared')
  // Aportes va después de Ahorros, solo si hay Hogar.
  const items = hasHousehold
    ? [...SIDEBAR_ITEMS.slice(0, 4), CONTRIBUTIONS_ITEM, ...SIDEBAR_ITEMS.slice(4)]
    : SIDEBAR_ITEMS
  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-6 border-r border-line bg-surface px-4.5 py-7 lg:flex">
      <Logo className="px-2" />
      <SpaceSwitcher />
      <QuickAddButton />
      <nav aria-label="Navegación principal" className="flex flex-col gap-1">
        {items.map((item) => (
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
      <SpaceCard />
    </aside>
  )
}

/** Botón de perfil (celular): el avatar abre Ajustes, donde están el perfil y cerrar sesión. */
function ProfileButton() {
  const me = useMe()
  return (
    <Link
      to="/ajustes"
      aria-label="Perfil y ajustes"
      className="ml-auto flex size-11 shrink-0 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <Avatar
        name={me.data?.display_name || me.data?.email || ''}
        src={me.data?.avatar_url}
        size={40}
      />
    </Link>
  )
}

/** Tarjeta del espacio activo ("Personal · Gonzalo" o "Nuestro hogar · 2 miembros"); abre el perfil. */
function SpaceCard() {
  const { space } = useActiveSpace()
  const me = useMe()
  const personal = space.kind === 'personal'
  const userName = me.data?.display_name || me.data?.email || ''
  const title = personal ? 'Personal' : space.name
  const detail = personal ? firstName(userName) : membersLabel(space.member_count)

  return (
    <Link
      to="/ajustes"
      aria-label="Perfil y ajustes"
      className="mt-auto flex items-center gap-2.5 rounded-2xl bg-bg p-3 text-ink no-underline hover:bg-accent-soft focus-visible:outline-2 focus-visible:outline-accent"
    >
      <Avatar
        name={personal ? userName || title : space.name}
        src={personal ? me.data?.avatar_url : null}
        size={30}
      />
      <div className="flex min-w-0 flex-col">
        <span className="truncate text-[13px] font-extrabold">{title}</span>
        {detail && <span className="truncate text-[11px] text-muted">{detail}</span>}
      </div>
    </Link>
  )
}

/**
 * Sobre o cuenta desde donde se abre el registro rápido: el detalle de un sobre o los filtros de
 * Movimientos. Así el formulario llega con esa categoría ya elegida.
 */
function useQuickAddSearch(): { sobre?: string; cuenta?: string } {
  const location = useRouterState({ select: (state) => state.location })
  const envelope = /^\/presupuesto\/([0-9a-f-]{36})$/i.exec(location.pathname)?.[1]
  if (envelope) return { sobre: envelope }
  if (location.pathname === '/movimientos') {
    const search = location.search as { sobre?: string; cuenta?: string }
    return { sobre: search.sobre, cuenta: search.cuenta }
  }
  return {}
}

/** Registrar un movimiento desde el escritorio (en el celular está el "+" de la barra inferior). */
function QuickAddButton() {
  const quickAdd = useQuickAddSearch()
  return (
    <Link
      to="/agregar"
      search={quickAdd}
      className="flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-accent px-4 text-sm font-extrabold text-surface no-underline transition-colors hover:bg-accent-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <Icon name="plus" size={18} strokeWidth={2.4} />
      Registrar movimiento
    </Link>
  )
}

function BottomNav() {
  const quickAdd = useQuickAddSearch()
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
        search={quickAdd}
        aria-label="Registrar movimiento"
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
