import { cn } from '@/lib/cn'
import { TONE_CLASSES, type EnvelopeTone } from '@/lib/envelope-tone'
import { Icon, type IconName } from './Icon'

export type { EnvelopeTone }

export interface CategoryIconProps {
  /** Ícono o, si no hay, la inicial del nombre. */
  icon?: IconName
  label?: string
  tone: EnvelopeTone
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const SIZES = { sm: 'size-8 text-[13px]', md: 'size-10 text-base', lg: 'size-11 text-lg' }

/** Ficha de color de un sobre: su ícono o su inicial sobre el tono del sobre. */
export function CategoryIcon({ icon, label, tone, size = 'md', className }: CategoryIconProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'flex shrink-0 items-center justify-center rounded-tile font-display font-bold',
        SIZES[size],
        TONE_CLASSES[tone],
        className,
      )}
    >
      {icon ? (
        <Icon name={icon} size={size === 'lg' ? 22 : size === 'md' ? 20 : 16} />
      ) : (
        (label?.trim().charAt(0).toUpperCase() ?? '·')
      )}
    </div>
  )
}
