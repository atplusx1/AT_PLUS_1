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
      packages: {
        Row: {
          delivery_days: number | null
          features: Json | null
          id: string
          is_published: boolean | null
          name: string
          price: number | null
          revision_rounds: number | null
        }
        ComputedFields: never
        Insert: {
          delivery_days?: number | null
          features?: Json | null
          id?: string
          is_published?: boolean | null
          name: string
          price?: number | null
          revision_rounds?: number | null
        }
        Update: {
          delivery_days?: number | null
          features?: Json | null
          id?: string
          is_published?: boolean | null
          name?: string
          price?: number | null
          revision_rounds?: number | null
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount: number
          client_id: string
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
        Relationships: []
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
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      public_site_stats: { Args: Record<PropertyKey, never>; Returns: Json }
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
