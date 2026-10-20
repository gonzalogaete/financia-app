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
          id: string
          kind: string
          member_count: number
          name: string
          role: string
        }[]
      }
      accounts: {
        Args: { p_space_id: string }
        Returns: {
          balance: number
          closed_at: string
          created_at: string
          credit_limit: number
          id: string
          institution_id: string
          institution_name: string
          is_unassigned: boolean
          name: string
          on_budget: boolean
          opening_balance: number
          opening_date: string
          reserved: number
          sort_order: number
          statement_day: number
          type: string
        }[]
      }
      add_goal_contribution: {
        Args: {
          p_account_id?: string
          p_amount: number
          p_date?: string
          p_goal_id: string
          p_notes?: string
        }
        Returns: string
      }
      allocate_account: {
        Args: {
          p_account_id: string
          p_allocations: Json
          p_remainder_goal_id?: string
        }
        Returns: undefined
      }
      budget: {
        Args: { p_month?: string; p_space_id: string }
        Returns: {
          available: number
          budgeted: number
          envelope_id: string
          group_id: string
          is_contribution: boolean
          is_mandatory: boolean
          is_override: boolean
          last_account_id: string
          movement_count: number
          name: string
          pays_once: boolean
          plan_amount: number
          plan_currency: string
          plan_from: string
          planned: number
          sort_order: number
          spent: number
        }[]
      }
      cash_flow: {
        Args: { p_months?: number; p_space_id: string }
        Returns: {
          end_balance: number
          expense: number
          income: number
          month: string
        }[]
      }
      close_account: {
        Args: { p_account_id: string; p_closed: boolean }
        Returns: undefined
      }
      complete_onboarding: { Args: never; Returns: undefined }
      contributions: {
        Args: { p_household_id: string; p_month?: string }
        Returns: {
          amount: number
          date: string
          from_account_name: string
          id: string
          is_mine: boolean
          to_account_name: string
          user_id: string
          user_name: string
        }[]
      }
      create_account: {
        Args: {
          p_credit_limit?: number
          p_institution_id?: string
          p_name: string
          p_opening_balance?: number
          p_opening_date?: string
          p_space_id: string
          p_statement_day?: number
          p_type: string
        }
        Returns: {
          balance: number
          closed_at: string
          created_at: string
          credit_limit: number
          id: string
          institution_id: string
          institution_name: string
          is_unassigned: boolean
          name: string
          on_budget: boolean
          opening_balance: number
          opening_date: string
          reserved: number
          sort_order: number
          statement_day: number
          type: string
        }[]
      }
      create_envelope: {
        Args: {
          p_amount?: number
          p_currency?: string
          p_group_id: string
          p_is_mandatory?: boolean
          p_name: string
          p_pays_once?: boolean
        }
        Returns: string
      }
      create_envelope_group: {
        Args: { p_name: string; p_space_id: string }
        Returns: string
      }
      create_goal: {
        Args: {
          p_account_id?: string
          p_currency?: string
          p_monthly_amount?: number
          p_name: string
          p_space_id: string
          p_target_amount?: number
          p_target_date?: string
        }
        Returns: string
      }
      create_household: {
        Args: { p_name: string }
        Returns: {
          created_at: string
          id: string
          kind: string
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
      create_transaction: {
        Args: {
          p_account_id?: string
          p_amount: number
          p_date?: string
          p_envelope_id?: string
          p_installments?: number
          p_installments_from?: string
          p_kind: string
          p_notes?: string
          p_payee?: string
          p_space_id?: string
        }
        Returns: string
      }
      create_transfer: {
        Args: {
          p_amount: number
          p_date?: string
          p_from_account_id?: string
          p_notes?: string
          p_space_id?: string
          p_to_account_id?: string
        }
        Returns: string
      }
      daily_balance: {
        Args: { p_month?: string; p_space_id: string }
        Returns: {
          balance: number
          day: string
          expense: number
          income: number
        }[]
      }
      delete_account: { Args: { p_account_id: string }; Returns: undefined }
      delete_envelope: {
        Args: {
          p_envelope_id: string
          p_move_to?: string
          p_movements?: string
        }
        Returns: undefined
      }
      delete_envelope_group: {
        Args: { p_group_id: string }
        Returns: undefined
      }
      delete_goal: { Args: { p_goal_id: string }; Returns: undefined }
      delete_goal_contribution: { Args: { p_id: string }; Returns: undefined }
      delete_transaction: { Args: { p_id: string }; Returns: undefined }
      envelope_groups: {
        Args: { p_space_id: string }
        Returns: {
          envelope_count: number
          id: string
          name: string
          sort_order: number
        }[]
      }
      envelope_history: {
        Args: { p_envelope_id: string; p_month?: string; p_months?: number }
        Returns: {
          available: number
          budgeted: number
          month: string
          spent: number
        }[]
      }
      goal_allocations: {
        Args: { p_space_id: string }
        Returns: {
          account_id: string
          allocated: number
          goal_id: string
          goal_name: string
          takes_remainder: boolean
        }[]
      }
      goal_contributions: {
        Args: { p_goal_id: string }
        Returns: {
          account_name: string
          amount: number
          date: string
          id: string
          is_mine: boolean
          notes: string
          user_id: string
          user_name: string
        }[]
      }
      goal_members: {
        Args: { p_goal_id: string }
        Returns: {
          display_name: string
          saved: number
          user_id: string
        }[]
      }
      goal_transfer: {
        Args: {
          p_amount: number
          p_date?: string
          p_goal_id: string
          p_other_account_id?: string
          p_withdraw?: boolean
        }
        Returns: string
      }
      goals: {
        Args: { p_space_id: string }
        Returns: {
          account_id: string
          account_name: string
          created_at: string
          currency: string
          id: string
          monthly_amount: number
          months_at_pace: number
          months_left: number
          months_to_goal: number
          my_saved: number
          name: string
          needed_monthly: number
          pace_monthly: number
          progress: number
          projected_at_date: number
          saved: number
          target_amount: number
          target_clp: number
          target_date: string
        }[]
      }
      home: {
        Args: { p_month?: string; p_space_id: string }
        Returns: {
          account_count: number
          available: number
          awaiting_income: boolean
          balance: number
          budgeted: number
          credit_available: number
          credit_debt: number
          credit_limit: number
          envelope_count: number
          income_received: boolean
          installments_month: number
          installments_next: number
          month: string
          month_expense: number
          month_income: number
          overspent_count: number
          pay_date: string
          pending_amount: number
          pending_payments: number
          prev_expense: number
          prev_income: number
          prev_month: string
          salary: number
          spent: number
          tracking_balance: number
          uf_date: string
          uf_value: number
          uncategorized_count: number
          usd_date: string
          usd_value: number
        }[]
      }
      household_month: {
        Args: { p_month?: string; p_space_id: string }
        Returns: {
          contributed: number
          display_name: string
          is_custom: boolean
          is_me: boolean
          required: number
          share_bp: number
          shares_ok: boolean
          total_required: number
          user_id: string
        }[]
      }
      installments: {
        Args: { p_month?: string; p_space_id: string }
        Returns: {
          account_id: string
          account_name: string
          billed: number
          date: string
          envelope_id: string
          envelope_name: string
          id: string
          installment_no: number
          installments: number
          installments_from: string
          last_month: string
          month_amount: number
          next_amount: number
          notes: string
          payee_name: string
          remaining: number
          total: number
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
          has_password: boolean
          id: string
          onboarding_completed_at: string
          personal_space_id: string
        }[]
      }
      my_salary: {
        Args: never
        Returns: {
          amount: number
          effective_from: string
          pay_day: number
        }[]
      }
      my_spaces: {
        Args: never
        Returns: {
          created_at: string
          id: string
          kind: string
          member_count: number
          name: string
          role: string
        }[]
      }
      payees: {
        Args: { p_space_id: string }
        Returns: {
          id: string
          name: string
        }[]
      }
      record_contribution: {
        Args: {
          p_amount: number
          p_date?: string
          p_from_account_id?: string
          p_household_id: string
          p_notes?: string
          p_to_account_id?: string
        }
        Returns: string
      }
      remove_member: {
        Args: { p_space_id: string; p_user_id: string }
        Returns: undefined
      }
      rename_envelope_group: {
        Args: { p_group_id: string; p_name: string }
        Returns: undefined
      }
      reorder_envelope_groups: {
        Args: { p_group_ids: string[]; p_space_id: string }
        Returns: undefined
      }
      reorder_envelopes: {
        Args: { p_envelope_ids: string[]; p_group_id: string }
        Returns: undefined
      }
      reverse_contribution: { Args: { p_id: string }; Returns: undefined }
      revoke_invite: { Args: { p_invite_id: string }; Returns: undefined }
      seed_default_envelopes: {
        Args: { p_space_id: string }
        Returns: undefined
      }
      set_envelope_plan: {
        Args: {
          p_amount: number
          p_currency?: string
          p_envelope_id: string
          p_from_month?: string
        }
        Returns: undefined
      }
      set_month_budget: {
        Args: { p_amount: number; p_envelope_id: string; p_month: string }
        Returns: undefined
      }
      set_my_share: {
        Args: { p_from_month?: string; p_share_bp: number; p_space_id: string }
        Returns: undefined
      }
      set_opening_balance: {
        Args: { p_account_id: string; p_amount: number; p_date?: string }
        Returns: undefined
      }
      set_salary: {
        Args: { p_amount: number; p_from_month?: string; p_pay_day: number }
        Returns: undefined
      }
      set_transaction_envelope: {
        Args: { p_envelope_id: string; p_id: string }
        Returns: undefined
      }
      set_unassigned_balance: {
        Args: { p_amount: number; p_space_id: string }
        Returns: undefined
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
      transactions: {
        Args: {
          p_account_id?: string
          p_envelope_id?: string
          p_limit?: number
          p_month?: string
          p_space_id: string
          p_uncategorized?: boolean
        }
        Returns: {
          account_id: string
          account_name: string
          amount: number
          created_at: string
          created_by: string
          created_by_name: string
          date: string
          envelope_id: string
          envelope_name: string
          id: string
          installments: number
          installments_from: string
          kind: string
          notes: string
          payee_name: string
          transfer_account_id: string
          transfer_account_name: string
        }[]
      }
      transfer_ownership: {
        Args: { p_space_id: string; p_user_id: string }
        Returns: undefined
      }
      update_account: {
        Args: {
          p_account_id: string
          p_credit_limit?: number
          p_institution_id?: string
          p_name: string
          p_statement_day?: number
          p_type: string
        }
        Returns: undefined
      }
      update_envelope: {
        Args: {
          p_envelope_id: string
          p_group_id: string
          p_is_mandatory?: boolean
          p_name: string
          p_pays_once?: boolean
        }
        Returns: undefined
      }
      update_goal: {
        Args: {
          p_account_id?: string
          p_currency?: string
          p_goal_id: string
          p_monthly_amount?: number
          p_name: string
          p_target_amount?: number
          p_target_date?: string
        }
        Returns: undefined
      }
      update_household: {
        Args: { p_name: string; p_space_id: string }
        Returns: {
          created_at: string
          id: string
          kind: string
          member_count: number
          name: string
          role: string
        }[]
      }
      update_profile: {
        Args: { p_display_name: string }
        Returns: {
          avatar_url: string
          display_name: string
          email: string
          has_password: boolean
          id: string
          onboarding_completed_at: string
          personal_space_id: string
        }[]
      }
      update_transaction: {
        Args: {
          p_account_id?: string
          p_amount: number
          p_date: string
          p_envelope_id?: string
          p_id: string
          p_installments?: number
          p_installments_from?: string
          p_notes?: string
          p_payee?: string
        }
        Returns: undefined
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
          closed_at: string | null
          created_at: string
          created_by: string | null
          credit_limit: number | null
          currency: string
          deleted_at: string | null
          household_id: string
          id: string
          institution_id: string | null
          is_unassigned: boolean
          name: string
          on_budget: boolean
          sort_order: number
          statement_day: number | null
          type: string
          updated_at: string
        }
        Insert: {
          closed_at?: string | null
          created_at?: string
          created_by?: string | null
          credit_limit?: number | null
          currency?: string
          deleted_at?: string | null
          household_id: string
          id?: string
          institution_id?: string | null
          is_unassigned?: boolean
          name: string
          on_budget?: boolean
          sort_order?: number
          statement_day?: number | null
          type: string
          updated_at?: string
        }
        Update: {
          closed_at?: string | null
          created_at?: string
          created_by?: string | null
          credit_limit?: number | null
          currency?: string
          deleted_at?: string | null
          household_id?: string
          id?: string
          institution_id?: string | null
          is_unassigned?: boolean
          name?: string
          on_budget?: boolean
          sort_order?: number
          statement_day?: number | null
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "accounts_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      contribution_outflows: {
        Row: {
          contribution_id: string
          transaction_id: string
          user_id: string
        }
        Insert: {
          contribution_id: string
          transaction_id: string
          user_id?: string
        }
        Update: {
          contribution_id?: string
          transaction_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "contribution_outflows_contribution_id_fkey"
            columns: ["contribution_id"]
            isOneToOne: true
            referencedRelation: "household_contributions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contribution_outflows_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      envelope_groups: {
        Row: {
          created_at: string
          deleted_at: string | null
          household_id: string
          id: string
          name: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          deleted_at?: string | null
          household_id: string
          id?: string
          name: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          household_id?: string
          id?: string
          name?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "envelope_groups_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      envelope_months: {
        Row: {
          budgeted: number
          carryover: boolean
          created_at: string
          envelope_id: string
          month: string
          updated_at: string
        }
        Insert: {
          budgeted: number
          carryover?: boolean
          created_at?: string
          envelope_id: string
          month: string
          updated_at?: string
        }
        Update: {
          budgeted?: number
          carryover?: boolean
          created_at?: string
          envelope_id?: string
          month?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "envelope_months_envelope_id_fkey"
            columns: ["envelope_id"]
            isOneToOne: false
            referencedRelation: "envelopes"
            referencedColumns: ["id"]
          },
        ]
      }
      envelope_plans: {
        Row: {
          amount: number
          created_at: string
          currency: string
          effective_from: string
          envelope_id: string
          updated_at: string
        }
        Insert: {
          amount: number
          created_at?: string
          currency?: string
          effective_from: string
          envelope_id: string
          updated_at?: string
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string
          effective_from?: string
          envelope_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "envelope_plans_envelope_id_fkey"
            columns: ["envelope_id"]
            isOneToOne: false
            referencedRelation: "envelopes"
            referencedColumns: ["id"]
          },
        ]
      }
      envelopes: {
        Row: {
          created_at: string
          deleted_at: string | null
          group_id: string
          hidden: boolean
          household_id: string
          id: string
          is_mandatory: boolean
          kind: string
          linked_household_id: string | null
          name: string
          pays_once: boolean
          sort_order: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          deleted_at?: string | null
          group_id: string
          hidden?: boolean
          household_id: string
          id?: string
          is_mandatory?: boolean
          kind?: string
          linked_household_id?: string | null
          name: string
          pays_once?: boolean
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          group_id?: string
          hidden?: boolean
          household_id?: string
          id?: string
          is_mandatory?: boolean
          kind?: string
          linked_household_id?: string | null
          name?: string
          pays_once?: boolean
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "envelopes_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "envelope_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "envelopes_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "envelopes_linked_household_id_fkey"
            columns: ["linked_household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      exchange_rates: {
        Row: {
          currency: string
          date: string
          fetched_at: string
          source: string
          value_clp: number
        }
        Insert: {
          currency: string
          date: string
          fetched_at?: string
          source: string
          value_clp: number
        }
        Update: {
          currency?: string
          date?: string
          fetched_at?: string
          source?: string
          value_clp?: number
        }
        Relationships: []
      }
      goal_contributions: {
        Row: {
          account_id: string | null
          amount: number
          created_at: string
          date: string
          deleted_at: string | null
          goal_id: string
          id: string
          notes: string | null
          user_id: string
        }
        Insert: {
          account_id?: string | null
          amount: number
          created_at?: string
          date: string
          deleted_at?: string | null
          goal_id: string
          id?: string
          notes?: string | null
          user_id?: string
        }
        Update: {
          account_id?: string | null
          amount?: number
          created_at?: string
          date?: string
          deleted_at?: string | null
          goal_id?: string
          id?: string
          notes?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "goal_contributions_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "goal_contributions_goal_id_fkey"
            columns: ["goal_id"]
            isOneToOne: false
            referencedRelation: "goals"
            referencedColumns: ["id"]
          },
        ]
      }
      goals: {
        Row: {
          account_id: string | null
          created_at: string
          created_by: string | null
          currency: string
          deleted_at: string | null
          household_id: string
          id: string
          monthly_amount: number | null
          name: string
          takes_remainder: boolean
          target_amount: number | null
          target_date: string | null
          updated_at: string
        }
        Insert: {
          account_id?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          deleted_at?: string | null
          household_id: string
          id?: string
          monthly_amount?: number | null
          name: string
          takes_remainder?: boolean
          target_amount?: number | null
          target_date?: string | null
          updated_at?: string
        }
        Update: {
          account_id?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          deleted_at?: string | null
          household_id?: string
          id?: string
          monthly_amount?: number | null
          name?: string
          takes_remainder?: boolean
          target_amount?: number | null
          target_date?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "goals_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "goals_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      household_contributions: {
        Row: {
          amount: number
          created_at: string
          date: string
          deleted_at: string | null
          household_id: string
          id: string
          in_transaction_id: string
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          date: string
          deleted_at?: string | null
          household_id: string
          id?: string
          in_transaction_id: string
          user_id?: string
        }
        Update: {
          amount?: number
          created_at?: string
          date?: string
          deleted_at?: string | null
          household_id?: string
          id?: string
          in_transaction_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "household_contributions_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "household_contributions_in_transaction_id_fkey"
            columns: ["in_transaction_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
        ]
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
          role: string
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
      household_shares: {
        Row: {
          created_at: string
          effective_from: string
          household_id: string
          share_bp: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          effective_from: string
          household_id: string
          share_bp?: number | null
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          effective_from?: string
          household_id?: string
          share_bp?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "household_shares_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      households: {
        Row: {
          created_at: string
          created_by: string | null
          deleted_at: string | null
          id: string
          kind: string
          name: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          id?: string
          kind: string
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          id?: string
          kind?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      payees: {
        Row: {
          created_at: string
          deleted_at: string | null
          household_id: string
          id: string
          name: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          deleted_at?: string | null
          household_id: string
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          household_id?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payees_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          display_name: string
          id: string
          onboarding_completed_at: string | null
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string
          id: string
          onboarding_completed_at?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string
          id?: string
          onboarding_completed_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      transactions: {
        Row: {
          account_id: string
          amount: number
          created_at: string
          created_by: string | null
          date: string
          deleted_at: string | null
          envelope_id: string | null
          id: string
          installments: number | null
          installments_from: string | null
          kind: string
          notes: string | null
          payee_id: string | null
          transfer_id: string | null
          updated_at: string
        }
        Insert: {
          account_id: string
          amount: number
          created_at?: string
          created_by?: string | null
          date: string
          deleted_at?: string | null
          envelope_id?: string | null
          id?: string
          installments?: number | null
          installments_from?: string | null
          kind: string
          notes?: string | null
          payee_id?: string | null
          transfer_id?: string | null
          updated_at?: string
        }
        Update: {
          account_id?: string
          amount?: number
          created_at?: string
          created_by?: string | null
          date?: string
          deleted_at?: string | null
          envelope_id?: string | null
          id?: string
          installments?: number | null
          installments_from?: string | null
          kind?: string
          notes?: string | null
          payee_id?: string | null
          transfer_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "transactions_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_envelope_id_fkey"
            columns: ["envelope_id"]
            isOneToOne: false
            referencedRelation: "envelopes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_payee_id_fkey"
            columns: ["payee_id"]
            isOneToOne: false
            referencedRelation: "payees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_transfer_id_fkey"
            columns: ["transfer_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      user_salaries: {
        Row: {
          amount: number
          created_at: string
          effective_from: string
          pay_day: number
          updated_at: string
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          effective_from: string
          pay_day: number
          updated_at?: string
          user_id?: string
        }
        Update: {
          amount?: number
          created_at?: string
          effective_from?: string
          pay_day?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      monthly_spending: {
        Row: {
          account_id: string | null
          amount: number | null
          envelope_id: string | null
          installment_no: number | null
          month: string | null
          transaction_id: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      account_balance: { Args: { p_account_id: string }; Returns: number }
      account_space: { Args: { p_account_id: string }; Returns: string }
      active_household_of: { Args: { p_user_id: string }; Returns: string }
      current_month: { Args: never; Returns: string }
      current_user_has_password: { Args: never; Returns: boolean }
      deactivate_household_member: {
        Args: { p_household_id: string; p_user_id: string }
        Returns: boolean
      }
      ensure_contribution_envelope: {
        Args: { p_household_id: string; p_personal_id: string }
        Returns: string
      }
      ensure_personal_space: { Args: { p_user_id: string }; Returns: string }
      first_installment_month: {
        Args: { p_date: string; p_statement_day: number }
        Returns: string
      }
      goal_saved: { Args: { p_at: string; p_goal_id: string }; Returns: number }
      household_requirement: {
        Args: { p_household_id: string; p_month: string }
        Returns: number
      }
      household_split: {
        Args: { p_household_id: string; p_month: string }
        Returns: {
          is_custom: boolean
          required: number
          share_bp: number
          user_id: string
        }[]
      }
      installment_amount: {
        Args: { p_k: number; p_n: number; p_total: number }
        Returns: number
      }
      institutions_catalog: {
        Args: never
        Returns: {
          id: string
          kind: string
          name: string
          sort: number
        }[]
      }
      is_household_member: {
        Args: { p_household_id: string }
        Returns: boolean
      }
      is_household_owner: { Args: { p_household_id: string }; Returns: boolean }
      month_add: {
        Args: { p_month: string; p_months: number }
        Returns: string
      }
      month_index: { Args: { p_month: string }; Returns: number }
      month_start: { Args: { p_month: string }; Returns: string }
      months_until: { Args: { p_date: string }; Returns: number }
      my_personal_space: { Args: never; Returns: string }
      my_required_contribution: {
        Args: { p_household_id: string; p_month: string }
        Returns: number
      }
      payee_for: {
        Args: { p_name: string; p_space_id: string }
        Returns: string
      }
      rate_on: { Args: { p_currency: string; p_date: string }; Returns: number }
      shares_household_with: { Args: { p_user_id: string }; Returns: boolean }
      to_clp: {
        Args: { p_amount: number; p_currency: string; p_month: string }
        Returns: number
      }
      today_cl: { Args: never; Returns: string }
      unassigned_account: { Args: { p_space_id: string }; Returns: string }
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
