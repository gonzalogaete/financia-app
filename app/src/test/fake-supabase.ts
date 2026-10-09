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
    default:
      return { data: null, error: { message: `Función desconocida: ${fn}` } }
  }
})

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
