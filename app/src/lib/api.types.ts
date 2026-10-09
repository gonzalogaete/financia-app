import type { Database } from './database.types'

/**
 * PROVISIONAL (issue #1): tipos locales del esquema `api` según el contrato de
 * gonzalogaete/financia-api#1, mientras las funciones no estén publicadas en dev.
 *
 * Cuando `npm run db:types` genere el esquema `api` en `database.types.ts`, se borra este archivo
 * y `AppDatabase` pasa a ser directamente `Database`.
 */
interface HouseholdRow {
  id: string
  name: string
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
      Returns: { id: string; display_name: string; avatar_url: string | null; email: string }[]
    }
    my_households: {
      Args: never
      Returns: HouseholdRow[]
    }
    create_household: {
      Args: { p_name: string }
      Returns: HouseholdRow[]
    }
  }
  Enums: { [_ in never]: never }
  CompositeTypes: { [_ in never]: never }
}

export type AppDatabase = Database & { api: ApiSchema }
