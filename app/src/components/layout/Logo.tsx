import { cn } from '@/lib/cn'

/** Marca "Financia" de la maqueta: cuadro con la "f" y el nombre. */
export function Logo({ size = 'md', className }: { size?: 'md' | 'lg'; className?: string }) {
  const large = size === 'lg'
  return (
    <span className={cn('flex items-center gap-2.5', className)}>
      <span
        aria-hidden="true"
        className={cn(
          'flex items-center justify-center bg-accent font-display font-bold text-surface',
          large ? 'size-12 rounded-2xl text-[27px]' : 'size-[34px] rounded-[11px] text-[19px]',
        )}
      >
        f
      </span>
      <span
        className={cn(
          'font-display font-bold tracking-tight',
          large ? 'text-[32px] leading-none' : 'text-[22px]',
        )}
      >
        Financia
      </span>
    </span>
  )
}
