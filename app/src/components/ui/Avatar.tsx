import { useState } from 'react'
import { cn } from '@/lib/cn'

export interface AvatarProps {
  name: string
  /** Foto de perfil (Google). Si falta o no carga, se muestra la inicial. */
  src?: string | null
  size?: number
  className?: string
}

/** Avatar circular: foto o inicial del nombre (maqueta v1). Es decorativo: el nombre va al lado. */
export function Avatar({ name, src, size = 36, className }: AvatarProps) {
  const [failed, setFailed] = useState(false)
  const initial = name.trim().charAt(0).toLocaleUpperCase('es-CL') || '?'
  const style = { width: size, height: size, fontSize: Math.round(size * 0.4) }

  if (src && !failed) {
    return (
      <img
        src={src}
        alt=""
        width={size}
        height={size}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={cn('shrink-0 rounded-full object-cover', className)}
        style={style}
      />
    )
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full bg-env-orange font-extrabold text-env-orange-ink',
        className,
      )}
      style={style}
    >
      {initial}
    </span>
  )
}
