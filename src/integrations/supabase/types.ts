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
      integration_settings: {
        Row: {
          key: string
          updated_at: string
          value: string
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value: string
        }
        Update: {
          key?: string
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      leads: {
        Row: {
          ad: string | null
          adset: string | null
          advertising_blocked: boolean
          campaign: string | null
          city: string | null
          city_checked_at: string | null
          city_source: string | null
          click_id: string | null
          country: string | null
          created_at: string
          draft: Json | null
          email: string | null
          id: string
          ip: string | null
          landing: string | null
          last_activity: string
          name: string | null
          order_id: string | null
          page: string | null
          phone: string | null
          product: string | null
          region: string | null
          secret_hash: string | null
          seen_at: string | null
          source: string | null
          status: string
          ttclid: string | null
          ttp: string | null
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          ad?: string | null
          adset?: string | null
          advertising_blocked?: boolean
          campaign?: string | null
          city?: string | null
          city_checked_at?: string | null
          city_source?: string | null
          click_id?: string | null
          country?: string | null
          created_at?: string
          draft?: Json | null
          email?: string | null
          id: string
          ip?: string | null
          landing?: string | null
          last_activity?: string
          name?: string | null
          order_id?: string | null
          page?: string | null
          phone?: string | null
          product?: string | null
          region?: string | null
          secret_hash?: string | null
          seen_at?: string | null
          source?: string | null
          status?: string
          ttclid?: string | null
          ttp?: string | null
          user_agent?: string | null
        }
        Update: {
          ad?: string | null
          adset?: string | null
          advertising_blocked?: boolean
          campaign?: string | null
          city?: string | null
          city_checked_at?: string | null
          city_source?: string | null
          click_id?: string | null
          country?: string | null
          created_at?: string
          draft?: Json | null
          email?: string | null
          id?: string
          ip?: string | null
          landing?: string | null
          last_activity?: string
          name?: string | null
          order_id?: string | null
          page?: string | null
          phone?: string | null
          product?: string | null
          region?: string | null
          secret_hash?: string | null
          seen_at?: string | null
          source?: string | null
          status?: string
          ttclid?: string | null
          ttp?: string | null
          user_agent?: string | null
        }
        Relationships: []
      }
      payment_orders: {
        Row: {
          access_hash: string
          addons: NonNullable<Json>
          address: NonNullable<Json>
          advertising_blocked: boolean
          amount: number
          created_at: string
          customer: NonNullable<Json>
          dialog_result: string | null
          dialog_sent_at: string | null
          expires_at: string | null
          extra_helmets: NonNullable<Json>
          fulfillment_status: string
          gateway: string
          id: string
          lead_id: string | null
          option_name: string
          paid_at: string | null
          pix_code: string | null
          pix_image: string | null
          provider_id: string | null
          pushcut_sent_at: string | null
          quantity: number
          shipping: string
          status: string
          tiktok_result: string | null
          tiktok_sent_at: string | null
          trackfinder_result: string | null
          trackfinder_sent_at: string | null
          tracking_parameters: NonNullable<Json>
          updated_at: string
          utmify_enabled: boolean
          utmify_lock_token: string | null
          utmify_locked_until: string | null
          utmify_next_attempt_at: string | null
          utmify_refunded_at: string | null
          utmify_result: Json | null
          utmify_sent_status: string | null
          webhook_hash: string
        }
        ComputedFields: never
        Insert: {
          access_hash: string
          addons?: NonNullable<Json>
          address: NonNullable<Json>
          advertising_blocked?: boolean
          amount: number
          created_at?: string
          customer: NonNullable<Json>
          dialog_result?: string | null
          dialog_sent_at?: string | null
          expires_at?: string | null
          extra_helmets?: NonNullable<Json>
          fulfillment_status?: string
          gateway?: string
          id?: string
          lead_id?: string | null
          option_name: string
          paid_at?: string | null
          pix_code?: string | null
          pix_image?: string | null
          provider_id?: string | null
          pushcut_sent_at?: string | null
          quantity: number
          shipping?: string
          status?: string
          tiktok_result?: string | null
          tiktok_sent_at?: string | null
          trackfinder_result?: string | null
          trackfinder_sent_at?: string | null
          tracking_parameters?: NonNullable<Json>
          updated_at?: string
          utmify_enabled?: boolean
          utmify_lock_token?: string | null
          utmify_locked_until?: string | null
          utmify_next_attempt_at?: string | null
          utmify_refunded_at?: string | null
          utmify_result?: Json | null
          utmify_sent_status?: string | null
          webhook_hash: string
        }
        Update: {
          access_hash?: string
          addons?: NonNullable<Json>
          address?: NonNullable<Json>
          advertising_blocked?: boolean
          amount?: number
          created_at?: string
          customer?: NonNullable<Json>
          dialog_result?: string | null
          dialog_sent_at?: string | null
          expires_at?: string | null
          extra_helmets?: NonNullable<Json>
          fulfillment_status?: string
          gateway?: string
          id?: string
          lead_id?: string | null
          option_name?: string
          paid_at?: string | null
          pix_code?: string | null
          pix_image?: string | null
          provider_id?: string | null
          pushcut_sent_at?: string | null
          quantity?: number
          shipping?: string
          status?: string
          tiktok_result?: string | null
          tiktok_sent_at?: string | null
          trackfinder_result?: string | null
          trackfinder_sent_at?: string | null
          tracking_parameters?: NonNullable<Json>
          updated_at?: string
          utmify_enabled?: boolean
          utmify_lock_token?: string | null
          utmify_locked_until?: string | null
          utmify_next_attempt_at?: string | null
          utmify_refunded_at?: string | null
          utmify_result?: Json | null
          utmify_sent_status?: string | null
          webhook_hash?: string
        }
        Relationships: []
      }
      payment_receipt_requests: {
        Row: {
          access_hash: string
          created_at: string
          expires_at: string
          file_name: string | null
          id: string
          object_path: string | null
          order_id: string
          uploaded_at: string | null
        }
        ComputedFields: never
        Insert: {
          access_hash: string
          created_at?: string
          expires_at: string
          file_name?: string | null
          id?: string
          object_path?: string | null
          order_id: string
          uploaded_at?: string | null
        }
        Update: {
          access_hash?: string
          created_at?: string
          expires_at?: string
          file_name?: string | null
          id?: string
          object_path?: string | null
          order_id?: string
          uploaded_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payment_receipt_requests_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "payment_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_settings: {
        Row: {
          active_gateway: string
          gateway_fees: NonNullable<Json>
          id: number
          kirvus_next_poll_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active_gateway?: string
          gateway_fees?: NonNullable<Json>
          id?: number
          kirvus_next_poll_at?: string | null
          updated_at?: string
        }
        Update: {
          active_gateway?: string
          gateway_fees?: NonNullable<Json>
          id?: number
          kirvus_next_poll_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      pix_attempts: {
        Row: {
          created_at: string
          gateway: string
          id: string
          is_retry: boolean
          order_id: string | null
          outcome: string
          provider_ms: number | null
          reason: string | null
          total_ms: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          gateway: string
          id?: string
          is_retry?: boolean
          order_id?: string | null
          outcome: string
          provider_ms?: number | null
          reason?: string | null
          total_ms?: number
        }
        Update: {
          created_at?: string
          gateway?: string
          id?: string
          is_retry?: boolean
          order_id?: string | null
          outcome?: string
          provider_ms?: number | null
          reason?: string | null
          total_ms?: number
        }
        Relationships: []
      }
      tiktok_catalog: {
        Row: {
          product_id: string
          product_key: string
          sku_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          product_id?: string
          product_key: string
          sku_id?: string
          updated_at?: string
        }
        Update: {
          product_id?: string
          product_key?: string
          sku_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      claim_first_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      claim_utmify_order: {
        Args: { p_lock_token: string; p_order_id: string }
        Returns: {
          access_hash: string
          addons: NonNullable<Json>
          address: NonNullable<Json>
          advertising_blocked: boolean
          amount: number
          created_at: string
          customer: NonNullable<Json>
          dialog_result: string | null
          dialog_sent_at: string | null
          expires_at: string | null
          extra_helmets: NonNullable<Json>
          fulfillment_status: string
          gateway: string
          id: string
          lead_id: string | null
          option_name: string
          paid_at: string | null
          pix_code: string | null
          pix_image: string | null
          provider_id: string | null
          pushcut_sent_at: string | null
          quantity: number
          shipping: string
          status: string
          tiktok_result: string | null
          tiktok_sent_at: string | null
          trackfinder_result: string | null
          trackfinder_sent_at: string | null
          tracking_parameters: NonNullable<Json>
          updated_at: string
          utmify_enabled: boolean
          utmify_lock_token: string | null
          utmify_locked_until: string | null
          utmify_next_attempt_at: string | null
          utmify_refunded_at: string | null
          utmify_result: Json | null
          utmify_sent_status: string | null
          webhook_hash: string
        }[]
        SetofOptions: {
          from: "*"
          to: "payment_orders"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      complete_utmify_order: {
        Args: {
          p_complete: boolean
          p_lock_token: string
          p_order_id: string
          p_order_status: string
          p_result: Json
          p_sent_status: string
        }
        Returns: undefined
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      live_leads: { Args: Record<PropertyKey, never>; Returns: Json }
    }
    Enums: {
      app_role: "admin" | "user"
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
      app_role: ["admin", "user"],
    },
  },
} as const
