import { readStoredSpace, resolveActiveSpace, storeSpace } from './active-space'
import { spaceQueryKey, type Space } from './api'

// api.ts importa el cliente de Supabase, que exige las variables VITE_* (no existen en CI).
vi.mock('@/lib/supabase', () => import('@/test/fake-supabase'))

const personal: Space = {
  id: 'p1',
  name: 'Personal',
  kind: 'personal',
  role: 'owner',
  member_count: 1,
  created_at: '2026-10-08T00:00:00Z',
  cycle_start_day: 1,
  income_lookahead_days: 5,
}
const shared: Space = { ...personal, id: 'h1', name: 'Nuestro hogar', kind: 'shared' }

describe('resolveActiveSpace', () => {
  it('usa el espacio preferido si existe', () => {
    expect(resolveActiveSpace([personal, shared], 'h1')).toBe(shared)
  })

  it('si no hay preferido o ya no existe, usa el Personal', () => {
    expect(resolveActiveSpace([shared, personal], null)).toBe(personal)
    expect(resolveActiveSpace([personal, shared], 'borrado')).toBe(personal)
  })

  it('sin espacios no devuelve nada', () => {
    expect(resolveActiveSpace([], 'p1')).toBeUndefined()
  })
})

describe('espacio recordado', () => {
  beforeEach(() => localStorage.clear())

  it('se guarda por usuario', () => {
    storeSpace('u1', 'h1')
    expect(readStoredSpace('u1')).toBe('h1')
    expect(readStoredSpace('u2')).toBeNull()
  })
})

describe('spaceQueryKey', () => {
  it('antepone el espacio a la clave de dominio', () => {
    expect(spaceQueryKey('h1', 'accounts', { archived: false })).toEqual([
      'space',
      'h1',
      'accounts',
      { archived: false },
    ])
  })
})
