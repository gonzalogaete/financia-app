import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

export interface CardProps extends HTMLAttributes<HTMLElement> {
  as?: 'div' | 'section' | 'article'
  tone?: 'surface' | 'accent'
}

export function Card({ as: Tag = 'div', tone = 'surface', className, ...props }: CardProps) {
  return (
    <Tag
      className={cn(
        'flex flex-col gap-3 p-4',
        tone === 'surface' ? 'rounded-card bg-surface' : 'rounded-hero bg-accent p-5 text-surface',
        className,
      )}
      {...props}
    />
  )
}
