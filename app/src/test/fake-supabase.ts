import type { Session } from '@supabase/supabase-js'
import { vi } from 'vitest'

/**
 * Supabase simulado para los tests: sesión en memoria y las funciones del esquema `api` del
 * contrato (issues #1 y #3). Uso: `vi.mock('@/lib/supabase', () => import('@/test/fake-supabase'))`.
 */

export interface FakeSpace {
  id: string
  name: string
  kind: 'personal' | 'shared'
  role: string
  member_count: number
  created_at: string
}

type AuthListener = (event: string, session: Session | null) => void

interface FakeState {
  session: Session | null
  me: {
    id: string
    display_name: string
    avatar_url: string | null
    email: string
    personal_space_id: string
  }
  spaces: FakeSpace[]
  createError: { message: string; code?: string } | null
  institutions: { id: string; name: string; kind: string }[]
  accounts: FakeAccount[]
  accountError: { message: string; code?: string } | null
  /** Miembros por espacio (`api.space_members`); si falta, solo el usuario actual. */
  members: Record<
    string,
    { user_id: string; display_name: string; avatar_url: string | null; role: string }[]
  >
  /** Gestión del hogar (issue #9). */
  invites: FakeInvite[]
  /** Respuesta de `api.invite_preview`; `null` = el token no existe (`P0001`). */
  invitePreview: FakeInvitePreview | null
  /** Si existe, las funciones de gestión del hogar responden este error. */
  householdError: { message: string; code?: string } | null
  /** Sobres (issue #12) de todos los espacios. */
  envelopes: FakeEnvelope[]
  /** Si existe, las funciones de sobres que escriben responden este error. */
  envelopeError: { message: string; code?: string } | null
}

export interface FakeEnvelope {
  id: string
  space_id: string
  group_kind: string
  group_name: string | null
  name: string
  icon: string
  color: string
  pace_profile: string
  pace_share: number | null
  pace_days: number | null
  sort: number
  archived_at: string | null
}

export function envelope(overrides: Partial<FakeEnvelope> = {}): FakeEnvelope {
  return {
    id: 'e1',
    space_id: 'p1',
    group_kind: 'variable',
    group_name: 'Día a día',
    name: 'Supermercado',
    icon: 'cart',
    color: 'orange',
    pace_profile: 'linear',
    pace_share: null,
    pace_days: null,
    sort: 0,
    archived_at: null,
    ...overrides,
  }
}

export interface FakeInvite {
  id: string
  created_by_name: string
  created_at: string
  expires_at: string
  status: string
}

export interface FakeInvitePreview {
  household_name: string
  inviter_name: string
  expires_at: string
  status: string
}

export interface FakeAccount {
  id: string
  space_id: string
  institution_id: string | null
  institution_name: string
  type: string
  name: string
  currency: string
  owner_id: string | null
  owner_name: string | null
  initial_balance: number
  credit_limit: number | null
  statement_day: number | null
  due_day: number | null
  archived_at: string | null
  sort: number
}

export const INSTITUTIONS = [
  { id: 'bancoestado', name: 'BancoEstado', kind: 'bank' },
  { id: 'bci', name: 'Bci', kind: 'bank' },
  { id: 'itau', name: 'Itaú', kind: 'bank' },
  { id: 'santander', name: 'Banco Santander', kind: 'bank' },
  { id: 'coopeuch', name: 'Coopeuch', kind: 'cooperative' },
  { id: 'mach', name: 'MACH', kind: 'prepaid' },
  { id: 'tenpo', name: 'Tenpo', kind: 'prepaid' },
]

export function account(overrides: Partial<FakeAccount> = {}): FakeAccount {
  return {
    id: 'a1',
    space_id: 'p1',
    institution_id: 'bancoestado',
    institution_name: 'BancoEstado',
    type: 'debit',
    name: 'CuentaRUT',
    currency: 'CLP',
    owner_id: 'u1',
    owner_name: 'Gonzalo Gaete',
    initial_balance: 0,
    credit_limit: null,
    statement_day: null,
    due_day: null,
    archived_at: null,
    sort: 0,
    ...overrides,
  }
}

export function personalSpace(): FakeSpace {
  return {
    id: 'p1',
    name: 'Personal',
    kind: 'personal',
    role: 'owner',
    member_count: 1,
    created_at: '2026-10-08T00:00:00Z',
  }
}

export function household(overrides: Partial<FakeSpace> = {}): FakeSpace {
  return {
    id: 'h1',
    name: 'Nuestro hogar',
    kind: 'shared',
    role: 'owner',
    member_count: 2,
    created_at: '2026-10-09T00:00:00Z',
    ...overrides,
  }
}

export const fake: FakeState = {
  session: null,
  me: {
    id: 'u1',
    display_name: 'Gonzalo Gaete',
    avatar_url: null,
    email: 'gonzalo@example.com',
    personal_space_id: 'p1',
  },
  spaces: [personalSpace()],
  createError: null,
  institutions: INSTITUTIONS,
  accounts: [],
  accountError: null,
  members: {},
  invites: [],
  invitePreview: null,
  householdError: null,
  envelopes: [],
  envelopeError: null,
}

const listeners = new Set<AuthListener>()

export function fakeSession(): Session {
  return {
    access_token: 'token',
    refresh_token: 'refresh',
    expires_in: 3600,
    token_type: 'bearer',
    user: { id: 'u1', aud: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: '' },
  }
}

/** Deja el estado simulado limpio y aplica los cambios del test. */
export function resetFake(overrides: Partial<FakeState> = {}) {
  fake.session = null
  fake.spaces = [personalSpace()]
  fake.createError = null
  fake.institutions = INSTITUTIONS
  fake.accounts = []
  fake.accountError = null
  fake.members = {}
  fake.invites = []
  fake.invitePreview = null
  fake.householdError = null
  fake.envelopes = []
  fake.envelopeError = null
  nextInvite = 1
  nextEnvelope = 1
  Object.assign(fake, overrides)
  listeners.clear()
  vi.clearAllMocks()
}

const rpc = vi.fn(async (fn: string, args?: Record<string, unknown>) => {
  switch (fn) {
    case 'me':
      return { data: [fake.me], error: null }
    case 'my_spaces':
      return { data: fake.spaces, error: null }
    case 'create_household': {
      if (fake.createError) return { data: null, error: fake.createError }
      const space = household({ id: 'h-new', name: String(args?.p_name), member_count: 1 })
      fake.spaces = [...fake.spaces, space]
      const { id, name, role, member_count, created_at } = space
      return { data: [{ id, name, role, member_count, created_at }], error: null }
    }
    case 'space_members':
      return { data: membersOf(String(args?.p_space_id)), error: null }
    case 'institutions':
      return { data: fake.institutions, error: null }
    case 'accounts':
      return {
        data: fake.accounts.filter(
          (row) =>
            row.space_id === args?.p_space_id && (args?.p_include_archived || !row.archived_at),
        ),
        error: null,
      }
    case 'create_account':
    case 'update_account': {
      if (fake.accountError) return { data: null, error: fake.accountError }
      const previous = fake.accounts.find((row) => row.id === args?.p_id)
      const row = toAccountRow(args ?? {}, previous)
      fake.accounts = previous
        ? fake.accounts.map((item) => (item.id === row.id ? row : item))
        : [...fake.accounts, row]
      return { data: [row], error: null }
    }
    case 'set_account_archived': {
      if (fake.accountError) return { data: null, error: fake.accountError }
      const row = fake.accounts.find((item) => item.id === args?.p_id)
      if (!row) return { data: null, error: { message: 'No existe', code: 'P0002' } }
      row.archived_at = args?.p_archived ? '2026-10-09T00:00:00Z' : null
      return { data: [row], error: null }
    }
    default:
      if (fn in envelopeFunctions) {
        if (fake.envelopeError && fn !== 'envelopes')
          return { data: null, error: fake.envelopeError }
        return { data: envelopeFunctions[fn]?.(args ?? {}) ?? null, error: null }
      }
      if (fn in householdFunctions) {
        if (fake.householdError) return { data: null, error: fake.householdError }
        if (fn === 'invite_preview' && !fake.invitePreview) {
          return { data: null, error: { message: 'La invitación no existe', code: 'P0001' } }
        }
        return { data: householdFunctions[fn]?.(args ?? {}) ?? null, error: null }
      }
      return { data: null, error: { message: `Función desconocida: ${fn}` } }
  }
})

let nextInvite = 1
let nextEnvelope = 1

/** Sobres (issue #12): imita el contrato, sin sus reglas de negocio. */
const envelopeFunctions: Record<string, (args: Record<string, unknown>) => unknown> = {
  envelopes: (args) =>
    fake.envelopes.filter(
      (row) => row.space_id === args.p_space_id && (args.p_include_archived || !row.archived_at),
    ),
  create_envelope: (args) => {
    const row = envelope({ id: `env-${nextEnvelope++}`, space_id: String(args.p_space_id) })
    fake.envelopes = [...fake.envelopes, applyEnvelopeArgs(row, args)]
    return fake.envelopes.slice(-1)
  },
  update_envelope: (args) => {
    fake.envelopes = fake.envelopes.map((row) =>
      row.id === args.p_id ? applyEnvelopeArgs(row, args) : row,
    )
    return fake.envelopes.filter((row) => row.id === args.p_id)
  },
  set_envelope_archived: (args) => {
    fake.envelopes = fake.envelopes.map((row) =>
      row.id === args.p_id
        ? { ...row, archived_at: args.p_archived ? '2026-10-10T00:00:00Z' : null }
        : row,
    )
    return fake.envelopes.filter((row) => row.id === args.p_id)
  },
  seed_default_envelopes: (args) => {
    const spaceId = String(args.p_space_id)
    const rows = [
      envelope({
        id: 'seed-1',
        space_id: spaceId,
        group_kind: 'fixed',
        name: 'Cuentas básicas',
        icon: 'bolt',
        pace_profile: 'eventual',
      }),
      envelope({
        id: 'seed-2',
        space_id: spaceId,
        name: 'Supermercado',
        pace_profile: 'front_loaded',
        pace_share: 0.4,
        pace_days: 3,
      }),
      envelope({
        id: 'seed-3',
        space_id: spaceId,
        group_kind: 'savings',
        name: 'Fondo de emergencia',
        icon: 'lock',
        pace_profile: 'eventual',
      }),
    ]
    fake.envelopes = [...fake.envelopes, ...rows]
    return rows
  },
}

function applyEnvelopeArgs(row: FakeEnvelope, args: Record<string, unknown>): FakeEnvelope {
  return {
    ...row,
    group_kind: String(args.p_group_kind),
    name: String(args.p_name),
    icon: String(args.p_icon ?? 'wallet'),
    color: String(args.p_color ?? 'violet'),
    pace_profile: String(args.p_pace_profile ?? 'linear'),
    pace_share: (args.p_pace_share as number | null | undefined) ?? null,
    pace_days: (args.p_pace_days as number | null | undefined) ?? null,
  }
}
const EXPIRES = '2026-10-16T15:00:00Z'

const spaceRow = (space: FakeSpace | undefined) => (space ? [space] : [])

/** Gestión del hogar (issue #9): imita el contrato, sin sus reglas de negocio. */
const householdFunctions: Record<string, (args: Record<string, unknown>) => unknown> = {
  update_household: (args) => {
    fake.spaces = fake.spaces.map((space) =>
      space.id === args.p_space_id ? { ...space, name: String(args.p_name) } : space,
    )
    return spaceRow(fake.spaces.find((space) => space.id === args.p_space_id))
  },
  create_invite: () => {
    const n = nextInvite++
    fake.invites = [
      ...fake.invites,
      {
        id: `inv-${n}`,
        created_by_name: fake.me.display_name,
        created_at: '2026-10-09T15:00:00Z',
        expires_at: EXPIRES,
        status: 'pending',
      },
    ]
    return [{ invite_id: `inv-${n}`, token: `secreto-${n}`, expires_at: EXPIRES }]
  },
  list_invites: () => fake.invites,
  revoke_invite: (args) => {
    fake.invites = fake.invites.map((invite) =>
      invite.id === args.p_invite_id ? { ...invite, status: 'revoked' } : invite,
    )
    return null
  },
  invite_preview: () => [fake.invitePreview],
  accept_invite: () => {
    const space = household({
      name: fake.invitePreview?.household_name ?? 'Nuestro hogar',
      role: 'member',
    })
    fake.spaces = [...fake.spaces, space]
    return [space]
  },
  remove_member: (args) => {
    const spaceId = String(args.p_space_id)
    fake.members[spaceId] = membersOf(spaceId).filter((m) => m.user_id !== args.p_user_id)
    return null
  },
  leave_household: (args) => {
    fake.spaces = fake.spaces.filter((space) => space.id !== args.p_space_id)
    return null
  },
  transfer_ownership: () => null,
}

let nextAccount = 1

function membersOf(spaceId: string) {
  return (
    fake.members[spaceId] ?? [
      { user_id: fake.me.id, display_name: fake.me.display_name, avatar_url: null, role: 'owner' },
    ]
  )
}

/** Imita lo que hará la API: los campos omitidos quedan en su valor por defecto o `null`. */
function toAccountRow(args: Record<string, unknown>, previous?: FakeAccount): FakeAccount {
  const space = fake.spaces.find((item) => item.id === (previous?.space_id ?? args.p_space_id))
  const institution = fake.institutions.find((item) => item.id === args.p_institution_id)
  const personal = space?.kind === 'personal'
  const ownerId = personal ? fake.me.id : ((args.p_owner_id as string | undefined) ?? null)
  return {
    id: previous?.id ?? `acc-${nextAccount++}`,
    space_id: space?.id ?? '',
    institution_id: institution?.id ?? null,
    institution_name:
      institution?.name ??
      (args.p_institution_name as string | undefined) ??
      (args.p_type === 'cash' ? 'Efectivo' : ''),
    type: String(args.p_type),
    name: String(args.p_name),
    currency: String(args.p_currency ?? 'CLP'),
    owner_id: ownerId,
    owner_name: ownerId
      ? (membersOf(space?.id ?? '').find((member) => member.user_id === ownerId)?.display_name ??
        null)
      : null,
    initial_balance: Number(args.p_initial_balance ?? 0),
    credit_limit: (args.p_credit_limit as number | undefined) ?? null,
    statement_day: (args.p_statement_day as number | undefined) ?? null,
    due_day: (args.p_due_day as number | undefined) ?? null,
    archived_at: previous?.archived_at ?? null,
    sort: 0,
  }
}

export const supabase = {
  auth: {
    getSession: vi.fn(async () => ({ data: { session: fake.session }, error: null })),
    onAuthStateChange: vi.fn((callback: AuthListener) => {
      listeners.add(callback)
      return { data: { subscription: { unsubscribe: () => listeners.delete(callback) } } }
    }),
    signInWithOAuth: vi.fn(async () => ({ data: {}, error: null })),
    signOut: vi.fn(async () => {
      fake.session = null
      listeners.forEach((listener) => listener('SIGNED_OUT', null))
      return { error: null }
    }),
  },
  schema: vi.fn(() => ({ rpc })),
}

export const api = () => supabase.schema()
export { rpc as fakeRpc }
