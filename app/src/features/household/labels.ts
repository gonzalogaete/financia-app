const ROLE_LABELS: Record<string, string> = {
  owner: 'Propietario',
  member: 'Miembro',
}

/** Nombre visible del rol en el hogar (`owner` | `member`). */
export function roleLabel(role: string): string {
  return ROLE_LABELS[role] ?? role
}

/** Primer nombre para el saludo ("Gonzalo Gaete" → "Gonzalo"). */
export function firstName(displayName: string | null | undefined, fallback = ''): string {
  return displayName?.trim().split(/\s+/)[0] || fallback
}

/** "1 miembro" / "2 miembros". */
export function membersLabel(count: number): string {
  return count === 1 ? '1 miembro' : `${count} miembros`
}
