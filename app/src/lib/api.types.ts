import type { Database } from './database.types'

/**
 * PROVISIONAL (issue #3): tipos locales del contrato de gonzalogaete/financia-api#3 (`me` con
 * `personal_space_id` y `my_spaces`), mientras no estén publicados en dev.
 *
 * Cuando `npm run db:types` los genere en `database.types.ts`, se borra este archivo y el cliente
 * vuelve a tiparse con `Database`.
 */
interface SpaceRow {
  id: string
  name: string
  kind: string
  role: string
  member_count: number
  created_at: string
}

interface ApiSchema {
  Tables: { [_ in never]: never }
  Views: { [_ in never]: never }
  Functions: {
    me: {
      Args: never
      Returns: {
        id: string
        display_name: string
        avatar_url: string
        email: string
        personal_space_id: string
      }[]
    }
    my_spaces: {
      Args: never
      Returns: SpaceRow[]
    }
    create_household: {
      Args: { p_name: string }
      Returns: Omit<SpaceRow, 'kind'>[]
    }
  }
  Enums: { [_ in never]: never }
  CompositeTypes: { [_ in never]: never }
}

export type AppDatabase = {
  __InternalSupabase: Database['__InternalSupabase']
  public: Database['public']
  api: ApiSchema
}
