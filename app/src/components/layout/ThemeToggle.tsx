import { cn } from '@/lib/cn'
import { useDarkMode } from '@/lib/theme'

/** Interruptor "Modo oscuro" (menú del perfil y Ajustes). */
export function ThemeToggle({ className }: { className?: string }) {
  const [dark, setDark] = useDarkMode()
  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      onClick={() => setDark(!dark)}
      className={cn(
        'flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-xl bg-transparent px-3 text-left text-sm font-bold text-ink hover:bg-bg focus-visible:outline-2 focus-visible:outline-accent',
        className,
      )}
    >
      <span aria-hidden="true" className="w-5 text-center text-base">
        {dark ? '☾' : '☀'}
      </span>
      <span className="flex-1">Modo oscuro</span>
      <span
        aria-hidden="true"
        className={cn(
          'relative h-6 w-10 shrink-0 rounded-full transition-colors',
          dark ? 'bg-accent' : 'bg-line',
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 size-5 rounded-full bg-surface shadow transition-[left]',
            dark ? 'left-[18px]' : 'left-0.5',
          )}
        />
      </span>
    </button>
  )
}
