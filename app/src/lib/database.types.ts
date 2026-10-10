export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  api: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_invite: {
        Args: { p_token: string }
        Returns: {
          created_at: string
          cycle_start_day: number
          id: string
          income_lookahead_days: number
          kind: string
          member_count: number
          name: string
          role: string
        }[]
      }
      accounts: {
        Args: { p_include_archived?: boolean; p_space_id: string }
        Returns: {
          archived_at: string
          balance: number
          credit_limit: number
          currency: string
          due_day: number
          id: string
          initial_balance: number
          institution_id: string
          institution_name: string
          name: string
          owner_id: string
          owner_name: string
          sort: number
          space_id: string
          statement_day: number
          type: string
        }[]
      }
      budget_lines: {
        Args: { p_period_id: string }
        Returns: {
          allocated: number
          color: string
          envelope_id: string
          group_kind: string
          icon: string
          name: string
          pace_days: number
          pace_profile: string
          pace_share: number
          sort: number
        }[]
      }
      budget_summary: {
        Args: { p_period_id: string }
        Returns: {
          allocated: number
          income_confirmed: number
          income_expected: number
          unassigned: number
        }[]
      }
      confirm_income: {
        Args: {
          p_income_id: string
          p_move_period?: boolean
          p_received_amount: number
          p_received_on: string
        }
        Returns: {
          expected_amount: number
          expected_on: string
          id: string
          label: string
          received_amount: number
          received_on: string
          rule: string
          status: string
          user_id: string
          user_name: string
        }[]
      }
      create_account: {
        Args: {
          p_credit_limit?: number
          p_currency?: string
          p_due_day?: number
          p_initial_balance?: number
          p_institution_id?: string
          p_institution_name?: string
          p_name: string
          p_owner_id?: string
          p_space_id: string
          p_statement_day?: number
          p_type: string
        }
        Returns: {
          archived_at: string
          balance: number
          credit_limit: number
          currency: string
          due_day: number
          id: string
          initial_balance: number
          institution_id: string
          institution_name: string
          name: string
          owner_id: string
          owner_name: string
          sort: number
          space_id: string
          statement_day: number
          type: string
        }[]
      }
      create_envelope: {
        Args: {
          p_color?: string
          p_group_kind: string
          p_icon?: string
          p_name: string
          p_pace_days?: number
          p_pace_profile?: string
          p_pace_share?: number
          p_space_id: string
        }
        Returns: {
          archived_at: string
          color: string
          group_kind: string
          group_name: string
          icon: string
          id: string
          name: string
          pace_days: number
          pace_profile: string
          pace_share: number
          sort: number
          space_id: string
        }[]
      }
      create_household: {
        Args: { p_name: string }
        Returns: {
          created_at: string
          id: string
          member_count: number
          name: string
          role: string
        }[]
      }
      create_invite: {
        Args: { p_space_id: string }
        Returns: {
          expires_at: string
          invite_id: string
          token: string
        }[]
      }
      delete_income: { Args: { p_income_id: string }; Returns: undefined }
      envelopes: {
        Args: { p_include_archived?: boolean; p_space_id: string }
        Returns: {
          archived_at: string
          color: string
          group_kind: string
          group_name: string
          icon: string
          id: string
          name: string
          pace_days: number
          pace_profile: string
          pace_share: number
          sort: number
          space_id: string
        }[]
      }
      institutions: {
        Args: never
        Returns: {
          id: string
          kind: string
          name: string
        }[]
      }
      invite_preview: {
        Args: { p_token: string }
        Returns: {
          expires_at: string
          household_name: string
          inviter_name: string
          status: string
        }[]
      }
      leave_household: { Args: { p_space_id: string }; Returns: undefined }
      list_invites: {
        Args: { p_space_id: string }
        Returns: {
          created_at: string
          created_by_name: string
          expires_at: string
          id: string
          status: string
        }[]
      }
      me: {
        Args: never
        Returns: {
          avatar_url: string
          display_name: string
          email: string
          id: string
          personal_space_id: string
        }[]
      }
      my_households: {
        Args: never
        Returns: {
          created_at: string
          id: string
          member_count: number
          name: string
          role: string
        }[]
      }
      my_spaces: {
        Args: never
        Returns: {
          created_at: string
          cycle_start_day: number
          id: string
          income_lookahead_days: number
          kind: string
          member_count: number
          name: string
          role: string
        }[]
      }
      pay_rules: {
        Args: { p_space_id: string }
        Returns: {
          day: number
          expected_amount: number
          label: string
          next_expected_on: string
          rule: string
          user_id: string
          user_name: string
        }[]
      }
      period_for: {
        Args: { p_date?: string; p_space_id: string }
        Returns: {
          day_index: number
          days_total: number
          ends_on: string
          id: string
          next_starts_on: string
          prev_starts_on: string
          space_id: string
          starts_on: string
        }[]
      }
      period_funded_by: {
        Args: { p_date: string; p_space_id: string }
        Returns: {
          ends_on: string
          starts_on: string
        }[]
      }
      period_incomes: {
        Args: { p_period_id: string }
        Returns: {
          expected_amount: number
          expected_on: string
          id: string
          label: string
          received_amount: number
          received_on: string
          rule: string
          status: string
          user_id: string
          user_name: string
        }[]
      }
      remove_member: {
        Args: { p_space_id: string; p_user_id: string }
        Returns: undefined
      }
      revoke_invite: { Args: { p_invite_id: string }; Returns: undefined }
      seed_default_envelopes: {
        Args: { p_space_id: string }
        Returns: {
          archived_at: string
          color: string
          group_kind: string
          group_name: string
          icon: string
          id: string
          name: string
          pace_days: number
          pace_profile: string
          pace_share: number
          sort: number
          space_id: string
        }[]
      }
      set_account_archived: {
        Args: { p_archived: boolean; p_id: string }
        Returns: {
          archived_at: string
          balance: number
          credit_limit: number
          currency: string
          due_day: number
          id: string
          initial_balance: number
          institution_id: string
          institution_name: string
          name: string
          owner_id: string
          owner_name: string
          sort: number
          space_id: string
          statement_day: number
          type: string
        }[]
      }
      set_allocation: {
        Args: { p_amount: number; p_envelope_id: string; p_period_id: string }
        Returns: {
          allocated: number
          color: string
          envelope_id: string
          group_kind: string
          icon: string
          name: string
          pace_days: number
          pace_profile: string
          pace_share: number
          sort: number
        }[]
      }
      set_envelope_archived: {
        Args: { p_archived: boolean; p_id: string }
        Returns: {
          archived_at: string
          color: string
          group_kind: string
          group_name: string
          icon: string
          id: string
          name: string
          pace_days: number
          pace_profile: string
          pace_share: number
          sort: number
          space_id: string
        }[]
      }
      set_pay_rule: {
        Args: {
          p_day?: number
          p_expected_amount?: number
          p_label?: string
          p_rule: string
          p_space_id: string
        }
        Returns: {
          day: number
          expected_amount: number
          label: string
          next_expected_on: string
          rule: string
          user_id: string
          user_name: string
        }[]
      }
      space_members: {
        Args: { p_space_id: string }
        Returns: {
          avatar_url: string
          display_name: string
          role: string
          user_id: string
        }[]
      }
      transfer_ownership: {
        Args: { p_space_id: string; p_user_id: string }
        Returns: undefined
      }
      unconfirm_income: {
        Args: { p_income_id: string }
        Returns: {
          expected_amount: number
          expected_on: string
          id: string
          label: string
          received_amount: number
          received_on: string
          rule: string
          status: string
          user_id: string
          user_name: string
        }[]
      }
      update_account: {
        Args: {
          p_credit_limit?: number
          p_currency?: string
          p_due_day?: number
          p_id: string
          p_initial_balance?: number
          p_institution_id?: string
          p_institution_name?: string
          p_name: string
          p_owner_id?: string
          p_statement_day?: number
          p_type: string
        }
        Returns: {
          archived_at: string
          balance: number
          credit_limit: number
          currency: string
          due_day: number
          id: string
          initial_balance: number
          institution_id: string
          institution_name: string
          name: string
          owner_id: string
          owner_name: string
          sort: number
          space_id: string
          statement_day: number
          type: string
        }[]
      }
      update_cycle: {
        Args: {
          p_cycle_start_day: number
          p_income_lookahead_days: number
          p_space_id: string
        }
        Returns: {
          created_at: string
          cycle_start_day: number
          id: string
          income_lookahead_days: number
          kind: string
          member_count: number
          name: string
          role: string
        }[]
      }
      update_envelope: {
        Args: {
          p_color: string
          p_group_kind: string
          p_icon: string
          p_id: string
          p_name: string
          p_pace_days?: number
          p_pace_profile: string
          p_pace_share?: number
        }
        Returns: {
          archived_at: string
          color: string
          group_kind: string
          group_name: string
          icon: string
          id: string
          name: string
          pace_days: number
          pace_profile: string
          pace_share: number
          sort: number
          space_id: string
        }[]
      }
      update_household: {
        Args: { p_name: string; p_space_id: string }
        Returns: {
          created_at: string
          cycle_start_day: number
          id: string
          income_lookahead_days: number
          kind: string
          member_count: number
          name: string
          role: string
        }[]
      }
      upsert_income: {
        Args: {
          p_expected_amount?: number
          p_id?: string
          p_label?: string
          p_period_id: string
          p_user_id?: string
        }
        Returns: {
          expected_amount: number
          expected_on: string
          id: string
          label: string
          received_amount: number
          received_on: string
          rule: string
          status: string
          user_id: string
          user_name: string
        }[]
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      accounts: {
        Row: {
          archived_at: string | null
          bank: string | null
          created_at: string
          credit_limit: number | null
          currency: string
          due_day: number | null
          household_id: string
          id: string
          initial_balance: number
          institution_id: string | null
          name: string
          owner_id: string | null
          sort: number
          statement_day: number | null
          type: string
          updated_at: string
          visibility: string
        }
        Insert: {
          archived_at?: string | null
          bank?: string | null
          created_at?: string
          credit_limit?: number | null
          currency?: string
          due_day?: number | null
          household_id: string
          id?: string
          initial_balance?: number
          institution_id?: string | null
          name: string
          owner_id?: string | null
          sort?: number
          statement_day?: number | null
          type: string
          updated_at?: string
          visibility?: string
        }
        Update: {
          archived_at?: string | null
          bank?: string | null
          created_at?: string
          credit_limit?: number | null
          currency?: string
          due_day?: number | null
          household_id?: string
          id?: string
          initial_balance?: number
          institution_id?: string | null
          name?: string
          owner_id?: string | null
          sort?: number
          statement_day?: number | null
          type?: string
          updated_at?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "accounts_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "accounts_household_id_owner_id_fkey"
            columns: ["household_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "household_members"
            referencedColumns: ["household_id", "user_id"]
          },
          {
            foreignKeyName: "accounts_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
        ]
      }
      budget_allocations: {
        Row: {
          amount: number
          category_id: string
          created_at: string
          household_id: string
          period_id: string
          rollover_mode: string
          updated_at: string
        }
        Insert: {
          amount: number
          category_id: string
          created_at?: string
          household_id: string
          period_id: string
          rollover_mode?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          category_id?: string
          created_at?: string
          household_id?: string
          period_id?: string
          rollover_mode?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "budget_allocations_household_id_category_id_fkey"
            columns: ["household_id", "category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["household_id", "id"]
          },
          {
            foreignKeyName: "budget_allocations_household_id_period_id_fkey"
            columns: ["household_id", "period_id"]
            isOneToOne: false
            referencedRelation: "budget_periods"
            referencedColumns: ["household_id", "id"]
          },
        ]
      }
      budget_periods: {
        Row: {
          created_at: string
          ends_on: string
          household_id: string
          id: string
          starts_on: string
        }
        Insert: {
          created_at?: string
          ends_on: string
          household_id: string
          id?: string
          starts_on: string
        }
        Update: {
          created_at?: string
          ends_on?: string
          household_id?: string
          id?: string
          starts_on?: string
        }
        Relationships: [
          {
            foreignKeyName: "budget_periods_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          archived_at: string | null
          color: string
          created_at: string
          group_id: string
          household_id: string
          icon: string
          id: string
          name: string
          owner_id: string | null
          pace_params: Json | null
          pace_profile: string
          sort: number
          split_mode_override: string | null
          updated_at: string
          visibility: string
        }
        Insert: {
          archived_at?: string | null
          color?: string
          created_at?: string
          group_id: string
          household_id: string
          icon?: string
          id?: string
          name: string
          owner_id?: string | null
          pace_params?: Json | null
          pace_profile?: string
          sort?: number
          split_mode_override?: string | null
          updated_at?: string
          visibility?: string
        }
        Update: {
          archived_at?: string | null
          color?: string
          created_at?: string
          group_id?: string
          household_id?: string
          icon?: string
          id?: string
          name?: string
          owner_id?: string | null
          pace_params?: Json | null
          pace_profile?: string
          sort?: number
          split_mode_override?: string | null
          updated_at?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "categories_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "categories_household_id_group_id_fkey"
            columns: ["household_id", "group_id"]
            isOneToOne: false
            referencedRelation: "category_groups"
            referencedColumns: ["household_id", "id"]
          },
          {
            foreignKeyName: "categories_household_id_owner_id_fkey"
            columns: ["household_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "household_members"
            referencedColumns: ["household_id", "user_id"]
          },
        ]
      }
      category_groups: {
        Row: {
          created_at: string
          household_id: string
          id: string
          kind: string
          name: string
          sort: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          household_id: string
          id?: string
          kind: string
          name: string
          sort?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          household_id?: string
          id?: string
          kind?: string
          name?: string
          sort?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "category_groups_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      exchange_rates: {
        Row: {
          created_at: string
          currency: string
          date: string
          source: string
          value_clp: number
        }
        Insert: {
          created_at?: string
          currency: string
          date: string
          source: string
          value_clp: number
        }
        Update: {
          created_at?: string
          currency?: string
          date?: string
          source?: string
          value_clp?: number
        }
        Relationships: []
      }
      goal_contributions: {
        Row: {
          amount: number
          amount_clp: number
          created_at: string
          created_by: string | null
          currency: string
          fx_rate: number | null
          goal_id: string
          household_id: string
          id: string
          note: string | null
          occurred_on: string
          transaction_id: string | null
        }
        Insert: {
          amount: number
          amount_clp: number
          created_at?: string
          created_by?: string | null
          currency?: string
          fx_rate?: number | null
          goal_id: string
          household_id: string
          id?: string
          note?: string | null
          occurred_on?: string
          transaction_id?: string | null
        }
        Update: {
          amount?: number
          amount_clp?: number
          created_at?: string
          created_by?: string | null
          currency?: string
          fx_rate?: number | null
          goal_id?: string
          household_id?: string
          id?: string
          note?: string | null
          occurred_on?: string
          transaction_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "goal_contributions_household_id_goal_id_fkey"
            columns: ["household_id", "goal_id"]
            isOneToOne: false
            referencedRelation: "goals"
            referencedColumns: ["household_id", "id"]
          },
          {
            foreignKeyName: "goal_contributions_household_id_transaction_id_fkey"
            columns: ["household_id", "transaction_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["household_id", "id"]
          },
        ]
      }
      goals: {
        Row: {
          account_id: string | null
          archived_at: string | null
          category_id: string | null
          color: string
          created_at: string
          household_id: string
          icon: string
          id: string
          name: string
          owner_id: string | null
          sort: number
          target_amount: number
          target_currency: string
          target_date: string | null
          updated_at: string
          visibility: string
        }
        Insert: {
          account_id?: string | null
          archived_at?: string | null
          category_id?: string | null
          color?: string
          created_at?: string
          household_id: string
          icon?: string
          id?: string
          name: string
          owner_id?: string | null
          sort?: number
          target_amount: number
          target_currency: string
          target_date?: string | null
          updated_at?: string
          visibility?: string
        }
        Update: {
          account_id?: string | null
          archived_at?: string | null
          category_id?: string | null
          color?: string
          created_at?: string
          household_id?: string
          icon?: string
          id?: string
          name?: string
          owner_id?: string | null
          sort?: number
          target_amount?: number
          target_currency?: string
          target_date?: string | null
          updated_at?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "goals_household_id_account_id_fkey"
            columns: ["household_id", "account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["household_id", "id"]
          },
          {
            foreignKeyName: "goals_household_id_category_id_fkey"
            columns: ["household_id", "category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["household_id", "id"]
          },
          {
            foreignKeyName: "goals_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "goals_household_id_owner_id_fkey"
            columns: ["household_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "household_members"
            referencedColumns: ["household_id", "user_id"]
          },
        ]
      }
      holidays: {
        Row: {
          date: string
          kind: string
          name: string
        }
        Insert: {
          date: string
          kind?: string
          name: string
        }
        Update: {
          date?: string
          kind?: string
          name?: string
        }
        Relationships: []
      }
      household_invites: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          created_at: string
          created_by: string | null
          expires_at: string
          household_id: string
          id: string
          revoked_at: string | null
          token_hash: string
        }
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          created_at?: string
          created_by?: string | null
          expires_at?: string
          household_id: string
          id?: string
          revoked_at?: string | null
          token_hash: string
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          created_at?: string
          created_by?: string | null
          expires_at?: string
          household_id?: string
          id?: string
          revoked_at?: string | null
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "household_invites_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      household_members: {
        Row: {
          household_id: string
          joined_at: string
          left_at: string | null
          role: string
          user_id: string
        }
        Insert: {
          household_id: string
          joined_at?: string
          left_at?: string | null
          role?: string
          user_id: string
        }
        Update: {
          household_id?: string
          joined_at?: string
          left_at?: string | null
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "household_members_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      households: {
        Row: {
          base_currency: string
          created_at: string
          created_by: string | null
          custom_split: Json | null
          cycle_start_day: number
          deleted_at: string | null
          id: string
          income_lookahead_days: number
          kind: string
          name: string
          split_mode: string
          updated_at: string
        }
        Insert: {
          base_currency?: string
          created_at?: string
          created_by?: string | null
          custom_split?: Json | null
          cycle_start_day?: number
          deleted_at?: string | null
          id?: string
          income_lookahead_days?: number
          kind?: string
          name: string
          split_mode?: string
          updated_at?: string
        }
        Update: {
          base_currency?: string
          created_at?: string
          created_by?: string | null
          custom_split?: Json | null
          cycle_start_day?: number
          deleted_at?: string | null
          id?: string
          income_lookahead_days?: number
          kind?: string
          name?: string
          split_mode?: string
          updated_at?: string
        }
        Relationships: []
      }
      institutions: {
        Row: {
          active: boolean
          id: string
          kind: string
          name: string
          sort: number
        }
        Insert: {
          active?: boolean
          id: string
          kind: string
          name: string
          sort?: number
        }
        Update: {
          active?: boolean
          id?: string
          kind?: string
          name?: string
          sort?: number
        }
        Relationships: []
      }
      member_pay_rules: {
        Row: {
          created_at: string
          currency: string
          day: number | null
          expected_amount: number
          household_id: string
          label: string
          rule: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          currency?: string
          day?: number | null
          expected_amount?: number
          household_id: string
          label?: string
          rule: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          currency?: string
          day?: number | null
          expected_amount?: number
          household_id?: string
          label?: string
          rule?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "member_pay_rules_household_id_user_id_fkey"
            columns: ["household_id", "user_id"]
            isOneToOne: true
            referencedRelation: "household_members"
            referencedColumns: ["household_id", "user_id"]
          },
        ]
      }
      period_incomes: {
        Row: {
          created_at: string
          expected_amount: number
          expected_on: string | null
          household_id: string
          id: string
          label: string
          period_id: string
          received_amount: number | null
          received_on: string | null
          transaction_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          expected_amount?: number
          expected_on?: string | null
          household_id: string
          id?: string
          label?: string
          period_id: string
          received_amount?: number | null
          received_on?: string | null
          transaction_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          expected_amount?: number
          expected_on?: string | null
          household_id?: string
          id?: string
          label?: string
          period_id?: string
          received_amount?: number | null
          received_on?: string | null
          transaction_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "period_incomes_household_id_period_id_fkey"
            columns: ["household_id", "period_id"]
            isOneToOne: false
            referencedRelation: "budget_periods"
            referencedColumns: ["household_id", "id"]
          },
          {
            foreignKeyName: "period_incomes_household_id_transaction_id_fkey"
            columns: ["household_id", "transaction_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["household_id", "id"]
          },
          {
            foreignKeyName: "period_incomes_household_id_user_id_fkey"
            columns: ["household_id", "user_id"]
            isOneToOne: false
            referencedRelation: "household_members"
            referencedColumns: ["household_id", "user_id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          display_name: string
          id: string
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string
          id: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      settlements: {
        Row: {
          amount: number
          created_at: string
          created_by: string | null
          from_user: string
          household_id: string
          id: string
          period_id: string
          settled_on: string
          to_user: string
        }
        Insert: {
          amount: number
          created_at?: string
          created_by?: string | null
          from_user: string
          household_id: string
          id?: string
          period_id: string
          settled_on?: string
          to_user: string
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string | null
          from_user?: string
          household_id?: string
          id?: string
          period_id?: string
          settled_on?: string
          to_user?: string
        }
        Relationships: [
          {
            foreignKeyName: "settlements_household_id_from_user_fkey"
            columns: ["household_id", "from_user"]
            isOneToOne: false
            referencedRelation: "household_members"
            referencedColumns: ["household_id", "user_id"]
          },
          {
            foreignKeyName: "settlements_household_id_period_id_fkey"
            columns: ["household_id", "period_id"]
            isOneToOne: false
            referencedRelation: "budget_periods"
            referencedColumns: ["household_id", "id"]
          },
          {
            foreignKeyName: "settlements_household_id_to_user_fkey"
            columns: ["household_id", "to_user"]
            isOneToOne: false
            referencedRelation: "household_members"
            referencedColumns: ["household_id", "user_id"]
          },
        ]
      }
      transactions: {
        Row: {
          account_id: string | null
          amount: number
          amount_clp: number
          category_id: string | null
          created_at: string
          created_by: string | null
          currency: string
          deleted_at: string | null
          description: string | null
          fingerprint: string | null
          funds_period_id: string | null
          fx_rate: number | null
          household_id: string
          id: string
          kind: string
          merchant: string | null
          occurred_on: string
          paid_by: string | null
          source: string
          split_mode_override: string | null
          status: string
          transfer_account_id: string | null
          updated_at: string
          visibility: string
        }
        Insert: {
          account_id?: string | null
          amount: number
          amount_clp: number
          category_id?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          deleted_at?: string | null
          description?: string | null
          fingerprint?: string | null
          funds_period_id?: string | null
          fx_rate?: number | null
          household_id: string
          id?: string
          kind: string
          merchant?: string | null
          occurred_on?: string
          paid_by?: string | null
          source?: string
          split_mode_override?: string | null
          status?: string
          transfer_account_id?: string | null
          updated_at?: string
          visibility?: string
        }
        Update: {
          account_id?: string | null
          amount?: number
          amount_clp?: number
          category_id?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          deleted_at?: string | null
          description?: string | null
          fingerprint?: string | null
          funds_period_id?: string | null
          fx_rate?: number | null
          household_id?: string
          id?: string
          kind?: string
          merchant?: string | null
          occurred_on?: string
          paid_by?: string | null
          source?: string
          split_mode_override?: string | null
          status?: string
          transfer_account_id?: string | null
          updated_at?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "transactions_household_id_account_id_fkey"
            columns: ["household_id", "account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["household_id", "id"]
          },
          {
            foreignKeyName: "transactions_household_id_category_id_fkey"
            columns: ["household_id", "category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["household_id", "id"]
          },
          {
            foreignKeyName: "transactions_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_household_id_funds_period_id_fkey"
            columns: ["household_id", "funds_period_id"]
            isOneToOne: false
            referencedRelation: "budget_periods"
            referencedColumns: ["household_id", "id"]
          },
          {
            foreignKeyName: "transactions_household_id_paid_by_fkey"
            columns: ["household_id", "paid_by"]
            isOneToOne: false
            referencedRelation: "household_members"
            referencedColumns: ["household_id", "user_id"]
          },
          {
            foreignKeyName: "transactions_household_id_transfer_account_id_fkey"
            columns: ["household_id", "transfer_account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["household_id", "id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      create_household: {
        Args: { p_name: string }
        Returns: {
          base_currency: string
          created_at: string
          created_by: string | null
          custom_split: Json | null
          cycle_start_day: number
          deleted_at: string | null
          id: string
          income_lookahead_days: number
          kind: string
          name: string
          split_mode: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "households"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      cycle_start_for: {
        Args: { p_cycle_day: number; p_date: string }
        Returns: string
      }
      deactivate_household_member: {
        Args: { p_household_id: string; p_user_id: string }
        Returns: boolean
      }
      ensure_period: {
        Args: { p_date?: string; p_household_id: string }
        Returns: {
          created_at: string
          ends_on: string
          household_id: string
          id: string
          starts_on: string
        }
        SetofOptions: {
          from: "*"
          to: "budget_periods"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      ensure_personal_space: { Args: { p_user_id: string }; Returns: string }
      fold_name: { Args: { p_text: string }; Returns: string }
      fx_rate_on: {
        Args: { p_currency: string; p_date: string }
        Returns: number
      }
      is_household_member: {
        Args: { p_household_id: string }
        Returns: boolean
      }
      is_household_owner: { Args: { p_household_id: string }; Returns: boolean }
      last_business_day: {
        Args: { p_month: number; p_year: number }
        Returns: string
      }
      next_pay_on: {
        Args: { p_day: number; p_from: string; p_rule: string }
        Returns: string
      }
      pay_date: {
        Args: { p_day: number; p_month: number; p_rule: string; p_year: number }
        Returns: string
      }
      shares_household_with: { Args: { p_user_id: string }; Returns: boolean }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  api: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const
