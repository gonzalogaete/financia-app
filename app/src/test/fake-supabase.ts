import type { Session } from '@supabase/supabase-js'
import { vi } from 'vitest'

/**
 * Supabase simulado para los tests: sesión en memoria, Auth (Google y correo con clave) y las
 * funciones del esquema `api` de la capa 1. Uso:
 * `vi.mock('@/lib/supabase', () => import('@/test/fake-supabase'))`.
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
type FakeError = { message: string; code?: string } | null

interface FakeState {
  session: Session | null
  me: {
    id: string
    display_name: string
    avatar_url: string | null
    email: string
    personal_space_id: string
    has_password: boolean
    onboarding_completed_at: string | null
  }
  spaces: FakeSpace[]
  createError: FakeError
  /** Miembros por espacio (`api.space_members`); si falta, solo el usuario actual. */
  members: Record<
    string,
    { user_id: string; display_name: string; avatar_url: string | null; role: string }[]
  >
  invites: FakeInvite[]
  /** Respuesta de `api.invite_preview`; `null` = el token no existe (`P0001`). */
  invitePreview: FakeInvitePreview | null
  /** Si existe, las funciones de gestión del hogar responden este error. */
  householdError: FakeError
  /** Si existe, las llamadas de Auth con correo y clave responden este error. */
  authError: { message: string; code?: string; status?: number } | null
  /** Campos del Home que el test quiere distintos al espacio vacío. */
  home: Record<string, unknown>
  /** Líneas de `api.budget` (sobres del mes). */
  budget: Record<string, unknown>[]
  /** Filas de `api.household_month`. */
  householdMonth: Record<string, unknown>[]
  /** Metas de `api.goals`. */
  goals: Record<string, unknown>[]
  /** Meses de `api.cash_flow` y días de `api.daily_balance` (gráficos del Home). */
  cashFlow: Record<string, unknown>[]
  /** Reparto de cuentas entre metas (`api.goal_allocations`). */
  allocations: Record<string, unknown>[]
  /** Cuentas de `api.accounts`. */
  accounts: Record<string, unknown>[]
  dailyBalance: Record<string, unknown>[]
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

const defaultMe = (): FakeState['me'] => ({
  id: 'u1',
  display_name: 'Gonzalo Gaete',
  avatar_url: null,
  email: 'gonzalo@example.com',
  personal_space_id: 'p1',
  has_password: false,
  // Los tests parten con el primer ingreso hecho; el de /primeros-pasos lo pone en null.
  onboarding_completed_at: '2026-10-01T00:00:00Z',
})

/** Capa 2: un espacio vacío (sin cuentas, sobres ni sueldo). */
const emptyHome = () => ({
  month: '2026-10',
  balance: 0,
  credit_debt: 0,
  tracking_balance: 0,
  account_count: 0,
  budgeted: 0,
  spent: 0,
  available: 0,
  envelope_count: 0,
  overspent_count: 0,
  month_income: 0,
  month_expense: 0,
  prev_month: '2026-09',
  prev_income: 0,
  prev_expense: 0,
  uncategorized_count: 0,
  pending_payments: 0,
  pending_amount: 0,
  salary: null,
  pay_date: null,
  income_received: false,
  awaiting_income: false,
  uf_value: null,
  uf_date: null,
  usd_value: null,
  usd_date: null,
  installments_month: 0,
  installments_next: 0,
  credit_limit: null,
  credit_available: null,
})

const spaceDataFunctions: Record<string, () => unknown> = {
  home: () => [{ ...emptyHome(), ...fake.home }],
  accounts: () => fake.accounts,
  institutions: () => [],
  envelope_groups: () => [],
  budget: () => fake.budget,
  my_salary: () => [],
  transactions: () => [],
  installments: () => [],
  payees: () => [],
  envelope_history: () => [],
  goals: () => fake.goals,
  create_envelope_group: () => 'grp-new',
  cash_flow: () => fake.cashFlow,
  goal_allocations: () => fake.allocations,
  daily_balance: () => fake.dailyBalance,
  create_envelope: () => 'env-new',
  household_month: () => fake.householdMonth,
  contributions: () => [],
  create_account: () => [
    {
      id: 'acc-new',
      name: 'Fintual',
      type: 'tracking',
      institution_id: null,
      institution_name: null,
      on_budget: false,
      closed_at: null,
      sort_order: 0,
      balance: 0,
      opening_balance: null,
      opening_date: null,
      created_at: '2026-10-13T00:00:00Z',
      is_unassigned: false,
      reserved: 0,
    },
  ],
  create_goal: () => 'goal-new',
  goal_members: () => [],
  goal_contributions: () => [],
  complete_onboarding: () => null,
}

export const fake: FakeState = {
  session: null,
  me: defaultMe(),
  spaces: [personalSpace()],
  createError: null,
  members: {},
  invites: [],
  invitePreview: null,
  householdError: null,
  authError: null,
  home: {},
  budget: [],
  householdMonth: [],
  goals: [],
  cashFlow: [],
  allocations: [],
  accounts: [],
  dailyBalance: [],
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
  fake.me = defaultMe()
  fake.spaces = [personalSpace()]
  fake.createError = null
  fake.members = {}
  fake.invites = []
  fake.invitePreview = null
  fake.householdError = null
  fake.authError = null
  fake.home = {}
  fake.budget = []
  fake.householdMonth = []
  fake.goals = []
  fake.cashFlow = []
  fake.allocations = []
  fake.accounts = []
  fake.dailyBalance = []
  nextInvite = 1
  Object.assign(fake, overrides)
  listeners.clear()
  vi.clearAllMocks()
}

let nextInvite = 1
const EXPIRES = '2026-10-16T15:00:00Z'
const spaceRow = (space: FakeSpace | undefined) => (space ? [space] : [])

function membersOf(spaceId: string) {
  return (
    fake.members[spaceId] ?? [
      { user_id: fake.me.id, display_name: fake.me.display_name, avatar_url: null, role: 'owner' },
    ]
  )
}

/** Gestión del hogar: imita el contrato, sin sus reglas de negocio. */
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
      role: 'editor',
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

const rpc = vi.fn(async (fn: string, args?: Record<string, unknown>) => {
  switch (fn) {
    case 'me':
      return { data: [fake.me], error: null }
    case 'update_profile':
      fake.me = { ...fake.me, display_name: String(args?.p_display_name).trim() }
      return { data: [fake.me], error: null }
    case 'my_spaces':
      return { data: fake.spaces, error: null }
    case 'create_household': {
      if (fake.createError) return { data: null, error: fake.createError }
      const space = household({ id: 'h-new', name: String(args?.p_name), member_count: 1 })
      fake.spaces = [...fake.spaces, space]
      return { data: [space], error: null }
    }
    case 'space_members':
      return { data: membersOf(String(args?.p_space_id)), error: null }
    default:
      if (fn in spaceDataFunctions) return { data: spaceDataFunctions[fn]?.() ?? null, error: null }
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

/** Respuesta de Auth: el error simulado o los datos indicados. */
const authResult = <T>(data: T) =>
  fake.authError
    ? { data: { user: null, session: null }, error: fake.authError }
    : { data, error: null }

export const supabase = {
  auth: {
    getSession: vi.fn(async () => ({ data: { session: fake.session }, error: null })),
    onAuthStateChange: vi.fn((callback: AuthListener) => {
      listeners.add(callback)
      return { data: { subscription: { unsubscribe: () => listeners.delete(callback) } } }
    }),
    signInWithOAuth: vi.fn(async () => ({ data: {}, error: null })),
    signInWithPassword: vi.fn(async () => {
      const result = authResult({ user: fakeSession().user, session: fakeSession() })
      if (!result.error) {
        fake.session = fakeSession()
        listeners.forEach((listener) => listener('SIGNED_IN', fake.session))
      }
      return result
    }),
    // Con la confirmación de correo activa, el registro no abre sesión hasta confirmar.
    signUp: vi.fn(async () => authResult({ user: fakeSession().user, session: null })),
    resetPasswordForEmail: vi.fn(async () =>
      fake.authError ? { data: null, error: fake.authError } : { data: {}, error: null },
    ),
    updateUser: vi.fn(async () => {
      const result = authResult({ user: fakeSession().user })
      if (!result.error) fake.me = { ...fake.me, has_password: true }
      return result
    }),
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
