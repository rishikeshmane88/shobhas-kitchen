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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      allowed_owners: {
        Row: {
          created_at: string
          display_name: string
          email: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name: string
          email: string
        }
        Update: {
          created_at?: string
          display_name?: string
          email?: string
        }
        Relationships: []
      }
      cash_custody_transfers: {
        Row: {
          amount_paise: number
          created_at: string
          deleted_at: string | null
          from_holder: string
          id: string
          is_deleted: boolean
          note: string | null
          to_holder: string
          transfer_date: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_paise: number
          created_at?: string
          deleted_at?: string | null
          from_holder: string
          id?: string
          is_deleted?: boolean
          note?: string | null
          to_holder: string
          transfer_date: string
          updated_at?: string
        }
        Update: {
          amount_paise?: number
          created_at?: string
          deleted_at?: string | null
          from_holder?: string
          id?: string
          is_deleted?: boolean
          note?: string | null
          to_holder?: string
          transfer_date?: string
          updated_at?: string
        }
        Relationships: []
      }
      customer_udhar_entries: {
        Row: {
          amount_paise: number
          created_at: string
          customer_id: string
          deleted_at: string | null
          entry_date: string
          entry_type: string
          id: string
          is_deleted: boolean
          note: string | null
          payment_mode: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_paise: number
          created_at?: string
          customer_id: string
          deleted_at?: string | null
          entry_date: string
          entry_type: string
          id?: string
          is_deleted?: boolean
          note?: string | null
          payment_mode?: string | null
          updated_at?: string
        }
        Update: {
          amount_paise?: number
          created_at?: string
          customer_id?: string
          deleted_at?: string | null
          entry_date?: string
          entry_type?: string
          id?: string
          is_deleted?: boolean
          note?: string | null
          payment_mode?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_udhar_entries_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "udhar_customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_udhar_entries_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "v_customer_udhar_balances"
            referencedColumns: ["customer_id"]
          },
        ]
      }
      day_signals: {
        Row: {
          branch: Database["public"]["Enums"]["branch_code"]
          context_chips: string[]
          created_at: string
          id: string
          note: string | null
          rating: Database["public"]["Enums"]["day_rating"]
          signal_date: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          branch: Database["public"]["Enums"]["branch_code"]
          context_chips?: string[]
          created_at?: string
          id?: string
          note?: string | null
          rating: Database["public"]["Enums"]["day_rating"]
          signal_date: string
          updated_at?: string
        }
        Update: {
          branch?: Database["public"]["Enums"]["branch_code"]
          context_chips?: string[]
          created_at?: string
          id?: string
          note?: string | null
          rating?: Database["public"]["Enums"]["day_rating"]
          signal_date?: string
          updated_at?: string
        }
        Relationships: []
      }
      dishes: {
        Row: {
          core_ingredients: string[]
          created_at: string
          diet_type: Database["public"]["Enums"]["diet_type"]
          dish_type: Database["public"]["Enums"]["dish_type"]
          effort_level: number
          id: string
          is_active: boolean
          meal_slot: Database["public"]["Enums"]["meal_slot"]
          name_en: string
          name_local: string | null
          photo_url: string | null
          status: Database["public"]["Enums"]["dish_status"]
          t12_prep_cue: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          core_ingredients?: string[]
          created_at?: string
          diet_type: Database["public"]["Enums"]["diet_type"]
          dish_type?: Database["public"]["Enums"]["dish_type"]
          effort_level?: number
          id?: string
          is_active?: boolean
          meal_slot: Database["public"]["Enums"]["meal_slot"]
          name_en: string
          name_local?: string | null
          photo_url?: string | null
          status?: Database["public"]["Enums"]["dish_status"]
          t12_prep_cue?: string | null
          updated_at?: string
        }
        Update: {
          core_ingredients?: string[]
          created_at?: string
          diet_type?: Database["public"]["Enums"]["diet_type"]
          dish_type?: Database["public"]["Enums"]["dish_type"]
          effort_level?: number
          id?: string
          is_active?: boolean
          meal_slot?: Database["public"]["Enums"]["meal_slot"]
          name_en?: string
          name_local?: string | null
          photo_url?: string | null
          status?: Database["public"]["Enums"]["dish_status"]
          t12_prep_cue?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      ingredient_baselines: {
        Row: {
          display_name: string
          ingredient_key: string
          qty_per_run: number
          unit: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          display_name: string
          ingredient_key: string
          qty_per_run: number
          unit?: string
          updated_at?: string
        }
        Update: {
          display_name?: string
          ingredient_key?: string
          qty_per_run?: number
          unit?: string
          updated_at?: string
        }
        Relationships: []
      }
      menu_date_overrides: {
        Row: {
          action: Database["public"]["Enums"]["override_action"]
          branch_scope: Database["public"]["Enums"]["menu_scope"]
          created_at: string
          dish_id: string
          id: string
          meal_slot: Database["public"]["Enums"]["meal_slot"]
          menu_date: string
          note: string | null
          override_reason: string
          panchang_override: boolean
          replaced_dish_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          action?: Database["public"]["Enums"]["override_action"]
          branch_scope: Database["public"]["Enums"]["menu_scope"]
          created_at?: string
          dish_id: string
          id?: string
          meal_slot: Database["public"]["Enums"]["meal_slot"]
          menu_date: string
          note?: string | null
          override_reason?: string
          panchang_override?: boolean
          replaced_dish_id?: string | null
          updated_at?: string
        }
        Update: {
          action?: Database["public"]["Enums"]["override_action"]
          branch_scope?: Database["public"]["Enums"]["menu_scope"]
          created_at?: string
          dish_id?: string
          id?: string
          meal_slot?: Database["public"]["Enums"]["meal_slot"]
          menu_date?: string
          note?: string | null
          override_reason?: string
          panchang_override?: boolean
          replaced_dish_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "menu_date_overrides_dish_id_fkey"
            columns: ["dish_id"]
            isOneToOne: false
            referencedRelation: "dishes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "menu_date_overrides_replaced_dish_id_fkey"
            columns: ["replaced_dish_id"]
            isOneToOne: false
            referencedRelation: "dishes"
            referencedColumns: ["id"]
          },
        ]
      }
      menu_template_slots: {
        Row: {
          branch_scope: Database["public"]["Enums"]["menu_scope"]
          created_at: string
          day_number: number
          dish_id: string
          id: string
          meal_slot: Database["public"]["Enums"]["meal_slot"]
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          branch_scope: Database["public"]["Enums"]["menu_scope"]
          created_at?: string
          day_number: number
          dish_id: string
          id?: string
          meal_slot: Database["public"]["Enums"]["meal_slot"]
          sort_order?: number
          updated_at?: string
        }
        Update: {
          branch_scope?: Database["public"]["Enums"]["menu_scope"]
          created_at?: string
          day_number?: number
          dish_id?: string
          id?: string
          meal_slot?: Database["public"]["Enums"]["meal_slot"]
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "menu_template_slots_dish_id_fkey"
            columns: ["dish_id"]
            isOneToOne: false
            referencedRelation: "dishes"
            referencedColumns: ["id"]
          },
        ]
      }
      money_transactions: {
        Row: {
          amount_paise: number
          branch: Database["public"]["Enums"]["branch_code"]
          chit_photo_url: string | null
          created_at: string
          deleted_at: string | null
          id: string
          is_deleted: boolean
          note: string | null
          payment_mode: Database["public"]["Enums"]["payment_mode"]
          settlement_via: string | null
          staple_tag: Database["public"]["Enums"]["staple_tag"] | null
          txn_date: string
          updated_at: string
          vendor_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount_paise: number
          branch: Database["public"]["Enums"]["branch_code"]
          chit_photo_url?: string | null
          created_at?: string
          deleted_at?: string | null
          id?: string
          is_deleted?: boolean
          note?: string | null
          payment_mode: Database["public"]["Enums"]["payment_mode"]
          settlement_via?: string | null
          staple_tag?: Database["public"]["Enums"]["staple_tag"] | null
          txn_date: string
          updated_at?: string
          vendor_id?: string | null
        }
        Update: {
          amount_paise?: number
          branch?: Database["public"]["Enums"]["branch_code"]
          chit_photo_url?: string | null
          created_at?: string
          deleted_at?: string | null
          id?: string
          is_deleted?: boolean
          note?: string | null
          payment_mode?: Database["public"]["Enums"]["payment_mode"]
          settlement_via?: string | null
          staple_tag?: Database["public"]["Enums"]["staple_tag"] | null
          txn_date?: string
          updated_at?: string
          vendor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "money_transactions_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "v_vendor_udhari_balances"
            referencedColumns: ["vendor_id"]
          },
          {
            foreignKeyName: "money_transactions_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "vendors"
            referencedColumns: ["id"]
          },
        ]
      }
      month_intel_insights: {
        Row: {
          action_tip: string
          card_order: number
          category: string
          created_at: string
          id: string
          month_number: number
          summary: string
          title: string
        }
        ComputedFields: never
        Insert: {
          action_tip: string
          card_order: number
          category: string
          created_at?: string
          id?: string
          month_number: number
          summary: string
          title: string
        }
        Update: {
          action_tip?: string
          card_order?: number
          category?: string
          created_at?: string
          id?: string
          month_number?: number
          summary?: string
          title?: string
        }
        Relationships: []
      }
      panchang_calendar: {
        Row: {
          created_at: string
          description: string | null
          lock_level: Database["public"]["Enums"]["panchang_lock_level"]
          name_en: string
          name_mr: string
          panchang_date: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          lock_level: Database["public"]["Enums"]["panchang_lock_level"]
          name_en: string
          name_mr: string
          panchang_date: string
        }
        Update: {
          created_at?: string
          description?: string | null
          lock_level?: Database["public"]["Enums"]["panchang_lock_level"]
          name_en?: string
          name_mr?: string
          panchang_date?: string
        }
        Relationships: []
      }
      party_orders: {
        Row: {
          advance_paid_paise: number
          branch: Database["public"]["Enums"]["branch_code"]
          created_at: string
          customer_name: string
          customer_phone: string | null
          deleted_at: string | null
          event_date: string
          event_time: string | null
          guest_count: number | null
          id: string
          is_deleted: boolean
          is_non_veg: boolean
          items_summary: string
          note: string | null
          status: string
          total_amount_paise: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          advance_paid_paise?: number
          branch: Database["public"]["Enums"]["branch_code"]
          created_at?: string
          customer_name: string
          customer_phone?: string | null
          deleted_at?: string | null
          event_date: string
          event_time?: string | null
          guest_count?: number | null
          id?: string
          is_deleted?: boolean
          is_non_veg?: boolean
          items_summary: string
          note?: string | null
          status?: string
          total_amount_paise: number
          updated_at?: string
        }
        Update: {
          advance_paid_paise?: number
          branch?: Database["public"]["Enums"]["branch_code"]
          created_at?: string
          customer_name?: string
          customer_phone?: string | null
          deleted_at?: string | null
          event_date?: string
          event_time?: string | null
          guest_count?: number | null
          id?: string
          is_deleted?: boolean
          is_non_veg?: boolean
          items_summary?: string
          note?: string | null
          status?: string
          total_amount_paise?: number
          updated_at?: string
        }
        Relationships: []
      }
      udhar_customers: {
        Row: {
          branch: Database["public"]["Enums"]["branch_code"]
          created_at: string
          deleted_at: string | null
          id: string
          is_deleted: boolean
          name: string
          note: string | null
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          branch?: Database["public"]["Enums"]["branch_code"]
          created_at?: string
          deleted_at?: string | null
          id?: string
          is_deleted?: boolean
          name: string
          note?: string | null
          phone?: string | null
          updated_at?: string
        }
        Update: {
          branch?: Database["public"]["Enums"]["branch_code"]
          created_at?: string
          deleted_at?: string | null
          id?: string
          is_deleted?: boolean
          name?: string
          note?: string | null
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      vendors: {
        Row: {
          branch_scope: Database["public"]["Enums"]["branch_code"]
          category: string
          created_at: string
          deleted_at: string | null
          id: string
          is_deleted: boolean
          is_non_veg: boolean
          name: string
          opening_balance_paise: number
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          branch_scope: Database["public"]["Enums"]["branch_code"]
          category: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          is_deleted?: boolean
          is_non_veg?: boolean
          name: string
          opening_balance_paise?: number
          phone?: string | null
          updated_at?: string
        }
        Update: {
          branch_scope?: Database["public"]["Enums"]["branch_code"]
          category?: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          is_deleted?: boolean
          is_non_veg?: boolean
          name?: string
          opening_balance_paise?: number
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      weekly_audits: {
        Row: {
          branch: Database["public"]["Enums"]["branch_code"]
          cash_total_paise: number
          created_at: string
          deleted_at: string | null
          fixed_rent_share_paise: number
          id: string
          is_deleted: boolean
          net_profit_paise: number
          sheets_synced_at: string | null
          updated_at: string
          upi_total_paise: number
          vendor_spend_paise: number
          week_start_date: string
        }
        ComputedFields: never
        Insert: {
          branch: Database["public"]["Enums"]["branch_code"]
          cash_total_paise?: number
          created_at?: string
          deleted_at?: string | null
          fixed_rent_share_paise?: number
          id?: string
          is_deleted?: boolean
          net_profit_paise?: number
          sheets_synced_at?: string | null
          updated_at?: string
          upi_total_paise?: number
          vendor_spend_paise?: number
          week_start_date: string
        }
        Update: {
          branch?: Database["public"]["Enums"]["branch_code"]
          cash_total_paise?: number
          created_at?: string
          deleted_at?: string | null
          fixed_rent_share_paise?: number
          id?: string
          is_deleted?: boolean
          net_profit_paise?: number
          sheets_synced_at?: string | null
          updated_at?: string
          upi_total_paise?: number
          vendor_spend_paise?: number
          week_start_date?: string
        }
        Relationships: []
      }
      worker_advances: {
        Row: {
          advance_date: string
          amount_paise: number
          created_at: string
          deleted_at: string | null
          id: string
          is_deleted: boolean
          note: string | null
          payment_mode: string
          updated_at: string
          worker_id: string
        }
        ComputedFields: never
        Insert: {
          advance_date: string
          amount_paise: number
          created_at?: string
          deleted_at?: string | null
          id?: string
          is_deleted?: boolean
          note?: string | null
          payment_mode?: string
          updated_at?: string
          worker_id: string
        }
        Update: {
          advance_date?: string
          amount_paise?: number
          created_at?: string
          deleted_at?: string | null
          id?: string
          is_deleted?: boolean
          note?: string | null
          payment_mode?: string
          updated_at?: string
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "worker_advances_worker_id_fkey"
            columns: ["worker_id"]
            isOneToOne: false
            referencedRelation: "workers"
            referencedColumns: ["id"]
          },
        ]
      }
      worker_attendance: {
        Row: {
          attendance_date: string
          created_at: string
          id: string
          note: string | null
          status: string
          updated_at: string
          worker_id: string
        }
        ComputedFields: never
        Insert: {
          attendance_date: string
          created_at?: string
          id?: string
          note?: string | null
          status: string
          updated_at?: string
          worker_id: string
        }
        Update: {
          attendance_date?: string
          created_at?: string
          id?: string
          note?: string | null
          status?: string
          updated_at?: string
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "worker_attendance_worker_id_fkey"
            columns: ["worker_id"]
            isOneToOne: false
            referencedRelation: "workers"
            referencedColumns: ["id"]
          },
        ]
      }
      workers: {
        Row: {
          branch: Database["public"]["Enums"]["branch_code"]
          created_at: string
          deleted_at: string | null
          id: string
          is_active: boolean
          is_deleted: boolean
          monthly_salary_paise: number
          name: string
          paid_leaves_per_month: number
          phone: string | null
          role: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          branch?: Database["public"]["Enums"]["branch_code"]
          created_at?: string
          deleted_at?: string | null
          id?: string
          is_active?: boolean
          is_deleted?: boolean
          monthly_salary_paise: number
          name: string
          paid_leaves_per_month?: number
          phone?: string | null
          role?: string
          updated_at?: string
        }
        Update: {
          branch?: Database["public"]["Enums"]["branch_code"]
          created_at?: string
          deleted_at?: string | null
          id?: string
          is_active?: boolean
          is_deleted?: boolean
          monthly_salary_paise?: number
          name?: string
          paid_leaves_per_month?: number
          phone?: string | null
          role?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      v_customer_udhar_balances: {
        Row: {
          balance_due_paise: number | null
          branch: Database["public"]["Enums"]["branch_code"] | null
          customer_id: string | null
          entry_count: number | null
          last_entry_date: string | null
          name: string | null
          note: string | null
          phone: string | null
          total_charged_paise: number | null
          total_paid_paise: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_family_cash_custody: {
        Row: {
          cash_expenses_paise: number | null
          holder_key: string | null
          holder_label: string | null
          holder_type: string | null
          net_cash_paise: number | null
          sort_order: number | null
          transfers_in_paise: number | null
          transfers_out_paise: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_vendor_udhari_balances: {
        Row: {
          branch_scope: Database["public"]["Enums"]["branch_code"] | null
          category: string | null
          credit_bills_paise: number | null
          direct_paid_paise: number | null
          is_non_veg: boolean | null
          last_txn_date: string | null
          name: string | null
          opening_balance_paise: number | null
          outstanding_paise: number | null
          phone: string | null
          settlements_paise: number | null
          txn_count: number | null
          vendor_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      branch_code: "SHOP_69" | "SHOP_118" | "BOTH" | "STAFF_ROOM"
      day_rating: "sold_out" | "normal" | "heavy_leftover"
      diet_type: "pure_veg" | "upvas" | "non_veg"
      dish_status: "core" | "trial" | "seasonal" | "backup"
      dish_type: "nashta" | "dry_bhaji" | "gravy" | "dal" | "special" | "addon"
      meal_slot: "morning" | "afternoon" | "night"
      menu_scope: "shared_veg" | "SHOP_69" | "SHOP_118"
      override_action: "add" | "remove" | "replace"
      panchang_lock_level:
        | "hard_nv_lock"
        | "upvas_focus"
        | "festive_surge"
        | "soft_veg_day"
      payment_mode: "CASH" | "UPI" | "CREDIT_UDHARI" | "UDHARI_SETTLEMENT"
      staple_tag:
        | "lpg_cylinder"
        | "oil_tin"
        | "atta_sack"
        | "electricity_msedcl"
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
  public: {
    Enums: {
      branch_code: ["SHOP_69", "SHOP_118", "BOTH", "STAFF_ROOM"],
      day_rating: ["sold_out", "normal", "heavy_leftover"],
      diet_type: ["pure_veg", "upvas", "non_veg"],
      dish_status: ["core", "trial", "seasonal", "backup"],
      dish_type: ["nashta", "dry_bhaji", "gravy", "dal", "special", "addon"],
      meal_slot: ["morning", "afternoon", "night"],
      menu_scope: ["shared_veg", "SHOP_69", "SHOP_118"],
      override_action: ["add", "remove", "replace"],
      panchang_lock_level: [
        "hard_nv_lock",
        "upvas_focus",
        "festive_surge",
        "soft_veg_day",
      ],
      payment_mode: ["CASH", "UPI", "CREDIT_UDHARI", "UDHARI_SETTLEMENT"],
      staple_tag: [
        "lpg_cylinder",
        "oil_tin",
        "atta_sack",
        "electricity_msedcl",
      ],
    },
  },
} as const
