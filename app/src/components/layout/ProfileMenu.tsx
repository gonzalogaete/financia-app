import { Link } from '@tanstack/react-router'
import { useEffect, useId, useRef, useState } from 'react'
import { Avatar } from '@/components/ui/Avatar'
import { Icon, type IconName } from '@/components/ui/Icon'
import { useSignOut } from '@/features/auth/api'
import { useMe } from '@/features/household/api'
import { useActiveSpace } from '@/features/space/active-space'
import { cn } from '@/lib/cn'
import { ThemeToggle } from './ThemeToggle'

type MenuPath = '/ajustes' | '/cuentas' | '/aportes'

/**
 * Menú del avatar (celular): perfil y ajustes, cuentas, aportes (si hay Hogar) y cerrar sesión.
 * Es un desplegable de enlaces: se cierra al elegir, con Escape o tocando fuera.
 */
export function ProfileMenu() {
  const me = useMe()
  const { spaces } = useActiveSpace()
  const signOut = useSignOut()
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const menuId = useId()
  const name = me.data?.display_name || me.data?.email || ''
  const hasHousehold = spaces.some((space) => space.kind === 'shared')

  useEffect(() => {
    if (!open) return
    const onPointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
        button.current?.focus()
      }
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const items: { to: MenuPath; label: string; icon: IconName }[] = [
    { to: '/ajustes', label: 'Mi perfil y ajustes', icon: 'settings' },
    { to: '/cuentas', label: 'Cuentas', icon: 'bank' },
    ...(hasHousehold
      ? [{ to: '/aportes' as const, label: 'Aportes al hogar', icon: 'home' as const }]
      : []),
  ]

  return (
    <div ref={root} className="relative ml-auto shrink-0">
      <button
        ref={button}
        type="button"
        aria-label="Menú del perfil"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
        className="flex size-11 cursor-pointer items-center justify-center rounded-full bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <Avatar name={name} src={me.data?.avatar_url} size={40} />
      </button>

      {open && (
        <nav
          id={menuId}
          aria-label="Menú del perfil"
          className="absolute right-0 top-13 z-30 flex w-64 flex-col rounded-card border border-line bg-surface p-2 shadow-[0_16px_40px_-12px_rgb(27_21_48/0.35)]"
        >
          <div className="flex items-center gap-3 border-b border-line px-2 pt-1 pb-3">
            <Avatar name={name} src={me.data?.avatar_url} size={36} />
            <span className="flex min-w-0 flex-col">
              <span className="truncate font-extrabold">
                {me.data?.display_name || 'Tu perfil'}
              </span>
              {me.data?.email && (
                <span className="truncate text-[13px] text-muted">{me.data.email}</span>
              )}
            </span>
          </div>
          <ul className="m-0 flex list-none flex-col gap-0.5 p-0 pt-2">
            {items.map((item) => (
              <li key={item.to}>
                <Link
                  to={item.to}
                  onClick={() => setOpen(false)}
                  className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-bold text-ink no-underline hover:bg-bg focus-visible:outline-2 focus-visible:outline-accent"
                  activeProps={{ className: 'bg-accent-soft text-accent-strong' }}
                >
                  <Icon name={item.icon} size={20} />
                  {item.label}
                </Link>
              </li>
            ))}
            <li className="mt-1 border-t border-line pt-1">
              <ThemeToggle />
            </li>
            <li className="border-t border-line pt-1">
              <button
                type="button"
                disabled={signOut.isPending}
                onClick={() => signOut.mutate()}
                className={cn(
                  'flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-xl bg-transparent px-3 text-left text-sm font-bold text-over hover:bg-bg focus-visible:outline-2 focus-visible:outline-accent',
                  'disabled:cursor-not-allowed disabled:opacity-50',
                )}
              >
                {signOut.isPending ? 'Cerrando sesión…' : 'Cerrar sesión'}
              </button>
            </li>
          </ul>
        </nav>
      )}
    </div>
  )
}
