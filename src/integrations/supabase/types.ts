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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      account_requests: {
        Row: {
          admin_note: string | null
          created_at: string
          handled_at: string | null
          id: string
          kind: string
          reason: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          created_at?: string
          handled_at?: string | null
          id?: string
          kind: string
          reason?: string | null
          status?: string
          user_id?: string
        }
        Update: {
          admin_note?: string | null
          created_at?: string
          handled_at?: string | null
          id?: string
          kind?: string
          reason?: string | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      activity_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string | null
          details: Json | null
          entity_id: string | null
          entity_type: string | null
          id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string | null
          details?: Json | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string | null
          details?: Json | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
        }
        Relationships: []
      }
      ai_conversations: {
        Row: {
          created_at: string
          handed_off_to_human: boolean
          id: string
          is_archived: boolean
          last_message_at: string
          message_count: number
          mode: string
          summary: string | null
          title: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          handed_off_to_human?: boolean
          id?: string
          is_archived?: boolean
          last_message_at?: string
          message_count?: number
          mode?: string
          summary?: string | null
          title?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          handed_off_to_human?: boolean
          id?: string
          is_archived?: boolean
          last_message_at?: string
          message_count?: number
          mode?: string
          summary?: string | null
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_feedback: {
        Row: {
          comment: string | null
          conversation_id: string
          created_at: string
          id: string
          message_id: string
          rating: string
          review_status: string
          reviewed_at: string | null
          reviewed_by: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          conversation_id: string
          created_at?: string
          id?: string
          message_id: string
          rating: string
          review_status?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          user_id?: string
        }
        Update: {
          comment?: string | null
          conversation_id?: string
          created_at?: string
          id?: string
          message_id?: string
          rating?: string
          review_status?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_feedback_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "ai_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_feedback_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "ai_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_knowledge: {
        Row: {
          category: string | null
          content: string
          created_at: string
          id: string
          is_active: boolean
          sort_order: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          content: string
          created_at?: string
          id?: string
          is_active?: boolean
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          category?: string | null
          content?: string
          created_at?: string
          id?: string
          is_active?: boolean
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      ai_messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          id: string
          metadata: NonNullable<Json>
          model: string | null
          role: string
          status: string
          tokens_in: number | null
          tokens_out: number | null
          tool_calls: Json | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          model?: string | null
          role: string
          status?: string
          tokens_in?: number | null
          tokens_out?: number | null
          tool_calls?: Json | null
          user_id: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          model?: string | null
          role?: string
          status?: string
          tokens_in?: number | null
          tokens_out?: number | null
          tool_calls?: Json | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "ai_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_settings: {
        Row: {
          daily_limit_admin: number
          daily_limit_client: number
          disabled_actions: NonNullable<Json>
          disabled_message_ar: string
          disabled_message_en: string
          enabled: boolean
          id: number
          max_history_messages: number
          max_output_tokens: number
          model_name: string
          persona: string | null
          quick_questions: NonNullable<Json>
          system_prompt: string
          temperature: number
          updated_at: string
          updated_by: string | null
          welcome_message_ar: string
          welcome_message_en: string
        }
        ComputedFields: never
        Insert: {
          daily_limit_admin?: number
          daily_limit_client?: number
          disabled_actions?: NonNullable<Json>
          disabled_message_ar?: string
          disabled_message_en?: string
          enabled?: boolean
          id?: number
          max_history_messages?: number
          max_output_tokens?: number
          model_name?: string
          persona?: string | null
          quick_questions?: NonNullable<Json>
          system_prompt: string
          temperature?: number
          updated_at?: string
          updated_by?: string | null
          welcome_message_ar?: string
          welcome_message_en?: string
        }
        Update: {
          daily_limit_admin?: number
          daily_limit_client?: number
          disabled_actions?: NonNullable<Json>
          disabled_message_ar?: string
          disabled_message_en?: string
          enabled?: boolean
          id?: number
          max_history_messages?: number
          max_output_tokens?: number
          model_name?: string
          persona?: string | null
          quick_questions?: NonNullable<Json>
          system_prompt?: string
          temperature?: number
          updated_at?: string
          updated_by?: string | null
          welcome_message_ar?: string
          welcome_message_en?: string
        }
        Relationships: []
      }
      ai_usage_logs: {
        Row: {
          conversation_id: string | null
          created_at: string
          error_code: string | null
          error_message: string | null
          id: string
          kind: string
          latency_ms: number | null
          model: string | null
          status: string
          tokens_in: number
          tokens_out: number
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          conversation_id?: string | null
          created_at?: string
          error_code?: string | null
          error_message?: string | null
          id?: string
          kind?: string
          latency_ms?: number | null
          model?: string | null
          status?: string
          tokens_in?: number
          tokens_out?: number
          user_id?: string | null
        }
        Update: {
          conversation_id?: string | null
          created_at?: string
          error_code?: string | null
          error_message?: string | null
          id?: string
          kind?: string
          latency_ms?: number | null
          model?: string | null
          status?: string
          tokens_in?: number
          tokens_out?: number
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_usage_logs_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "ai_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_user_limits: {
        Row: {
          daily_limit: number
          note: string | null
          updated_at: string
          updated_by: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          daily_limit: number
          note?: string | null
          updated_at?: string
          updated_by?: string | null
          user_id: string
        }
        Update: {
          daily_limit?: number
          note?: string | null
          updated_at?: string
          updated_by?: string | null
          user_id?: string
        }
        Relationships: []
      }
      at_point_code_uses: {
        Row: {
          code: string
          code_id: string | null
          created_at: string
          discount_points: number
          id: string
          points_granted: number
          redemption_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          code: string
          code_id?: string | null
          created_at?: string
          discount_points?: number
          id?: string
          points_granted?: number
          redemption_id?: string | null
          user_id: string
        }
        Update: {
          code?: string
          code_id?: string | null
          created_at?: string
          discount_points?: number
          id?: string
          points_granted?: number
          redemption_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "at_point_code_uses_code_id_fkey"
            columns: ["code_id"]
            isOneToOne: false
            referencedRelation: "at_point_codes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "at_point_code_uses_redemption_id_fkey"
            columns: ["redemption_id"]
            isOneToOne: false
            referencedRelation: "at_point_redemptions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "at_point_code_uses_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      at_point_codes: {
        Row: {
          batch: string | null
          code: string
          created_at: string
          discount_type: string | null
          discount_value: number | null
          ends_at: string | null
          id: string
          is_active: boolean
          kind: string
          max_uses: number | null
          max_uses_per_user: number
          min_order_points: number | null
          note: string | null
          package_id: string | null
          points: number | null
          service_ids: string[] | null
          stackable: boolean
          starts_at: string | null
          user_id: string | null
          uses_count: number
        }
        ComputedFields: never
        Insert: {
          batch?: string | null
          code: string
          created_at?: string
          discount_type?: string | null
          discount_value?: number | null
          ends_at?: string | null
          id?: string
          is_active?: boolean
          kind: string
          max_uses?: number | null
          max_uses_per_user?: number
          min_order_points?: number | null
          note?: string | null
          package_id?: string | null
          points?: number | null
          service_ids?: string[] | null
          stackable?: boolean
          starts_at?: string | null
          user_id?: string | null
          uses_count?: number
        }
        Update: {
          batch?: string | null
          code?: string
          created_at?: string
          discount_type?: string | null
          discount_value?: number | null
          ends_at?: string | null
          id?: string
          is_active?: boolean
          kind?: string
          max_uses?: number | null
          max_uses_per_user?: number
          min_order_points?: number | null
          note?: string | null
          package_id?: string | null
          points?: number | null
          service_ids?: string[] | null
          stackable?: boolean
          starts_at?: string | null
          user_id?: string | null
          uses_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "at_point_codes_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "at_point_packages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "at_point_codes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      at_point_earn_rules: {
        Row: {
          is_enabled: boolean
          key: string
          points: number
        }
        ComputedFields: never
        Insert: {
          is_enabled?: boolean
          key: string
          points?: number
        }
        Update: {
          is_enabled?: boolean
          key?: string
          points?: number
        }
        Relationships: []
      }
      at_point_offers: {
        Row: {
          created_at: string
          description_ar: string | null
          description_en: string | null
          discount_type: string
          discount_value: number
          ends_at: string | null
          id: string
          image_url: string | null
          is_active: boolean
          max_uses: number | null
          service_ids: string[] | null
          stackable: boolean
          starts_at: string | null
          title_ar: string
          title_en: string | null
          uses_count: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description_ar?: string | null
          description_en?: string | null
          discount_type: string
          discount_value: number
          ends_at?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          max_uses?: number | null
          service_ids?: string[] | null
          stackable?: boolean
          starts_at?: string | null
          title_ar: string
          title_en?: string | null
          uses_count?: number
        }
        Update: {
          created_at?: string
          description_ar?: string | null
          description_en?: string | null
          discount_type?: string
          discount_value?: number
          ends_at?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          max_uses?: number | null
          service_ids?: string[] | null
          stackable?: boolean
          starts_at?: string | null
          title_ar?: string
          title_en?: string | null
          uses_count?: number
        }
        Relationships: []
      }
      at_point_package_orders: {
        Row: {
          admin_note: string | null
          created_at: string
          currency: string | null
          handled_at: string | null
          handled_by: string | null
          id: string
          order_number: number
          package_id: string | null
          package_name: string
          payment_note: string | null
          points: number
          price: number | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          created_at?: string
          currency?: string | null
          handled_at?: string | null
          handled_by?: string | null
          id?: string
          order_number?: never
          package_id?: string | null
          package_name: string
          payment_note?: string | null
          points: number
          price?: number | null
          status?: string
          user_id: string
        }
        Update: {
          admin_note?: string | null
          created_at?: string
          currency?: string | null
          handled_at?: string | null
          handled_by?: string | null
          id?: string
          order_number?: never
          package_id?: string | null
          package_name?: string
          payment_note?: string | null
          points?: number
          price?: number | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "at_point_package_orders_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "at_point_packages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "at_point_package_orders_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      at_point_packages: {
        Row: {
          bonus_points: number
          color: string | null
          created_at: string
          currency: string
          features: NonNullable<Json>
          id: string
          is_active: boolean
          max_per_user: number | null
          name_ar: string
          name_en: string | null
          points: number
          price: number | null
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          bonus_points?: number
          color?: string | null
          created_at?: string
          currency?: string
          features?: NonNullable<Json>
          id?: string
          is_active?: boolean
          max_per_user?: number | null
          name_ar: string
          name_en?: string | null
          points: number
          price?: number | null
          sort_order?: number
        }
        Update: {
          bonus_points?: number
          color?: string | null
          created_at?: string
          currency?: string
          features?: NonNullable<Json>
          id?: string
          is_active?: boolean
          max_per_user?: number | null
          name_ar?: string
          name_en?: string | null
          points?: number
          price?: number | null
          sort_order?: number
        }
        Relationships: []
      }
      at_point_redemptions: {
        Row: {
          admin_note: string | null
          base_points: number
          code_id: string | null
          created_at: string
          delivery_url: string | null
          details: string | null
          discount_points: number
          handled_at: string | null
          handled_by: string | null
          id: string
          offer_id: string | null
          order_number: number
          points: number
          request_key: string
          service_id: string | null
          service_title: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          base_points: number
          code_id?: string | null
          created_at?: string
          delivery_url?: string | null
          details?: string | null
          discount_points?: number
          handled_at?: string | null
          handled_by?: string | null
          id?: string
          offer_id?: string | null
          order_number?: never
          points: number
          request_key: string
          service_id?: string | null
          service_title: string
          status?: string
          user_id: string
        }
        Update: {
          admin_note?: string | null
          base_points?: number
          code_id?: string | null
          created_at?: string
          delivery_url?: string | null
          details?: string | null
          discount_points?: number
          handled_at?: string | null
          handled_by?: string | null
          id?: string
          offer_id?: string | null
          order_number?: never
          points?: number
          request_key?: string
          service_id?: string | null
          service_title?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "at_point_redemptions_code_id_fkey"
            columns: ["code_id"]
            isOneToOne: false
            referencedRelation: "at_point_codes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "at_point_redemptions_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "at_point_offers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "at_point_redemptions_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "at_point_services"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "at_point_redemptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      at_point_services: {
        Row: {
          category: string
          created_at: string
          description_ar: string | null
          description_en: string | null
          id: string
          image_url: string | null
          is_active: boolean
          points_price: number
          preview_url: string | null
          sort_order: number
          title_ar: string
          title_en: string | null
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          description_ar?: string | null
          description_en?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          points_price: number
          preview_url?: string | null
          sort_order?: number
          title_ar: string
          title_en?: string | null
        }
        Update: {
          category?: string
          created_at?: string
          description_ar?: string | null
          description_en?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          points_price?: number
          preview_url?: string | null
          sort_order?: number
          title_ar?: string
          title_en?: string | null
        }
        Relationships: []
      }
      at_point_settings: {
        Row: {
          id: number
          is_enabled: boolean
          max_balance: number | null
          name_ar: string
          name_en: string
          new_customer_days: number
          policy_ar: string | null
          policy_en: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          id?: number
          is_enabled?: boolean
          max_balance?: number | null
          name_ar?: string
          name_en?: string
          new_customer_days?: number
          policy_ar?: string | null
          policy_en?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: number
          is_enabled?: boolean
          max_balance?: number | null
          name_ar?: string
          name_en?: string
          new_customer_days?: number
          policy_ar?: string | null
          policy_en?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      at_point_task_submissions: {
        Row: {
          admin_note: string | null
          created_at: string
          id: string
          proof: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          task_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          created_at?: string
          id?: string
          proof: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          task_id: string
          user_id: string
        }
        Update: {
          admin_note?: string | null
          created_at?: string
          id?: string
          proof?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          task_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "at_point_task_submissions_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "at_point_tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "at_point_task_submissions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      at_point_tasks: {
        Row: {
          created_at: string
          id: string
          instructions_ar: string | null
          instructions_en: string | null
          is_active: boolean
          platform: string | null
          points: number
          sort_order: number
          title_ar: string
          title_en: string | null
          url: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          instructions_ar?: string | null
          instructions_en?: string | null
          is_active?: boolean
          platform?: string | null
          points: number
          sort_order?: number
          title_ar: string
          title_en?: string | null
          url?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          instructions_ar?: string | null
          instructions_en?: string | null
          is_active?: boolean
          platform?: string | null
          points?: number
          sort_order?: number
          title_ar?: string
          title_en?: string | null
          url?: string | null
        }
        Relationships: []
      }
      at_point_transactions: {
        Row: {
          admin_id: string | null
          balance_after: number
          created_at: string
          dedupe_key: string | null
          id: string
          points: number
          reason: string | null
          source: string
          source_id: string | null
          tx_number: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_id?: string | null
          balance_after: number
          created_at?: string
          dedupe_key?: string | null
          id?: string
          points: number
          reason?: string | null
          source: string
          source_id?: string | null
          tx_number?: never
          user_id: string
        }
        Update: {
          admin_id?: string | null
          balance_after?: number
          created_at?: string
          dedupe_key?: string | null
          id?: string
          points?: number
          reason?: string | null
          source?: string
          source_id?: string | null
          tx_number?: never
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "at_point_transactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      at_point_wallets: {
        Row: {
          balance: number
          earned_total: number
          frozen_reason: string | null
          is_frozen: boolean
          referred_by: string | null
          spent_total: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          balance?: number
          earned_total?: number
          frozen_reason?: string | null
          is_frozen?: boolean
          referred_by?: string | null
          spent_total?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          balance?: number
          earned_total?: number
          frozen_reason?: string | null
          is_frozen?: boolean
          referred_by?: string | null
          spent_total?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "at_point_wallets_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_messages: {
        Row: {
          created_at: string | null
          email: string
          id: string
          message: string
          name: string
          phone: string | null
          subject: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          email: string
          id?: string
          message: string
          name: string
          phone?: string | null
          subject?: string | null
        }
        Update: {
          created_at?: string | null
          email?: string
          id?: string
          message?: string
          name?: string
          phone?: string | null
          subject?: string | null
        }
        Relationships: []
      }
      creator_access: {
        Row: {
          creator_id: string
          expires_at: string
          issued_at: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          creator_id: string
          expires_at: string
          issued_at?: string
          token_hash: string
        }
        Update: {
          creator_id?: string
          expires_at?: string
          issued_at?: string
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "creator_access_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: true
            referencedRelation: "creators"
            referencedColumns: ["id"]
          },
        ]
      }
      creator_attributions: {
        Row: {
          client_id: string
          created_at: string
          creator_id: string
          first_creator_id: string
          first_source: string | null
          first_touch_at: string
          last_creator_id: string
          last_source: string | null
          last_touch_at: string
          method: string
          new_account: boolean
          registered_at: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          creator_id: string
          first_creator_id: string
          first_source?: string | null
          first_touch_at: string
          last_creator_id: string
          last_source?: string | null
          last_touch_at: string
          method: string
          new_account: boolean
          registered_at: string
        }
        Update: {
          client_id?: string
          created_at?: string
          creator_id?: string
          first_creator_id?: string
          first_source?: string | null
          first_touch_at?: string
          last_creator_id?: string
          last_source?: string | null
          last_touch_at?: string
          method?: string
          new_account?: boolean
          registered_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "creator_attributions_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "creator_attributions_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "creators"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "creator_attributions_first_creator_id_fkey"
            columns: ["first_creator_id"]
            isOneToOne: false
            referencedRelation: "creators"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "creator_attributions_last_creator_id_fkey"
            columns: ["last_creator_id"]
            isOneToOne: false
            referencedRelation: "creators"
            referencedColumns: ["id"]
          },
        ]
      }
      creator_audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          creator_id: string | null
          details: NonNullable<Json>
          entity_id: string | null
          id: number
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          creator_id?: string | null
          details?: NonNullable<Json>
          entity_id?: string | null
          id?: never
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          creator_id?: string | null
          details?: NonNullable<Json>
          entity_id?: string | null
          id?: never
        }
        Relationships: []
      }
      creator_private: {
        Row: {
          id: number
          ip_salt: string
        }
        ComputedFields: never
        Insert: {
          id?: number
          ip_salt?: string
        }
        Update: {
          id?: number
          ip_salt?: string
        }
        Relationships: []
      }
      creator_requests: {
        Row: {
          client_id: string
          code_creator_id: string | null
          created_at: string
          creator_id: string
          discount_code: string | null
          discount_percent: number | null
          request_id: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          code_creator_id?: string | null
          created_at?: string
          creator_id: string
          discount_code?: string | null
          discount_percent?: number | null
          request_id: string
        }
        Update: {
          client_id?: string
          code_creator_id?: string | null
          created_at?: string
          creator_id?: string
          discount_code?: string | null
          discount_percent?: number | null
          request_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "creator_requests_code_creator_id_fkey"
            columns: ["code_creator_id"]
            isOneToOne: false
            referencedRelation: "creators"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "creator_requests_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "creators"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "creator_requests_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: true
            referencedRelation: "requests"
            referencedColumns: ["id"]
          },
        ]
      }
      creator_sales: {
        Row: {
          amount: number
          client_id: string
          commission_amount: number
          commission_percent: number
          confirmed_at: string
          confirmed_by: string | null
          cost: number
          created_at: string
          creator_id: string
          currency: string | null
          payment_id: string
          project_id: string | null
          request_id: string | null
          reversed_at: string | null
          reversed_by: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          client_id: string
          commission_amount: number
          commission_percent: number
          confirmed_at: string
          confirmed_by?: string | null
          cost?: number
          created_at?: string
          creator_id: string
          currency?: string | null
          payment_id: string
          project_id?: string | null
          request_id?: string | null
          reversed_at?: string | null
          reversed_by?: string | null
          status?: string
        }
        Update: {
          amount?: number
          client_id?: string
          commission_amount?: number
          commission_percent?: number
          confirmed_at?: string
          confirmed_by?: string | null
          cost?: number
          created_at?: string
          creator_id?: string
          currency?: string | null
          payment_id?: string
          project_id?: string | null
          request_id?: string | null
          reversed_at?: string | null
          reversed_by?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "creator_sales_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "creators"
            referencedColumns: ["id"]
          },
        ]
      }
      creator_settings: {
        Row: {
          id: number
          suspend_disables_code: boolean
          suspend_disables_link: boolean
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          id?: number
          suspend_disables_code?: boolean
          suspend_disables_link?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: number
          suspend_disables_code?: boolean
          suspend_disables_link?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      creator_visits: {
        Row: {
          client_id: string | null
          created_at: string
          creator_id: string
          id: number
          ip_hash: string | null
          landing_path: string | null
          source: string | null
          visitor_key: string
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          created_at?: string
          creator_id: string
          id?: never
          ip_hash?: string | null
          landing_path?: string | null
          source?: string | null
          visitor_key: string
        }
        Update: {
          client_id?: string | null
          created_at?: string
          creator_id?: string
          id?: never
          ip_hash?: string | null
          landing_path?: string | null
          source?: string | null
          visitor_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "creator_visits_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "creator_visits_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "creators"
            referencedColumns: ["id"]
          },
        ]
      }
      creators: {
        Row: {
          attribution_days: number
          claimed_at: string | null
          commission_percent: number
          contact: string | null
          created_at: string
          created_by: string | null
          discount_code: string
          discount_percent: number
          id: string
          link_revoked: boolean
          name: string
          platform: string
          ref_code: string
          social_url: string | null
          status: string
          updated_at: string
          user_id: string | null
          creator_code_active: boolean | null
          creator_link_active: boolean | null
        }
        ComputedFields: "creator_code_active" | "creator_link_active"
        Insert: {
          attribution_days?: number
          claimed_at?: string | null
          commission_percent?: number
          contact?: string | null
          created_at?: string
          created_by?: string | null
          discount_code: string
          discount_percent?: number
          id?: string
          link_revoked?: boolean
          name: string
          platform?: string
          ref_code: string
          social_url?: string | null
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          attribution_days?: number
          claimed_at?: string | null
          commission_percent?: number
          contact?: string | null
          created_at?: string
          created_by?: string | null
          discount_code?: string
          discount_percent?: number
          id?: string
          link_revoked?: boolean
          name?: string
          platform?: string
          ref_code?: string
          social_url?: string | null
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "creators_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_business_profiles: {
        Row: {
          about: string | null
          address: string | null
          business_type: string | null
          commercial_register: string | null
          company_name: string | null
          current_site_url: string | null
          design_preferences: string | null
          industry: string | null
          interested_services: string[]
          job_title: string | null
          logo_url: string | null
          official_email: string | null
          phone: string | null
          social_links: NonNullable<Json>
          target_audience: string | null
          tax_number: string | null
          updated_at: string
          user_id: string
          website: string | null
        }
        ComputedFields: never
        Insert: {
          about?: string | null
          address?: string | null
          business_type?: string | null
          commercial_register?: string | null
          company_name?: string | null
          current_site_url?: string | null
          design_preferences?: string | null
          industry?: string | null
          interested_services?: string[]
          job_title?: string | null
          logo_url?: string | null
          official_email?: string | null
          phone?: string | null
          social_links?: NonNullable<Json>
          target_audience?: string | null
          tax_number?: string | null
          updated_at?: string
          user_id?: string
          website?: string | null
        }
        Update: {
          about?: string | null
          address?: string | null
          business_type?: string | null
          commercial_register?: string | null
          company_name?: string | null
          current_site_url?: string | null
          design_preferences?: string | null
          industry?: string | null
          interested_services?: string[]
          job_title?: string | null
          logo_url?: string | null
          official_email?: string | null
          phone?: string | null
          social_links?: NonNullable<Json>
          target_audience?: string | null
          tax_number?: string | null
          updated_at?: string
          user_id?: string
          website?: string | null
        }
        Relationships: []
      }
      deliveries: {
        Row: {
          client_approved: boolean | null
          created_at: string | null
          id: string
          notes: string | null
          preview_url: string | null
          project_id: string
          version_type: string
        }
        ComputedFields: never
        Insert: {
          client_approved?: boolean | null
          created_at?: string | null
          id?: string
          notes?: string | null
          preview_url?: string | null
          project_id: string
          version_type: string
        }
        Update: {
          client_approved?: boolean | null
          created_at?: string | null
          id?: string
          notes?: string | null
          preview_url?: string | null
          project_id?: string
          version_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "deliveries_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      faqs: {
        Row: {
          answer_ar: string
          answer_en: string | null
          id: string
          question_ar: string
          question_en: string | null
          sort_order: number | null
        }
        ComputedFields: never
        Insert: {
          answer_ar: string
          answer_en?: string | null
          id?: string
          question_ar: string
          question_en?: string | null
          sort_order?: number | null
        }
        Update: {
          answer_ar?: string
          answer_en?: string | null
          id?: string
          question_ar?: string
          question_en?: string | null
          sort_order?: number | null
        }
        Relationships: []
      }
      messages: {
        Row: {
          body: string
          created_at: string | null
          id: string
          is_read: boolean | null
          project_id: string | null
          request_id: string | null
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string | null
          id?: string
          is_read?: boolean | null
          project_id?: string | null
          request_id?: string | null
          sender_id: string
        }
        Update: {
          body?: string
          created_at?: string | null
          id?: string
          is_read?: boolean | null
          project_id?: string | null
          request_id?: string | null
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "requests"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_preferences: {
        Row: {
          category: string
          in_app: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category: string
          in_app?: boolean
          user_id?: string
        }
        Update: {
          category?: string
          in_app?: boolean
          user_id?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string | null
          category: string | null
          created_at: string | null
          id: string
          is_read: boolean | null
          link: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          category?: string | null
          created_at?: string | null
          id?: string
          is_read?: boolean | null
          link?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string | null
          category?: string | null
          created_at?: string | null
          id?: string
          is_read?: boolean | null
          link?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      package_addons: {
        Row: {
          created_at: string
          currency: string
          id: string
          is_published: boolean
          price: number
          price_from: boolean
          sort_order: number
          title_ar: string
          title_en: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          currency?: string
          id?: string
          is_published?: boolean
          price: number
          price_from?: boolean
          sort_order?: number
          title_ar: string
          title_en?: string | null
        }
        Update: {
          created_at?: string
          currency?: string
          id?: string
          is_published?: boolean
          price?: number
          price_from?: boolean
          sort_order?: number
          title_ar?: string
          title_en?: string | null
        }
        Relationships: []
      }
      package_orders: {
        Row: {
          addons: NonNullable<Json>
          created_at: string
          currency: string | null
          discount_percent: number
          id: string
          order_number: number
          package_id: string | null
          package_name: string
          pay_method: string
          points_paid: number
          price: number | null
          promotion_id: string | null
          refunded: boolean
          regular_price: number | null
          request_id: string | null
          request_key: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          addons?: NonNullable<Json>
          created_at?: string
          currency?: string | null
          discount_percent?: number
          id?: string
          order_number?: never
          package_id?: string | null
          package_name: string
          pay_method: string
          points_paid?: number
          price?: number | null
          promotion_id?: string | null
          refunded?: boolean
          regular_price?: number | null
          request_id?: string | null
          request_key: string
          user_id: string
        }
        Update: {
          addons?: NonNullable<Json>
          created_at?: string
          currency?: string | null
          discount_percent?: number
          id?: string
          order_number?: never
          package_id?: string | null
          package_name?: string
          pay_method?: string
          points_paid?: number
          price?: number | null
          promotion_id?: string | null
          refunded?: boolean
          regular_price?: number | null
          request_id?: string | null
          request_key?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "package_orders_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "package_orders_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "package_orders_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      package_price_log: {
        Row: {
          changed_by: string | null
          created_at: string
          field: string
          id: string
          new_value: number | null
          note: string | null
          old_value: number | null
          package_id: string | null
          package_name: string
        }
        ComputedFields: never
        Insert: {
          changed_by?: string | null
          created_at?: string
          field: string
          id?: string
          new_value?: number | null
          note?: string | null
          old_value?: number | null
          package_id?: string | null
          package_name: string
        }
        Update: {
          changed_by?: string | null
          created_at?: string
          field?: string
          id?: string
          new_value?: number | null
          note?: string | null
          old_value?: number | null
          package_id?: string | null
          package_name?: string
        }
        Relationships: []
      }
      package_promotion_items: {
        Row: {
          created_at: string
          id: string
          package_id: string
          promo_price: number
          promotion_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          package_id: string
          promo_price: number
          promotion_id: string
        }
        Update: {
          created_at?: string
          id?: string
          package_id?: string
          promo_price?: number
          promotion_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "package_promotion_items_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "package_promotion_items_promotion_id_fkey"
            columns: ["promotion_id"]
            isOneToOne: false
            referencedRelation: "package_promotions"
            referencedColumns: ["id"]
          },
        ]
      }
      package_promotions: {
        Row: {
          accent: string
          badge_ar: string | null
          badge_en: string | null
          countdown: string
          created_at: string
          description_ar: string | null
          description_en: string | null
          ends_at: string | null
          id: string
          is_active: boolean
          max_orders: number | null
          name: string
          orders_count: number
          show_banner: boolean
          starts_at: string
          style: string
          title_ar: string | null
          title_en: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accent?: string
          badge_ar?: string | null
          badge_en?: string | null
          countdown?: string
          created_at?: string
          description_ar?: string | null
          description_en?: string | null
          ends_at?: string | null
          id?: string
          is_active?: boolean
          max_orders?: number | null
          name: string
          orders_count?: number
          show_banner?: boolean
          starts_at?: string
          style?: string
          title_ar?: string | null
          title_en?: string | null
          updated_at?: string
        }
        Update: {
          accent?: string
          badge_ar?: string | null
          badge_en?: string | null
          countdown?: string
          created_at?: string
          description_ar?: string | null
          description_en?: string | null
          ends_at?: string | null
          id?: string
          is_active?: boolean
          max_orders?: number | null
          name?: string
          orders_count?: number
          show_banner?: boolean
          starts_at?: string
          style?: string
          title_ar?: string | null
          title_en?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      packages: {
        Row: {
          badge_ar: string | null
          badge_en: string | null
          created_at: string
          cta_ar: string | null
          cta_en: string | null
          currency: string
          delivery_days: number | null
          delivery_days_max: number | null
          description_ar: string | null
          description_en: string | null
          discount_percent: number
          features: Json | null
          features_en: NonNullable<Json>
          features_key: NonNullable<Json>
          id: string
          image_url: string | null
          includes_domain: boolean
          includes_hosting: boolean
          is_featured: boolean
          is_published: boolean | null
          name: string
          name_en: string | null
          not_included: NonNullable<Json>
          not_included_en: NonNullable<Json>
          pages_count: number | null
          payment_mode: string
          points_price: number | null
          price: number | null
          price_from: boolean
          referral_bonus_points: number | null
          revision_rounds: number | null
          sort_order: number
          support_days: number | null
          tagline_ar: string | null
          tagline_en: string | null
        }
        ComputedFields: never
        Insert: {
          badge_ar?: string | null
          badge_en?: string | null
          created_at?: string
          cta_ar?: string | null
          cta_en?: string | null
          currency?: string
          delivery_days?: number | null
          delivery_days_max?: number | null
          description_ar?: string | null
          description_en?: string | null
          discount_percent?: number
          features?: Json | null
          features_en?: NonNullable<Json>
          features_key?: NonNullable<Json>
          id?: string
          image_url?: string | null
          includes_domain?: boolean
          includes_hosting?: boolean
          is_featured?: boolean
          is_published?: boolean | null
          name: string
          name_en?: string | null
          not_included?: NonNullable<Json>
          not_included_en?: NonNullable<Json>
          pages_count?: number | null
          payment_mode?: string
          points_price?: number | null
          price?: number | null
          price_from?: boolean
          referral_bonus_points?: number | null
          revision_rounds?: number | null
          sort_order?: number
          support_days?: number | null
          tagline_ar?: string | null
          tagline_en?: string | null
        }
        Update: {
          badge_ar?: string | null
          badge_en?: string | null
          created_at?: string
          cta_ar?: string | null
          cta_en?: string | null
          currency?: string
          delivery_days?: number | null
          delivery_days_max?: number | null
          description_ar?: string | null
          description_en?: string | null
          discount_percent?: number
          features?: Json | null
          features_en?: NonNullable<Json>
          features_key?: NonNullable<Json>
          id?: string
          image_url?: string | null
          includes_domain?: boolean
          includes_hosting?: boolean
          is_featured?: boolean
          is_published?: boolean | null
          name?: string
          name_en?: string | null
          not_included?: NonNullable<Json>
          not_included_en?: NonNullable<Json>
          pages_count?: number | null
          payment_mode?: string
          points_price?: number | null
          price?: number | null
          price_from?: boolean
          referral_bonus_points?: number | null
          revision_rounds?: number | null
          sort_order?: number
          support_days?: number | null
          tagline_ar?: string | null
          tagline_en?: string | null
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount: number
          client_id: string
          confirmed_at: string | null
          confirmed_by: string | null
          created_at: string | null
          currency: string | null
          gateway_ref: string | null
          id: string
          method: string
          project_id: string
          proof_url: string | null
          status: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          client_id: string
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string | null
          currency?: string | null
          gateway_ref?: string | null
          id?: string
          method: string
          project_id: string
          proof_url?: string | null
          status?: string | null
        }
        Update: {
          amount?: number
          client_id?: string
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string | null
          currency?: string | null
          gateway_ref?: string | null
          id?: string
          method?: string
          project_id?: string
          proof_url?: string | null
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      portfolio_items: {
        Row: {
          category: string | null
          id: string
          image_url: string | null
          is_published: boolean | null
          live_url: string | null
          summary: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          id?: string
          image_url?: string | null
          is_published?: boolean | null
          live_url?: string | null
          summary?: string | null
          title: string
        }
        Update: {
          category?: string | null
          id?: string
          image_url?: string | null
          is_published?: boolean | null
          live_url?: string | null
          summary?: string | null
          title?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          account_status: string | null
          account_type: string
          avatar_url: string | null
          bio: string | null
          city: string | null
          country: string | null
          created_at: string | null
          customer_number: number
          display_name: string | null
          first_name: string | null
          full_name: string
          id: string
          language: string | null
          last_name: string | null
          phone: string | null
          theme: string | null
          timezone: string | null
          username: string | null
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          account_status?: string | null
          account_type?: string
          avatar_url?: string | null
          bio?: string | null
          city?: string | null
          country?: string | null
          created_at?: string | null
          customer_number?: number
          display_name?: string | null
          first_name?: string | null
          full_name: string
          id: string
          language?: string | null
          last_name?: string | null
          phone?: string | null
          theme?: string | null
          timezone?: string | null
          username?: string | null
          whatsapp?: string | null
        }
        Update: {
          account_status?: string | null
          account_type?: string
          avatar_url?: string | null
          bio?: string | null
          city?: string | null
          country?: string | null
          created_at?: string | null
          customer_number?: number
          display_name?: string | null
          first_name?: string | null
          full_name?: string
          id?: string
          language?: string | null
          last_name?: string | null
          phone?: string | null
          theme?: string | null
          timezone?: string | null
          username?: string | null
          whatsapp?: string | null
        }
        Relationships: []
      }
      projects: {
        Row: {
          client_id: string
          created_at: string | null
          due_date: string | null
          final_url: string | null
          id: string
          preview_url: string | null
          progress: number | null
          project_number: string
          request_id: string | null
          start_date: string | null
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string | null
          due_date?: string | null
          final_url?: string | null
          id?: string
          preview_url?: string | null
          progress?: number | null
          project_number: string
          request_id?: string | null
          start_date?: string | null
          status?: string
          title: string
        }
        Update: {
          client_id?: string
          created_at?: string | null
          due_date?: string | null
          final_url?: string | null
          id?: string
          preview_url?: string | null
          progress?: number | null
          project_number?: string
          request_id?: string | null
          start_date?: string | null
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "requests"
            referencedColumns: ["id"]
          },
        ]
      }
      referral_campaigns: {
        Row: {
          created_at: string
          ends_at: string | null
          id: string
          inviter_points: number
          is_active: boolean
          name: string
          starts_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ends_at?: string | null
          id?: string
          inviter_points: number
          is_active?: boolean
          name: string
          starts_at?: string | null
        }
        Update: {
          created_at?: string
          ends_at?: string | null
          id?: string
          inviter_points?: number
          is_active?: boolean
          name?: string
          starts_at?: string | null
        }
        Relationships: []
      }
      referral_codes: {
        Row: {
          code: string
          is_active: boolean
          issued_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          code: string
          is_active?: boolean
          issued_at?: string
          user_id: string
        }
        Update: {
          code?: string
          is_active?: boolean
          issued_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "referral_codes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      referral_settings: {
        Row: {
          first_purchase_points: number
          id: number
          inviter_points: number
          is_enabled: boolean
          link_valid_days: number | null
          manual_review: boolean
          max_per_user: number | null
          require_confirmed: boolean
          terms_ar: string | null
          terms_en: string | null
          updated_at: string
          updated_by: string | null
          welcome_enabled: boolean
          welcome_points: number
        }
        ComputedFields: never
        Insert: {
          first_purchase_points?: number
          id?: number
          inviter_points?: number
          is_enabled?: boolean
          link_valid_days?: number | null
          manual_review?: boolean
          max_per_user?: number | null
          require_confirmed?: boolean
          terms_ar?: string | null
          terms_en?: string | null
          updated_at?: string
          updated_by?: string | null
          welcome_enabled?: boolean
          welcome_points?: number
        }
        Update: {
          first_purchase_points?: number
          id?: number
          inviter_points?: number
          is_enabled?: boolean
          link_valid_days?: number | null
          manual_review?: boolean
          max_per_user?: number | null
          require_confirmed?: boolean
          terms_ar?: string | null
          terms_en?: string | null
          updated_at?: string
          updated_by?: string | null
          welcome_enabled?: boolean
          welcome_points?: number
        }
        Relationships: []
      }
      referral_visits: {
        Row: {
          code: string
          created_at: string
          id: string
          owner_id: string
          source: string | null
          visitor_key: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          id?: string
          owner_id: string
          source?: string | null
          visitor_key: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          owner_id?: string
          source?: string | null
          visitor_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "referral_visits_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      referrals: {
        Row: {
          campaign_id: string | null
          code: string
          decided_at: string | null
          decided_by: string | null
          id: string
          invited_id: string
          owner_id: string
          points: number
          purchase_at: string | null
          purchase_points: number
          reason: string | null
          referral_number: number
          registered_at: string
          source: string | null
          status: string
          visited_at: string | null
          welcome_points: number
        }
        ComputedFields: never
        Insert: {
          campaign_id?: string | null
          code: string
          decided_at?: string | null
          decided_by?: string | null
          id?: string
          invited_id: string
          owner_id: string
          points?: number
          purchase_at?: string | null
          purchase_points?: number
          reason?: string | null
          referral_number?: never
          registered_at?: string
          source?: string | null
          status?: string
          visited_at?: string | null
          welcome_points?: number
        }
        Update: {
          campaign_id?: string | null
          code?: string
          decided_at?: string | null
          decided_by?: string | null
          id?: string
          invited_id?: string
          owner_id?: string
          points?: number
          purchase_at?: string | null
          purchase_points?: number
          reason?: string | null
          referral_number?: never
          registered_at?: string
          source?: string | null
          status?: string
          visited_at?: string | null
          welcome_points?: number
        }
        Relationships: [
          {
            foreignKeyName: "referrals_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "referral_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referrals_invited_id_fkey"
            columns: ["invited_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referrals_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      requests: {
        Row: {
          admin_notes: string | null
          budget_max: number | null
          budget_min: number | null
          client_id: string
          created_at: string | null
          currency: string | null
          description: string | null
          design_prefs: Json | null
          id: string
          package_id: string | null
          quoted_days: number | null
          quoted_price: number | null
          rejection_reason: string | null
          request_number: string
          site_type: string
          specs: Json | null
          status: string
          title: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          budget_max?: number | null
          budget_min?: number | null
          client_id: string
          created_at?: string | null
          currency?: string | null
          description?: string | null
          design_prefs?: Json | null
          id?: string
          package_id?: string | null
          quoted_days?: number | null
          quoted_price?: number | null
          rejection_reason?: string | null
          request_number: string
          site_type: string
          specs?: Json | null
          status?: string
          title: string
          updated_at?: string | null
        }
        Update: {
          admin_notes?: string | null
          budget_max?: number | null
          budget_min?: number | null
          client_id?: string
          created_at?: string | null
          currency?: string | null
          description?: string | null
          design_prefs?: Json | null
          id?: string
          package_id?: string | null
          quoted_days?: number | null
          quoted_price?: number | null
          rejection_reason?: string | null
          request_number?: string
          site_type?: string
          specs?: Json | null
          status?: string
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "requests_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          client_id: string
          comment: string | null
          created_at: string | null
          id: string
          is_approved: boolean | null
          project_id: string
          rating: number
        }
        ComputedFields: never
        Insert: {
          client_id: string
          comment?: string | null
          created_at?: string | null
          id?: string
          is_approved?: boolean | null
          project_id: string
          rating: number
        }
        Update: {
          client_id?: string
          comment?: string | null
          created_at?: string | null
          id?: string
          is_approved?: boolean | null
          project_id?: string
          rating?: number
        }
        Relationships: [
          {
            foreignKeyName: "reviews_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      revisions: {
        Row: {
          admin_response: string | null
          client_id: string
          created_at: string | null
          description: string
          id: string
          project_id: string
          status: string | null
        }
        ComputedFields: never
        Insert: {
          admin_response?: string | null
          client_id: string
          created_at?: string | null
          description: string
          id?: string
          project_id: string
          status?: string | null
        }
        Update: {
          admin_response?: string | null
          client_id?: string
          created_at?: string | null
          description?: string
          id?: string
          project_id?: string
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "revisions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      services: {
        Row: {
          base_price: number | null
          created_at: string | null
          estimated_days: number | null
          id: string
          is_published: boolean | null
          sort_order: number | null
          summary_ar: string | null
          summary_en: string | null
          title_ar: string
          title_en: string
        }
        ComputedFields: never
        Insert: {
          base_price?: number | null
          created_at?: string | null
          estimated_days?: number | null
          id?: string
          is_published?: boolean | null
          sort_order?: number | null
          summary_ar?: string | null
          summary_en?: string | null
          title_ar: string
          title_en: string
        }
        Update: {
          base_price?: number | null
          created_at?: string | null
          estimated_days?: number | null
          id?: string
          is_published?: boolean | null
          sort_order?: number | null
          summary_ar?: string | null
          summary_en?: string | null
          title_ar?: string
          title_en?: string
        }
        Relationships: []
      }
      system_settings: {
        Row: {
          key: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          value: NonNullable<Json>
        }
        Update: {
          key?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      user_preferences: {
        Row: {
          accent: string
          contact_language: string
          contact_method: string
          contact_times: string | null
          currency: string
          date_format: string
          default_page: string
          density: string
          font_size: string
          marketing_consent: boolean
          payment_method: string | null
          reduce_motion: boolean
          theme: string
          time_format: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          accent?: string
          contact_language?: string
          contact_method?: string
          contact_times?: string | null
          currency?: string
          date_format?: string
          default_page?: string
          density?: string
          font_size?: string
          marketing_consent?: boolean
          payment_method?: string | null
          reduce_motion?: boolean
          theme?: string
          time_format?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          accent?: string
          contact_language?: string
          contact_method?: string
          contact_times?: string | null
          currency?: string
          date_format?: string
          default_page?: string
          density?: string
          font_size?: string
          marketing_consent?: boolean
          payment_method?: string | null
          reduce_motion?: boolean
          theme?: string
          time_format?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          role?: string
          user_id: string
        }
        Update: {
          role?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_client_accounts: {
        Args: Record<PropertyKey, never>
        Returns: {
          email: string
          email_confirmed: boolean
          id: string
          last_sign_in_at: string
          phone_confirmed: boolean
        }[]
      }
      ai_client_config: { Args: Record<PropertyKey, never>; Returns: Json }
      ai_public_config: { Args: Record<PropertyKey, never>; Returns: Json }
      at_point_admin_adjust: {
        Args: { p_points: number; p_reason: string; p_user: string }
        Returns: number
      }
      at_point_admin_freeze: {
        Args: { p_frozen: boolean; p_reason: string; p_user: string }
        Returns: undefined
      }
      at_point_admin_overview: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      at_point_admin_review_package_order: {
        Args: { p_approve: boolean; p_id: string; p_note: string }
        Returns: undefined
      }
      at_point_admin_review_task: {
        Args: { p_approve: boolean; p_id: string; p_note: string }
        Returns: undefined
      }
      at_point_admin_set_redemption: {
        Args: {
          p_delivery_url: string
          p_id: string
          p_note: string
          p_status: string
        }
        Returns: undefined
      }
      at_point_apply: {
        Args: {
          p_admin: string
          p_dedupe: string
          p_points: number
          p_reason: string
          p_source: string
          p_source_id: string
          p_user: string
        }
        Returns: number
      }
      at_point_check_code: {
        Args: {
          c: Omit<
            Database["public"]["Tables"]["at_point_codes"]["Row"],
            Database["public"]["Tables"]["at_point_codes"]["ComputedFields"]
          >
          p_user: string
        }
        Returns: undefined
      }
      at_point_claim_daily: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      at_point_claim_profile: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      at_point_notify: {
        Args: { p_body: string; p_title: string; p_user: string }
        Returns: undefined
      }
      at_point_order_package: {
        Args: { p_note: string; p_package: string }
        Returns: string
      }
      at_point_price: {
        Args: { p_code: string; p_service: string; p_user: string }
        Returns: Record<string, unknown>
      }
      at_point_quote: {
        Args: { p_code: string; p_service: string }
        Returns: Json
      }
      at_point_redeem: {
        Args: {
          p_code: string
          p_details: string
          p_request_key: string
          p_service: string
        }
        Returns: Json
      }
      at_point_redeem_code: { Args: { p_code: string }; Returns: Json }
      at_point_require_user: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      at_point_reward: {
        Args: {
          p_dedupe: string
          p_rule: string
          p_source_id: string
          p_user: string
        }
        Returns: number
      }
      at_point_submit_task: {
        Args: { p_proof: string; p_task: string }
        Returns: string
      }
      creator_admin_confirm_payment: {
        Args: { p_payment: string }
        Returns: undefined
      }
      creator_admin_create: {
        Args: {
          p_commission: number
          p_contact: string
          p_days: number
          p_discount: number
          p_discount_code?: string
          p_name: string
          p_platform: string
          p_ref_code?: string
          p_social_url: string
          p_status: string
        }
        Returns: Json
      }
      creator_admin_detail: { Args: { p_creator: string }; Returns: Json }
      creator_admin_new_access: { Args: { p_id: string }; Returns: string }
      creator_admin_overview: {
        Args: { p_from?: string; p_to?: string }
        Returns: Json
      }
      creator_admin_revoke_access: {
        Args: { p_id: string }
        Returns: undefined
      }
      creator_admin_set_cost: {
        Args: { p_cost: number; p_payment: string }
        Returns: undefined
      }
      creator_admin_set_link: {
        Args: { p_id: string; p_revoked: boolean }
        Returns: undefined
      }
      creator_admin_set_settings: {
        Args: { p_code: boolean; p_link: boolean }
        Returns: undefined
      }
      creator_admin_set_status: {
        Args: { p_id: string; p_status: string }
        Returns: undefined
      }
      creator_admin_suggest: {
        Args: { p_discount: number; p_name: string }
        Returns: Json
      }
      creator_admin_update: {
        Args: {
          p_commission: number
          p_contact: string
          p_days: number
          p_discount: number
          p_discount_code: string
          p_id: string
          p_name: string
          p_platform: string
          p_ref_code: string
          p_social_url: string
        }
        Returns: undefined
      }
      creator_attach: { Args: { p_visitor?: string }; Returns: boolean }
      creator_check_code: { Args: { p_code: string }; Returns: Json }
      creator_claim: { Args: { p_token: string }; Returns: boolean }
      creator_code_active: {
        Args: {
          p_creator: Omit<
            Database["public"]["Tables"]["creators"]["Row"],
            Database["public"]["Tables"]["creators"]["ComputedFields"]
          >
        }
        Returns: boolean
      }
      creator_gen: {
        Args: { p_discount: number; p_name: string }
        Returns: Record<string, unknown>
      }
      creator_issue_access: { Args: { p_creator: string }; Returns: string }
      creator_link_active: {
        Args: {
          p_creator: Omit<
            Database["public"]["Tables"]["creators"]["Row"],
            Database["public"]["Tables"]["creators"]["ComputedFields"]
          >
        }
        Returns: boolean
      }
      creator_log: {
        Args: {
          p_action: string
          p_creator: string
          p_details: Json
          p_entity: string
        }
        Returns: undefined
      }
      creator_my_dashboard: { Args: Record<PropertyKey, never>; Returns: Json }
      creator_rand: { Args: { p_len: number }; Returns: string }
      creator_require_admin: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      creator_resolve: { Args: { p_user: string }; Returns: undefined }
      creator_slug: { Args: { p_name: string }; Returns: string }
      creator_track_visit: {
        Args: {
          p_path?: string
          p_ref: string
          p_source?: string
          p_visitor: string
        }
        Returns: undefined
      }
      creator_use_code: {
        Args: { p_code: string; p_request_number: string }
        Returns: Json
      }
      creator_validate: {
        Args: {
          p_commission: number
          p_contact: string
          p_days: number
          p_discount: number
          p_name: string
          p_platform: string
          p_social_url: string
        }
        Returns: undefined
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      pricing_public: { Args: Record<PropertyKey, never>; Returns: Json }
      public_site_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      referral_admin_decide: {
        Args: { p_approve: boolean; p_id: string; p_reason: string }
        Returns: undefined
      }
      referral_finalize: { Args: { p_id: string }; Returns: undefined }
      referral_first_purchase: {
        Args: { p_package: string; p_user: string }
        Returns: undefined
      }
      referral_grant: {
        Args: { p_admin: string; p_id: string }
        Returns: undefined
      }
      referral_new_code: { Args: Record<PropertyKey, never>; Returns: string }
      referral_overview: { Args: Record<PropertyKey, never>; Returns: Json }
      referral_register: {
        Args: {
          p_code: string
          p_confirmed: boolean
          p_user: string
          p_visitor: string
        }
        Returns: undefined
      }
      referral_renew_code: { Args: Record<PropertyKey, never>; Returns: string }
      referral_track_visit: {
        Args: { p_code: string; p_source: string; p_visitor: string }
        Returns: boolean
      }
      website_package_order: {
        Args: {
          p_addons?: string[]
          p_details: string
          p_expected_price?: number
          p_package: string
          p_pay: string
          p_request_key: string
        }
        Returns: Json
      }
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
  public: {
    Enums: {},
  },
} as const
