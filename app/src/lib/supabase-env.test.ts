import { readSupabaseEnv } from './supabase-env'

const URL_OK = 'https://abcdefghijklmnopqrst.supabase.co'

describe('readSupabaseEnv', () => {
  it('acepta URL de proyecto y publishable key', () => {
    expect(
      readSupabaseEnv({
        VITE_SUPABASE_URL: URL_OK,
        VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_abc',
      }),
    ).toEqual({ url: URL_OK, publishableKey: 'sb_publishable_abc' })
  })

  it('lista las variables que faltan', () => {
    expect(() => readSupabaseEnv({})).toThrow(
      'Faltan variables de entorno: VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY',
    )
  })

  it('rechaza una secret key en el frontend', () => {
    expect(() =>
      readSupabaseEnv({ VITE_SUPABASE_URL: URL_OK, VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_secret_x' }),
    ).toThrow(/secret key/)
  })

  it('rechaza URLs que no son de Supabase', () => {
    expect(() =>
      readSupabaseEnv({
        VITE_SUPABASE_URL: 'http://evil.example.com',
        VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_abc',
      }),
    ).toThrow(/no parece una URL/)
  })
})
