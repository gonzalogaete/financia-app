import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { mySpacesQueryOptions, spaceQueryKey, type Space } from '@/features/space/api'
import { ApiError, ensureOk, unwrap } from '@/lib/api-error'
import { api } from '@/lib/supabase'

export const meQueryOptions = queryOptions({
  queryKey: ['me'],
  queryFn: async () => {
    const [me] = unwrap(await api().rpc('me'))
    if (!me) throw new ApiError('No encontramos tu perfil. Cierra sesión y vuelve a entrar.')
    return me
  },
})

/** Perfil del usuario actual (`api.me`): nombre, avatar, correo, espacio Personal y si tiene clave. */
export function useMe() {
  return useQuery(meQueryOptions)
}

/** Cambia el nombre visible del usuario. */
export function useUpdateProfile() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (displayName: string) => {
      const [me] = unwrap(await api().rpc('update_profile', { p_display_name: displayName }))
      if (!me) throw new ApiError('No pudimos guardar tu nombre. Inténtalo de nuevo.')
      return me
    },
    onSuccess: (me) => queryClient.setQueryData(meQueryOptions.queryKey, me),
  })
}

/** Crea el Hogar (espacio compartido) y refresca la lista de espacios. */
export function useCreateHousehold() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (name: string) => {
      const [household] = unwrap(await api().rpc('create_household', { p_name: name }))
      if (!household) throw new ApiError('No pudimos crear el hogar. Inténtalo de nuevo.')
      return household
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: mySpacesQueryOptions.queryKey }),
  })
}

// ── Gestión del hogar (issue #9) ────────────────────────────────────────────────────────────

const toSpace = (row: Omit<Space, 'kind'> & { kind: string }): Space => ({
  ...row,
  kind: row.kind === 'shared' ? 'shared' : 'personal',
})

function firstSpace(rows: (Omit<Space, 'kind'> & { kind: string })[], message: string): Space {
  const [row] = rows
  if (!row) throw new ApiError(message)
  return toSpace(row)
}

const invitesKey = (spaceId: string) => spaceQueryKey(spaceId, 'invites')

export interface Invite {
  id: string
  created_by_name: string
  created_at: string
  expires_at: string
  status: string
}

/** Invitaciones del hogar (`api.list_invites`); nunca traen el token. */
export function useInvites(spaceId: string, enabled = true) {
  return useQuery({
    queryKey: invitesKey(spaceId),
    queryFn: async (): Promise<Invite[]> =>
      unwrap(await api().rpc('list_invites', { p_space_id: spaceId })),
    enabled,
  })
}

/** Refresca los espacios y todo lo cacheado del hogar (miembros, invitaciones, cuentas…). */
function useRefreshHousehold(spaceId: string) {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: mySpacesQueryOptions.queryKey }),
      queryClient.invalidateQueries({ queryKey: spaceQueryKey(spaceId) }),
    ])
}

export function useUpdateHousehold(spaceId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (name: string) =>
      firstSpace(
        unwrap(await api().rpc('update_household', { p_space_id: spaceId, p_name: name })),
        'No pudimos guardar el nombre. Inténtalo de nuevo.',
      ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: mySpacesQueryOptions.queryKey }),
  })
}

/** Crea una invitación. El token llega solo en esta respuesta: no se guarda en la caché. */
export function useCreateInvite(spaceId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      const [invite] = unwrap(await api().rpc('create_invite', { p_space_id: spaceId }))
      if (!invite) throw new ApiError('No pudimos crear la invitación. Inténtalo de nuevo.')
      return invite
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: invitesKey(spaceId) }),
  })
}

export function useRevokeInvite(spaceId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (inviteId: string) =>
      ensureOk(await api().rpc('revoke_invite', { p_invite_id: inviteId })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: invitesKey(spaceId) }),
  })
}

export function useRemoveMember(spaceId: string) {
  const refresh = useRefreshHousehold(spaceId)
  return useMutation({
    mutationFn: async (userId: string) =>
      ensureOk(await api().rpc('remove_member', { p_space_id: spaceId, p_user_id: userId })),
    onSuccess: refresh,
  })
}

export function useTransferOwnership(spaceId: string) {
  const refresh = useRefreshHousehold(spaceId)
  return useMutation({
    mutationFn: async (userId: string) =>
      ensureOk(await api().rpc('transfer_ownership', { p_space_id: spaceId, p_user_id: userId })),
    onSuccess: refresh,
  })
}

/**
 * Sale del hogar (si es el único miembro, lo elimina). Borra de la caché los datos del hogar y
 * refresca los espacios; el espacio activo vuelve a Personal (lo hace quien llama).
 */
export function useLeaveHousehold(spaceId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => ensureOk(await api().rpc('leave_household', { p_space_id: spaceId })),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: mySpacesQueryOptions.queryKey })
      queryClient.removeQueries({ queryKey: spaceQueryKey(spaceId) })
    },
  })
}

export interface InvitePreview {
  household_name: string
  inviter_name: string
  expires_at: string
  status: string
}

/** Vista previa de una invitación; `null` si el token no existe. */
export function useInvitePreview(token: string) {
  return useQuery({
    queryKey: ['invite-preview', token],
    queryFn: async (): Promise<InvitePreview | null> =>
      unwrap(await api().rpc('invite_preview', { p_token: token }))[0] ?? null,
    // No reintentar ni refrescar al volver a la pestaña: el estado lo decide la API una vez.
    retry: false,
    refetchOnWindowFocus: false,
  })
}

/** Acepta la invitación y deja la lista de espacios al día antes de entrar al Hogar. */
export function useAcceptInvite() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (token: string) =>
      firstSpace(
        unwrap(await api().rpc('accept_invite', { p_token: token })),
        'No pudimos unirte al hogar. Inténtalo de nuevo.',
      ),
    // `staleTime: 0`: la lista cacheada aún no incluye el Hogar.
    onSuccess: () => queryClient.fetchQuery({ ...mySpacesQueryOptions, staleTime: 0 }),
  })
}
