import { cn } from '@/lib/cn'
import { Icon, type IconName } from './Icon'

export type EnvelopeTone = 'orange' | 'pink' | 'yellow' | 'blue' | 'green' | 'violet' | 'gray'

// Clases literales para que Tailwind las detecte al compilar.
const TONES: Record<EnvelopeTone, string> = {
  orange: 'bg-env-orange text-env-orange-ink',
  pink: 'bg-env-pink text-env-pink-ink',
  yellow: 'bg-env-yellow text-env-yellow-ink',
  blue: 'bg-env-blue text-env-blue-ink',
  green: 'bg-env-green text-env-green-ink',
  violet: 'bg-env-violet text-env-violet-ink',
  gray: 'bg-env-gray text-env-gray-ink',
}

export interface CategoryIconProps {
  icon: IconName
  tone: EnvelopeTone
  size?: 'md' | 'lg'
  className?: string
}

export function CategoryIcon({ icon, tone, size = 'md', className }: CategoryIconProps) {
  return (
    <div
      className={cn(
        'flex shrink-0 items-center justify-center rounded-tile',
        size === 'md' ? 'size-10' : 'size-11',
        TONES[tone],
        className,
      )}
    >
      <Icon name={icon} size={size === 'md' ? 20 : 22} />
    </div>
  )
}
