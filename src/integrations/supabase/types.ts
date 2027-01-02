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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      account_device_sessions: {
        Row: {
          device_kind: string
          revoked_at: string | null
          session_id: string
          signed_in_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          device_kind: string
          revoked_at?: string | null
          session_id: string
          signed_in_at: string
          user_id: string
        }
        Update: {
          device_kind?: string
          revoked_at?: string | null
          session_id?: string
          signed_in_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_device_sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "ops_account_payments"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "account_device_sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      account_devices: {
        Row: {
          created_at: string
          fingerprint: string | null
          hw_fingerprint: string | null
          id: string
          ip: string | null
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          fingerprint?: string | null
          hw_fingerprint?: string | null
          id?: string
          ip?: string | null
          user_agent?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          fingerprint?: string | null
          hw_fingerprint?: string | null
          id?: string
          ip?: string | null
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      account_email_2fa: {
        Row: {
          enabled_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          enabled_at?: string
          user_id: string
        }
        Update: {
          enabled_at?: string
          user_id?: string
        }
        Relationships: []
      }
      admin_sent_emails: {
        Row: {
          body: string
          contact_message_id: string | null
          created_at: string
          error: string | null
          from_box: string
          id: string
          sent_by: string
          status: string
          subject: string
          to_email: string
        }
        ComputedFields: never
        Insert: {
          body: string
          contact_message_id?: string | null
          created_at?: string
          error?: string | null
          from_box: string
          id?: string
          sent_by: string
          status?: string
          subject: string
          to_email: string
        }
        Update: {
          body?: string
          contact_message_id?: string | null
          created_at?: string
          error?: string | null
          from_box?: string
          id?: string
          sent_by?: string
          status?: string
          subject?: string
          to_email?: string
        }
        Relationships: []
      }
      ai_cost_log: {
        Row: {
          completion_tokens: number
          cost_usd: number
          created_at: string
          id: string
          model: string
          plan_id: string | null
          prompt_tokens: number
          stage: string
          total_tokens: number
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          completion_tokens?: number
          cost_usd?: number
          created_at?: string
          id?: string
          model: string
          plan_id?: string | null
          prompt_tokens?: number
          stage: string
          total_tokens?: number
          user_id?: string | null
        }
        Update: {
          completion_tokens?: number
          cost_usd?: number
          created_at?: string
          id?: string
          model?: string
          plan_id?: string | null
          prompt_tokens?: number
          stage?: string
          total_tokens?: number
          user_id?: string | null
        }
        Relationships: []
      }
      alert_preferences: {
        Row: {
          alerts_enabled: boolean
          browser_enabled: boolean
          email_directions: string[]
          email_enabled: boolean
          email_grades: string[]
          email_pairs: string[]
          min_grade: string
          quiet_end: string | null
          quiet_start: string | null
          timezone: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          alerts_enabled?: boolean
          browser_enabled?: boolean
          email_directions?: string[]
          email_enabled?: boolean
          email_grades?: string[]
          email_pairs?: string[]
          min_grade?: string
          quiet_end?: string | null
          quiet_start?: string | null
          timezone?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          alerts_enabled?: boolean
          browser_enabled?: boolean
          email_directions?: string[]
          email_enabled?: boolean
          email_grades?: string[]
          email_pairs?: string[]
          min_grade?: string
          quiet_end?: string | null
          quiet_start?: string | null
          timezone?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      announcement_dismissals: {
        Row: {
          announcement_id: string
          dismissed_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          announcement_id: string
          dismissed_at?: string
          user_id: string
        }
        Update: {
          announcement_id?: string
          dismissed_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "announcement_dismissals_announcement_id_fkey"
            columns: ["announcement_id"]
            isOneToOne: false
            referencedRelation: "site_announcements"
            referencedColumns: ["id"]
          },
        ]
      }
      ask_jenvu_anon_usage: {
        Row: {
          bucket: string
          count: number
          day: string
        }
        ComputedFields: never
        Insert: {
          bucket: string
          count?: number
          day?: string
        }
        Update: {
          bucket?: string
          count?: number
          day?: string
        }
        Relationships: []
      }
      assistant_preferences: {
        Row: {
          browser_permission: string
          instructions: string
          media_watermark: boolean
          memory_enabled: boolean
          memory_summary: string
          task_enabled: boolean
          updated_at: string
          user_id: string
          voice_language: string
          web_access: boolean
        }
        ComputedFields: never
        Insert: {
          browser_permission?: string
          instructions?: string
          media_watermark?: boolean
          memory_enabled?: boolean
          memory_summary?: string
          task_enabled?: boolean
          updated_at?: string
          user_id: string
          voice_language?: string
          web_access?: boolean
        }
        Update: {
          browser_permission?: string
          instructions?: string
          media_watermark?: boolean
          memory_enabled?: boolean
          memory_summary?: string
          task_enabled?: boolean
          updated_at?: string
          user_id?: string
          voice_language?: string
          web_access?: boolean
        }
        Relationships: []
      }
      auto_scan_pool_ledger: {
        Row: {
          ai_cost_usd: number | null
          alert_id: string | null
          broadcast_count: number
          confidence: number
          cost_usd: number
          created_at: string
          direction: string
          id: string
          pair: string
        }
        ComputedFields: never
        Insert: {
          ai_cost_usd?: number | null
          alert_id?: string | null
          broadcast_count?: number
          confidence: number
          cost_usd?: number
          created_at?: string
          direction: string
          id?: string
          pair: string
        }
        Update: {
          ai_cost_usd?: number | null
          alert_id?: string | null
          broadcast_count?: number
          confidence?: number
          cost_usd?: number
          created_at?: string
          direction?: string
          id?: string
          pair?: string
        }
        Relationships: []
      }
      auto_scan_runs: {
        Row: {
          broadcast_alert_id: string | null
          broadcast_pair: string | null
          created_at: string
          duration_ms: number | null
          error: string | null
          finished_at: string | null
          id: string
          mode: string
          pairs_checked: string[]
          results: NonNullable<Json>
          skip_reason: string | null
          started_at: string
        }
        ComputedFields: never
        Insert: {
          broadcast_alert_id?: string | null
          broadcast_pair?: string | null
          created_at?: string
          duration_ms?: number | null
          error?: string | null
          finished_at?: string | null
          id?: string
          mode?: string
          pairs_checked?: string[]
          results?: NonNullable<Json>
          skip_reason?: string | null
          started_at?: string
        }
        Update: {
          broadcast_alert_id?: string | null
          broadcast_pair?: string | null
          created_at?: string
          duration_ms?: number | null
          error?: string | null
          finished_at?: string | null
          id?: string
          mode?: string
          pairs_checked?: string[]
          results?: NonNullable<Json>
          skip_reason?: string | null
          started_at?: string
        }
        Relationships: []
      }
      auto_scan_state: {
        Row: {
          direction: string
          first_conf: number
          first_seen_at: string
          last_broadcast_at: string | null
          pair: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          direction: string
          first_conf: number
          first_seen_at?: string
          last_broadcast_at?: string | null
          pair: string
          updated_at?: string
        }
        Update: {
          direction?: string
          first_conf?: number
          first_seen_at?: string
          last_broadcast_at?: string | null
          pair?: string
          updated_at?: string
        }
        Relationships: []
      }
      bot_license_controls: {
        Row: {
          admin_halt: boolean
          close_positions: boolean
          license_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_halt?: boolean
          close_positions?: boolean
          license_id: string
          updated_at?: string
        }
        Update: {
          admin_halt?: boolean
          close_positions?: boolean
          license_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bot_license_controls_license_id_fkey"
            columns: ["license_id"]
            isOneToOne: true
            referencedRelation: "mt5_licenses"
            referencedColumns: ["id"]
          },
        ]
      }
      bot_remote_settings: {
        Row: {
          admin_halt: boolean
          btc_max_sl: number
          btc_weekends: boolean
          close_positions: boolean
          elite_target_pct: number
          eur_max_sl_pips: number
          eur_risk_pct: number
          gold_max_sl: number
          id: number
          loss_guard_pct: number
          news_shield: boolean
          pro_target_pct: number
          ultra_target_pct: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_halt?: boolean
          btc_max_sl?: number
          btc_weekends?: boolean
          close_positions?: boolean
          elite_target_pct?: number
          eur_max_sl_pips?: number
          eur_risk_pct?: number
          gold_max_sl?: number
          id?: number
          loss_guard_pct?: number
          news_shield?: boolean
          pro_target_pct?: number
          ultra_target_pct?: number
          updated_at?: string
        }
        Update: {
          admin_halt?: boolean
          btc_max_sl?: number
          btc_weekends?: boolean
          close_positions?: boolean
          elite_target_pct?: number
          eur_max_sl_pips?: number
          eur_risk_pct?: number
          gold_max_sl?: number
          id?: number
          loss_guard_pct?: number
          news_shield?: boolean
          pro_target_pct?: number
          ultra_target_pct?: number
          updated_at?: string
        }
        Relationships: []
      }
      chat_drafts: {
        Row: {
          data: NonNullable<Json>
          draft_key: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          data: NonNullable<Json>
          draft_key: string
          updated_at?: string
          user_id: string
        }
        Update: {
          data?: NonNullable<Json>
          draft_key?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_drafts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "ops_account_payments"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "chat_drafts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_jobs: {
        Row: {
          created_at: string
          id: string
          result: Json | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id: string
          result?: Json | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          result?: Json | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      chat_messages: {
        Row: {
          content: string
          created_at: string
          id: string
          sender: string
          session_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          sender: string
          session_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          sender?: string
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "chat_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_sessions: {
        Row: {
          created_at: string
          guest_email: string | null
          guest_name: string | null
          id: string
          last_message_at: string
          session_token: string
          status: string
          unread_admin: number
          unread_guest: number
          updated_at: string
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          guest_email?: string | null
          guest_name?: string | null
          id?: string
          last_message_at?: string
          session_token?: string
          status?: string
          unread_admin?: number
          unread_guest?: number
          updated_at?: string
          user_agent?: string | null
        }
        Update: {
          created_at?: string
          guest_email?: string | null
          guest_name?: string | null
          id?: string
          last_message_at?: string
          session_token?: string
          status?: string
          unread_admin?: number
          unread_guest?: number
          updated_at?: string
          user_agent?: string | null
        }
        Relationships: []
      }
      community_blocks: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
        }
        ComputedFields: never
        Insert: {
          blocked_id: string
          blocker_id: string
          created_at?: string
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
        }
        Relationships: []
      }
      community_bookmarks: {
        Row: {
          created_at: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_bookmarks_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "community_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      community_follows: {
        Row: {
          created_at: string
          followee_id: string
          follower_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          followee_id: string
          follower_id: string
        }
        Update: {
          created_at?: string
          followee_id?: string
          follower_id?: string
        }
        Relationships: []
      }
      community_impressions: {
        Row: {
          first_seen_at: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          first_seen_at?: string
          post_id: string
          user_id: string
        }
        Update: {
          first_seen_at?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_impressions_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "community_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      community_likes: {
        Row: {
          created_at: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "community_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      community_posts: {
        Row: {
          attached_signal_id: string | null
          author_id: string
          body: string
          bookmark_count: number
          cashtags: string[]
          created_at: string
          deleted_at: string | null
          id: string
          like_count: number
          media_urls: string[]
          parent_post_id: string | null
          reply_count: number
          repost_count: number
          updated_at: string
          view_count: number
        }
        ComputedFields: never
        Insert: {
          attached_signal_id?: string | null
          author_id: string
          body: string
          bookmark_count?: number
          cashtags?: string[]
          created_at?: string
          deleted_at?: string | null
          id?: string
          like_count?: number
          media_urls?: string[]
          parent_post_id?: string | null
          reply_count?: number
          repost_count?: number
          updated_at?: string
          view_count?: number
        }
        Update: {
          attached_signal_id?: string | null
          author_id?: string
          body?: string
          bookmark_count?: number
          cashtags?: string[]
          created_at?: string
          deleted_at?: string | null
          id?: string
          like_count?: number
          media_urls?: string[]
          parent_post_id?: string | null
          reply_count?: number
          repost_count?: number
          updated_at?: string
          view_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "community_posts_parent_post_id_fkey"
            columns: ["parent_post_id"]
            isOneToOne: false
            referencedRelation: "community_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      community_profiles: {
        Row: {
          bio: string | null
          cover_url: string | null
          created_at: string
          display_name: string | null
          handle: string
          handle_locked_at: string
          location: string | null
          updated_at: string
          user_id: string
          website: string | null
        }
        ComputedFields: never
        Insert: {
          bio?: string | null
          cover_url?: string | null
          created_at?: string
          display_name?: string | null
          handle: string
          handle_locked_at?: string
          location?: string | null
          updated_at?: string
          user_id: string
          website?: string | null
        }
        Update: {
          bio?: string | null
          cover_url?: string | null
          created_at?: string
          display_name?: string | null
          handle?: string
          handle_locked_at?: string
          location?: string | null
          updated_at?: string
          user_id?: string
          website?: string | null
        }
        Relationships: []
      }
      community_reports: {
        Row: {
          created_at: string
          id: string
          post_id: string | null
          profile_id: string | null
          reason: string
          reporter_id: string
          resolved_at: string | null
          resolver_id: string | null
          status: Database["public"]["Enums"]["community_report_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          post_id?: string | null
          profile_id?: string | null
          reason: string
          reporter_id: string
          resolved_at?: string | null
          resolver_id?: string | null
          status?: Database["public"]["Enums"]["community_report_status"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string | null
          profile_id?: string | null
          reason?: string
          reporter_id?: string
          resolved_at?: string | null
          resolver_id?: string | null
          status?: Database["public"]["Enums"]["community_report_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_reports_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "community_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      community_reposts: {
        Row: {
          created_at: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_reposts_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "community_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      community_verified_override: {
        Row: {
          created_at: string
          note: string | null
          tier: Database["public"]["Enums"]["community_verified_tier"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          note?: string | null
          tier: Database["public"]["Enums"]["community_verified_tier"]
          user_id: string
        }
        Update: {
          created_at?: string
          note?: string | null
          tier?: Database["public"]["Enums"]["community_verified_tier"]
          user_id?: string
        }
        Relationships: []
      }
      contact_messages: {
        Row: {
          created_at: string
          email: string
          id: string
          message: string
          name: string
          phone: string | null
          status: string
          subject: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          message: string
          name: string
          phone?: string | null
          status?: string
          subject: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
          phone?: string | null
          status?: string
          subject?: string
          updated_at?: string
        }
        Relationships: []
      }
      cookie_consents: {
        Row: {
          choice: string
          created_at: string
          updated_at: string
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          choice: string
          created_at?: string
          updated_at?: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          choice?: string
          created_at?: string
          updated_at?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      copier_daily_guard: {
        Row: {
          day: string
          equity: number
          license_id: string
          locked: boolean
          mt5_account: string
          start_balance: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          day: string
          equity: number
          license_id: string
          locked?: boolean
          mt5_account: string
          start_balance: number
          updated_at?: string
        }
        Update: {
          day?: string
          equity?: number
          license_id?: string
          locked?: boolean
          mt5_account?: string
          start_balance?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "copier_daily_guard_license_id_fkey"
            columns: ["license_id"]
            isOneToOne: false
            referencedRelation: "mt5_licenses"
            referencedColumns: ["id"]
          },
        ]
      }
      copier_remote_settings: {
        Row: {
          id: number
          settings: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id: number
          settings: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          id?: number
          settings?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      credit_balances: {
        Row: {
          balance: number
          monthly_allowance: number
          period_resets_at: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          balance?: number
          monthly_allowance?: number
          period_resets_at?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          balance?: number
          monthly_allowance?: number
          period_resets_at?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      credit_charge_audit: {
        Row: {
          amount: number
          balance_after: number | null
          caller: string | null
          created_at: string
          id: string
          metadata: NonNullable<Json>
          reason: string
          request_ip: string | null
          scan_id: string | null
          source: string
          symbol: string | null
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          balance_after?: number | null
          caller?: string | null
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          reason: string
          request_ip?: string | null
          scan_id?: string | null
          source: string
          symbol?: string | null
          user_agent?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          balance_after?: number | null
          caller?: string | null
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          reason?: string
          request_ip?: string | null
          scan_id?: string | null
          source?: string
          symbol?: string | null
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      credit_ledger: {
        Row: {
          balance_after: number
          completion_tokens: number | null
          created_at: string
          delta: number
          id: string
          metadata: NonNullable<Json>
          model: string | null
          prompt_tokens: number | null
          raw_cost_usd: number | null
          reason: string
          stage: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          balance_after: number
          completion_tokens?: number | null
          created_at?: string
          delta: number
          id?: string
          metadata?: NonNullable<Json>
          model?: string | null
          prompt_tokens?: number | null
          raw_cost_usd?: number | null
          reason: string
          stage?: string | null
          user_id: string
        }
        Update: {
          balance_after?: number
          completion_tokens?: number | null
          created_at?: string
          delta?: number
          id?: string
          metadata?: NonNullable<Json>
          model?: string | null
          prompt_tokens?: number | null
          raw_cost_usd?: number | null
          reason?: string
          stage?: string | null
          user_id?: string
        }
        Relationships: []
      }
      credit_lots: {
        Row: {
          amount_granted: number
          amount_remaining: number
          expires_at: string
          granted_at: string
          id: string
          metadata: NonNullable<Json>
          reason: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_granted: number
          amount_remaining: number
          expires_at: string
          granted_at?: string
          id?: string
          metadata?: NonNullable<Json>
          reason: string
          user_id: string
        }
        Update: {
          amount_granted?: number
          amount_remaining?: number
          expires_at?: string
          granted_at?: string
          id?: string
          metadata?: NonNullable<Json>
          reason?: string
          user_id?: string
        }
        Relationships: []
      }
      custom_auth_otps: {
        Row: {
          attempts: number
          code_hash: string
          consumed_at: string | null
          created_at: string
          email: string
          expires_at: string
          full_name: string | null
          id: string
          purpose: string
          recovery_link: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          code_hash: string
          consumed_at?: string | null
          created_at?: string
          email: string
          expires_at: string
          full_name?: string | null
          id?: string
          purpose: string
          recovery_link?: string | null
          updated_at?: string
        }
        Update: {
          attempts?: number
          code_hash?: string
          consumed_at?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          full_name?: string | null
          id?: string
          purpose?: string
          recovery_link?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      email_2fa_sessions: {
        Row: {
          created_at: string
          session_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          session_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          session_id?: string
          user_id?: string
        }
        Relationships: []
      }
      email_change_audit: {
        Row: {
          created_at: string
          error_reason: string | null
          event: string
          id: string
          ip: string | null
          new_email: string | null
          old_email: string | null
          request_id: string | null
          user_agent: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_reason?: string | null
          event: string
          id?: string
          ip?: string | null
          new_email?: string | null
          old_email?: string | null
          request_id?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          error_reason?: string | null
          event?: string
          id?: string
          ip?: string | null
          new_email?: string | null
          old_email?: string | null
          request_id?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "email_change_audit_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "email_change_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      email_change_requests: {
        Row: {
          consumed_at: string | null
          created_at: string
          expires_at: string
          id: string
          new_email: string
          old_email: string
          token_hash: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          consumed_at?: string | null
          created_at?: string
          expires_at: string
          id?: string
          new_email: string
          old_email: string
          token_hash: string
          user_id: string
        }
        Update: {
          consumed_at?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          new_email?: string
          old_email?: string
          token_hash?: string
          user_id?: string
        }
        Relationships: []
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      error_group: {
        Row: {
          ai_analyzed_at: string | null
          ai_model: string | null
          ai_root_cause: string | null
          ai_suggested_fix: string | null
          fingerprint: string
          first_seen: string
          last_seen: string
          occurrences: number
          resolution_note: string | null
          resolved_at: string | null
          resolved_by: string | null
          sample_message: string
          sample_route: string | null
          sample_stack: string | null
          severity: string
          status: string
          telegram_notified_at: string | null
        }
        ComputedFields: never
        Insert: {
          ai_analyzed_at?: string | null
          ai_model?: string | null
          ai_root_cause?: string | null
          ai_suggested_fix?: string | null
          fingerprint: string
          first_seen?: string
          last_seen?: string
          occurrences?: number
          resolution_note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          sample_message: string
          sample_route?: string | null
          sample_stack?: string | null
          severity?: string
          status?: string
          telegram_notified_at?: string | null
        }
        Update: {
          ai_analyzed_at?: string | null
          ai_model?: string | null
          ai_root_cause?: string | null
          ai_suggested_fix?: string | null
          fingerprint?: string
          first_seen?: string
          last_seen?: string
          occurrences?: number
          resolution_note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          sample_message?: string
          sample_route?: string | null
          sample_stack?: string | null
          severity?: string
          status?: string
          telegram_notified_at?: string | null
        }
        Relationships: []
      }
      error_log: {
        Row: {
          created_at: string
          fingerprint: string
          id: string
          mechanism: string | null
          message: string
          metadata: NonNullable<Json>
          request_ip: string | null
          route: string | null
          severity: string
          source: string
          stack: string | null
          user_agent: string | null
          user_email: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          fingerprint: string
          id?: string
          mechanism?: string | null
          message: string
          metadata?: NonNullable<Json>
          request_ip?: string | null
          route?: string | null
          severity?: string
          source?: string
          stack?: string | null
          user_agent?: string | null
          user_email?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          fingerprint?: string
          id?: string
          mechanism?: string | null
          message?: string
          metadata?: NonNullable<Json>
          request_ip?: string | null
          route?: string | null
          severity?: string
          source?: string
          stack?: string | null
          user_agent?: string | null
          user_email?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      extension_api_keys: {
        Row: {
          allowed_models: string[] | null
          created_at: string
          expires_at: string | null
          id: string
          key_ciphertext: string | null
          key_hash: string
          key_prefix: string
          last_used_at: string | null
          name: string
          revoked_at: string | null
          rpm_limit: number | null
          token_limit: number | null
          tokens_used: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          allowed_models?: string[] | null
          created_at?: string
          expires_at?: string | null
          id?: string
          key_ciphertext?: string | null
          key_hash: string
          key_prefix: string
          last_used_at?: string | null
          name?: string
          revoked_at?: string | null
          rpm_limit?: number | null
          token_limit?: number | null
          tokens_used?: number
          user_id: string
        }
        Update: {
          allowed_models?: string[] | null
          created_at?: string
          expires_at?: string | null
          id?: string
          key_ciphertext?: string | null
          key_hash?: string
          key_prefix?: string
          last_used_at?: string | null
          name?: string
          revoked_at?: string | null
          rpm_limit?: number | null
          token_limit?: number | null
          tokens_used?: number
          user_id?: string
        }
        Relationships: []
      }
      extension_tokens: {
        Row: {
          created_at: string
          id: string
          last_used_at: string | null
          name: string
          revoked_at: string | null
          token_hash: string
          token_prefix: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_used_at?: string | null
          name?: string
          revoked_at?: string | null
          token_hash: string
          token_prefix: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          last_used_at?: string | null
          name?: string
          revoked_at?: string | null
          token_hash?: string
          token_prefix?: string
          user_id?: string
        }
        Relationships: []
      }
      founding_applications: {
        Row: {
          admin_notes: string | null
          approved_at: string | null
          bot_locked_at: string | null
          bot_profit_usd: number | null
          broker: string | null
          country: string | null
          created_at: string
          document_status: string
          documents_info_request: string | null
          documents_info_requested_at: string | null
          documents_note: string | null
          documents_rejected_at: string | null
          documents_rejected_reason: string | null
          documents_submitted_at: string | null
          documents_verified_at: string | null
          email: string
          experience_years: number | null
          first_profit_at: string | null
          founding_started_at: string | null
          full_name: string
          id: string
          id_reviewed_at: string | null
          ip_address: string | null
          meet_completed_at: string | null
          meet_completed_by: string | null
          meet_required: boolean
          meet_whatsapp_number: string | null
          meet_whatsapp_submitted_at: string | null
          monthly_volume_usd: number | null
          myfxbook_url: string | null
          referral_rewarded: boolean
          referrer_email: string | null
          requested_plan: string
          seat_month: string | null
          status: string
          updated_at: string
          user_agent: string | null
          user_id: string | null
          whatsapp_number: string | null
          why_joining: string | null
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          approved_at?: string | null
          bot_locked_at?: string | null
          bot_profit_usd?: number | null
          broker?: string | null
          country?: string | null
          created_at?: string
          document_status?: string
          documents_info_request?: string | null
          documents_info_requested_at?: string | null
          documents_note?: string | null
          documents_rejected_at?: string | null
          documents_rejected_reason?: string | null
          documents_submitted_at?: string | null
          documents_verified_at?: string | null
          email: string
          experience_years?: number | null
          first_profit_at?: string | null
          founding_started_at?: string | null
          full_name: string
          id?: string
          id_reviewed_at?: string | null
          ip_address?: string | null
          meet_completed_at?: string | null
          meet_completed_by?: string | null
          meet_required?: boolean
          meet_whatsapp_number?: string | null
          meet_whatsapp_submitted_at?: string | null
          monthly_volume_usd?: number | null
          myfxbook_url?: string | null
          referral_rewarded?: boolean
          referrer_email?: string | null
          requested_plan?: string
          seat_month?: string | null
          status?: string
          updated_at?: string
          user_agent?: string | null
          user_id?: string | null
          whatsapp_number?: string | null
          why_joining?: string | null
        }
        Update: {
          admin_notes?: string | null
          approved_at?: string | null
          bot_locked_at?: string | null
          bot_profit_usd?: number | null
          broker?: string | null
          country?: string | null
          created_at?: string
          document_status?: string
          documents_info_request?: string | null
          documents_info_requested_at?: string | null
          documents_note?: string | null
          documents_rejected_at?: string | null
          documents_rejected_reason?: string | null
          documents_submitted_at?: string | null
          documents_verified_at?: string | null
          email?: string
          experience_years?: number | null
          first_profit_at?: string | null
          founding_started_at?: string | null
          full_name?: string
          id?: string
          id_reviewed_at?: string | null
          ip_address?: string | null
          meet_completed_at?: string | null
          meet_completed_by?: string | null
          meet_required?: boolean
          meet_whatsapp_number?: string | null
          meet_whatsapp_submitted_at?: string | null
          monthly_volume_usd?: number | null
          myfxbook_url?: string | null
          referral_rewarded?: boolean
          referrer_email?: string | null
          requested_plan?: string
          seat_month?: string | null
          status?: string
          updated_at?: string
          user_agent?: string | null
          user_id?: string | null
          whatsapp_number?: string | null
          why_joining?: string | null
        }
        Relationships: []
      }
      founding_documents: {
        Row: {
          application_id: string
          created_at: string
          doc_kind: string
          file_size: number
          id: string
          mime_type: string
          original_name: string | null
          storage_path: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          application_id: string
          created_at?: string
          doc_kind?: string
          file_size?: number
          id?: string
          mime_type: string
          original_name?: string | null
          storage_path: string
          user_id?: string | null
        }
        Update: {
          application_id?: string
          created_at?: string
          doc_kind?: string
          file_size?: number
          id?: string
          mime_type?: string
          original_name?: string | null
          storage_path?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "founding_documents_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "founding_applications"
            referencedColumns: ["id"]
          },
        ]
      }
      free_plan_credits: {
        Row: {
          last_granted_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          last_granted_at?: string
          user_id: string
        }
        Update: {
          last_granted_at?: string
          user_id?: string
        }
        Relationships: []
      }
      free_trial_claims: {
        Row: {
          claimed_at: string
          credit_usd: number
          trial_days: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          claimed_at?: string
          credit_usd?: number
          trial_days?: number
          user_id: string
        }
        Update: {
          claimed_at?: string
          credit_usd?: number
          trial_days?: number
          user_id?: string
        }
        Relationships: []
      }
      gold_signal_snapshots: {
        Row: {
          data: NonNullable<Json>
          key: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          data: NonNullable<Json>
          key: string
          updated_at?: string
        }
        Update: {
          data?: NonNullable<Json>
          key?: string
          updated_at?: string
        }
        Relationships: []
      }
      gold_signal_trades: {
        Row: {
          created_at: string
          data: NonNullable<Json>
          entry_at: string
          id: string
          result: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data: NonNullable<Json>
          entry_at: string
          id: string
          result: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          data?: NonNullable<Json>
          entry_at?: string
          id?: string
          result?: string
          updated_at?: string
        }
        Relationships: []
      }
      image_credit_reservations: {
        Row: {
          charged: number | null
          created_at: string
          draws: NonNullable<Json>
          id: string
          reserved: number
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          charged?: number | null
          created_at?: string
          draws: NonNullable<Json>
          id: string
          reserved: number
          status?: string
          user_id: string
        }
        Update: {
          charged?: number | null
          created_at?: string
          draws?: NonNullable<Json>
          id?: string
          reserved?: number
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "image_credit_reservations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "ops_account_payments"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "image_credit_reservations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      insight_generation_jobs: {
        Row: {
          article_parts: NonNullable<Json>
          consecutive_rate_limits: number
          created_at: string
          id: string
          job_key: string
          last_completed_at: string | null
          last_error: string | null
          last_index_status: Json | null
          last_insight_id: string | null
          last_model: string | null
          last_started_at: string | null
          last_topic_id: string | null
          locked_until: string | null
          pause_reason: string | null
          research: Json | null
          run_day: string | null
          selected_site_url: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          article_parts?: NonNullable<Json>
          consecutive_rate_limits?: number
          created_at?: string
          id?: string
          job_key: string
          last_completed_at?: string | null
          last_error?: string | null
          last_index_status?: Json | null
          last_insight_id?: string | null
          last_model?: string | null
          last_started_at?: string | null
          last_topic_id?: string | null
          locked_until?: string | null
          pause_reason?: string | null
          research?: Json | null
          run_day?: string | null
          selected_site_url?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          article_parts?: NonNullable<Json>
          consecutive_rate_limits?: number
          created_at?: string
          id?: string
          job_key?: string
          last_completed_at?: string | null
          last_error?: string | null
          last_index_status?: Json | null
          last_insight_id?: string | null
          last_model?: string | null
          last_started_at?: string | null
          last_topic_id?: string | null
          locked_until?: string | null
          pause_reason?: string | null
          research?: Json | null
          run_day?: string | null
          selected_site_url?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "insight_generation_jobs_last_insight_id_fkey"
            columns: ["last_insight_id"]
            isOneToOne: false
            referencedRelation: "insights"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "insight_generation_jobs_last_topic_id_fkey"
            columns: ["last_topic_id"]
            isOneToOne: false
            referencedRelation: "insight_topics"
            referencedColumns: ["id"]
          },
        ]
      }
      insight_topics: {
        Row: {
          angle: string | null
          category: string
          created_at: string
          id: string
          keyword: string
          last_used_at: string | null
          priority: number
        }
        ComputedFields: never
        Insert: {
          angle?: string | null
          category?: string
          created_at?: string
          id?: string
          keyword: string
          last_used_at?: string | null
          priority?: number
        }
        Update: {
          angle?: string | null
          category?: string
          created_at?: string
          id?: string
          keyword?: string
          last_used_at?: string | null
          priority?: number
        }
        Relationships: []
      }
      insights: {
        Row: {
          auto_publish_day: string | null
          category: string
          content: string
          created_at: string
          excerpt: string
          id: string
          image_url: string | null
          index_status: Json | null
          indexed_at: string | null
          is_breaking: boolean | null
          notified_at: string | null
          published_at: string
          slug: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auto_publish_day?: string | null
          category: string
          content: string
          created_at?: string
          excerpt: string
          id?: string
          image_url?: string | null
          index_status?: Json | null
          indexed_at?: string | null
          is_breaking?: boolean | null
          notified_at?: string | null
          published_at?: string
          slug: string
          title: string
          updated_at?: string
        }
        Update: {
          auto_publish_day?: string | null
          category?: string
          content?: string
          created_at?: string
          excerpt?: string
          id?: string
          image_url?: string | null
          index_status?: Json | null
          indexed_at?: string | null
          is_breaking?: boolean | null
          notified_at?: string | null
          published_at?: string
          slug?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      killzone_briefs: {
        Row: {
          audio_duration_seconds: number | null
          audio_path: string | null
          created_at: string
          headline: string
          id: string
          is_public: boolean
          metadata: NonNullable<Json>
          published_at: string
          script: string
          session: Database["public"]["Enums"]["killzone_session"]
          summary: string | null
          transcript: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          audio_duration_seconds?: number | null
          audio_path?: string | null
          created_at?: string
          headline: string
          id?: string
          is_public?: boolean
          metadata?: NonNullable<Json>
          published_at?: string
          script: string
          session: Database["public"]["Enums"]["killzone_session"]
          summary?: string | null
          transcript: string
          updated_at?: string
        }
        Update: {
          audio_duration_seconds?: number | null
          audio_path?: string | null
          created_at?: string
          headline?: string
          id?: string
          is_public?: boolean
          metadata?: NonNullable<Json>
          published_at?: string
          script?: string
          session?: Database["public"]["Enums"]["killzone_session"]
          summary?: string | null
          transcript?: string
          updated_at?: string
        }
        Relationships: []
      }
      lg_lead_lists: {
        Row: {
          created_at: string
          description: string | null
          id: string
          name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      lg_leads: {
        Row: {
          address: string | null
          category: string | null
          city: string | null
          company: string | null
          country: string | null
          created_at: string
          dedupe_key: string
          email: string | null
          external_id: string | null
          id: string
          list_id: string | null
          name: string
          notes: string | null
          phone: string | null
          rating: number | null
          raw: NonNullable<Json>
          revealed: boolean
          reviews: number | null
          socials: NonNullable<Json>
          source: string
          status: string
          title: string | null
          updated_at: string
          user_id: string
          website: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          category?: string | null
          city?: string | null
          company?: string | null
          country?: string | null
          created_at?: string
          dedupe_key: string
          email?: string | null
          external_id?: string | null
          id?: string
          list_id?: string | null
          name: string
          notes?: string | null
          phone?: string | null
          rating?: number | null
          raw?: NonNullable<Json>
          revealed?: boolean
          reviews?: number | null
          socials?: NonNullable<Json>
          source?: string
          status?: string
          title?: string | null
          updated_at?: string
          user_id: string
          website?: string | null
        }
        Update: {
          address?: string | null
          category?: string | null
          city?: string | null
          company?: string | null
          country?: string | null
          created_at?: string
          dedupe_key?: string
          email?: string | null
          external_id?: string | null
          id?: string
          list_id?: string | null
          name?: string
          notes?: string | null
          phone?: string | null
          rating?: number | null
          raw?: NonNullable<Json>
          revealed?: boolean
          reviews?: number | null
          socials?: NonNullable<Json>
          source?: string
          status?: string
          title?: string | null
          updated_at?: string
          user_id?: string
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lg_leads_list_id_fkey"
            columns: ["list_id"]
            isOneToOne: false
            referencedRelation: "lg_lead_lists"
            referencedColumns: ["id"]
          },
        ]
      }
      lg_profiles: {
        Row: {
          created_at: string
          email: string
          full_name: string | null
          is_disabled: boolean
          monthly_credit_limit: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          full_name?: string | null
          is_disabled?: boolean
          monthly_credit_limit?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string | null
          is_disabled?: boolean
          monthly_credit_limit?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      lg_role_grants: {
        Row: {
          created_at: string
          email: string
          role: Database["public"]["Enums"]["lg_role"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          role: Database["public"]["Enums"]["lg_role"]
        }
        Update: {
          created_at?: string
          email?: string
          role?: Database["public"]["Enums"]["lg_role"]
        }
        Relationships: []
      }
      lg_saved_searches: {
        Row: {
          created_at: string
          id: string
          kind: string
          label: string | null
          params: NonNullable<Json>
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind: string
          label?: string | null
          params?: NonNullable<Json>
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          label?: string | null
          params?: NonNullable<Json>
          user_id?: string
        }
        Relationships: []
      }
      lg_search_cache: {
        Row: {
          cache_key: string
          created_at: string
          expires_at: string
          payload: NonNullable<Json>
          provider: string
        }
        ComputedFields: never
        Insert: {
          cache_key: string
          created_at?: string
          expires_at: string
          payload: NonNullable<Json>
          provider: string
        }
        Update: {
          cache_key?: string
          created_at?: string
          expires_at?: string
          payload?: NonNullable<Json>
          provider?: string
        }
        Relationships: []
      }
      lg_usage_events: {
        Row: {
          created_at: string
          credits: number
          id: string
          kind: string
          meta: NonNullable<Json>
          ref_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credits?: number
          id?: string
          kind: string
          meta?: NonNullable<Json>
          ref_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          credits?: number
          id?: string
          kind?: string
          meta?: NonNullable<Json>
          ref_id?: string | null
          user_id?: string
        }
        Relationships: []
      }
      lg_user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["lg_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["lg_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["lg_role"]
          user_id?: string
        }
        Relationships: []
      }
      login_events: {
        Row: {
          city: string | null
          country: string | null
          created_at: string
          fingerprint: string | null
          id: string
          ip: string | null
          is_new: boolean
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          city?: string | null
          country?: string | null
          created_at?: string
          fingerprint?: string | null
          id?: string
          ip?: string | null
          is_new?: boolean
          user_agent?: string | null
          user_id: string
        }
        Update: {
          city?: string | null
          country?: string | null
          created_at?: string
          fingerprint?: string | null
          id?: string
          ip?: string | null
          is_new?: boolean
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      mail_addresses: {
        Row: {
          address: string
          created_at: string
          id: string
          is_primary: boolean
          local_part: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address: string
          created_at?: string
          id?: string
          is_primary?: boolean
          local_part: string
          user_id: string
        }
        Update: {
          address?: string
          created_at?: string
          id?: string
          is_primary?: boolean
          local_part?: string
          user_id?: string
        }
        Relationships: []
      }
      mail_message_state: {
        Row: {
          folder: string
          is_read: boolean
          is_starred: boolean
          message_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          folder?: string
          is_read?: boolean
          is_starred?: boolean
          message_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          folder?: string
          is_read?: boolean
          is_starred?: boolean
          message_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mail_message_state_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "mail_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      mail_messages: {
        Row: {
          body: string
          created_at: string
          id: string
          recipient_address: string
          recipient_id: string | null
          sender_address: string
          sender_id: string | null
          subject: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          id?: string
          recipient_address: string
          recipient_id?: string | null
          sender_address: string
          sender_id?: string | null
          subject?: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          recipient_address?: string
          recipient_id?: string | null
          sender_address?: string
          sender_id?: string | null
          subject?: string
        }
        Relationships: []
      }
      mt5_bot_reports: {
        Row: {
          balance: number
          day: string
          equity: number
          license_id: string
          mt5_account: string
          open_lots: number
          open_trades: number
          peak_balance: number | null
          start_balance: number | null
          symbol: string
          target_hit: boolean
          today_profit: number
          trades_today: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          balance?: number
          day: string
          equity?: number
          license_id: string
          mt5_account: string
          open_lots?: number
          open_trades?: number
          peak_balance?: number | null
          start_balance?: number | null
          symbol?: string
          target_hit?: boolean
          today_profit?: number
          trades_today?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          balance?: number
          day?: string
          equity?: number
          license_id?: string
          mt5_account?: string
          open_lots?: number
          open_trades?: number
          peak_balance?: number | null
          start_balance?: number | null
          symbol?: string
          target_hit?: boolean
          today_profit?: number
          trades_today?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      mt5_bot_sessions: {
        Row: {
          end_reason: string | null
          ended_at: string | null
          id: string
          last_seen_at: string
          license_id: string
          mt5_account: string
          started_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          end_reason?: string | null
          ended_at?: string | null
          id?: string
          last_seen_at?: string
          license_id: string
          mt5_account: string
          started_at?: string
          user_id: string
        }
        Update: {
          end_reason?: string | null
          ended_at?: string | null
          id?: string
          last_seen_at?: string
          license_id?: string
          mt5_account?: string
          started_at?: string
          user_id?: string
        }
        Relationships: []
      }
      mt5_copier_claims: {
        Row: {
          created_at: string
          license_id: string
          signal_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          license_id: string
          signal_id: string
        }
        Update: {
          created_at?: string
          license_id?: string
          signal_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mt5_copier_claims_license_id_fkey"
            columns: ["license_id"]
            isOneToOne: false
            referencedRelation: "mt5_licenses"
            referencedColumns: ["id"]
          },
        ]
      }
      mt5_copier_trades: {
        Row: {
          commission: number
          entry: number
          exit: number | null
          id: string
          license_id: string
          mt5_account: string
          occurred_at: string
          profit: number
          side: string
          signal_id: string
          status: string
          swap: number
          symbol: string
          ticket: string
          updated_at: string
          user_id: string
          volume: number
        }
        ComputedFields: never
        Insert: {
          commission?: number
          entry: number
          exit?: number | null
          id?: string
          license_id: string
          mt5_account: string
          occurred_at: string
          profit?: number
          side: string
          signal_id: string
          status: string
          swap?: number
          symbol: string
          ticket: string
          updated_at?: string
          user_id: string
          volume: number
        }
        Update: {
          commission?: number
          entry?: number
          exit?: number | null
          id?: string
          license_id?: string
          mt5_account?: string
          occurred_at?: string
          profit?: number
          side?: string
          signal_id?: string
          status?: string
          swap?: number
          symbol?: string
          ticket?: string
          updated_at?: string
          user_id?: string
          volume?: number
        }
        Relationships: [
          {
            foreignKeyName: "mt5_copier_trades_license_id_fkey"
            columns: ["license_id"]
            isOneToOne: false
            referencedRelation: "mt5_licenses"
            referencedColumns: ["id"]
          },
        ]
      }
      mt5_licenses: {
        Row: {
          created_at: string
          id: string
          last_validated_at: string | null
          license_key: string
          mt5_account: string | null
          plan_id: string
          revoked_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_validated_at?: string | null
          license_key: string
          mt5_account?: string | null
          plan_id?: string
          revoked_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          last_validated_at?: string | null
          license_key?: string
          mt5_account?: string | null
          plan_id?: string
          revoked_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      news_ai_bias: {
        Row: {
          created_at: string
          fingerprint: string
          result: Json | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          fingerprint: string
          result?: Json | null
          status: string
        }
        Update: {
          created_at?: string
          fingerprint?: string
          result?: Json | null
          status?: string
        }
        Relationships: []
      }
      news_event_notifications: {
        Row: {
          country: string | null
          created_at: string
          emails_enqueued: number
          event_at: string | null
          event_key: string
          id: string
          impact: string | null
          recipients: number
          title: string
        }
        ComputedFields: never
        Insert: {
          country?: string | null
          created_at?: string
          emails_enqueued?: number
          event_at?: string | null
          event_key: string
          id?: string
          impact?: string | null
          recipients?: number
          title: string
        }
        Update: {
          country?: string | null
          created_at?: string
          emails_enqueued?: number
          event_at?: string | null
          event_key?: string
          id?: string
          impact?: string | null
          recipients?: number
          title?: string
        }
        Relationships: []
      }
      news_releases: {
        Row: {
          actual: number | null
          computed_at: string | null
          event_key: string
          forecast: number | null
          id: string
          previous: number | null
          reactions: Json | null
          released_at: string
          scale: string | null
          title: string
          unit: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actual?: number | null
          computed_at?: string | null
          event_key: string
          forecast?: number | null
          id: string
          previous?: number | null
          reactions?: Json | null
          released_at: string
          scale?: string | null
          title: string
          unit?: string | null
          updated_at?: string
        }
        Update: {
          actual?: number | null
          computed_at?: string | null
          event_key?: string
          forecast?: number | null
          id?: string
          previous?: number | null
          reactions?: Json | null
          released_at?: string
          scale?: string | null
          title?: string
          unit?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      newsletter_subscribers: {
        Row: {
          created_at: string
          email: string
          id: string
          status: string
          subscribed_at: string
          unsubscribed_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          status?: string
          subscribed_at?: string
          unsubscribed_at?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          status?: string
          subscribed_at?: string
          unsubscribed_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      notebook_sources: {
        Row: {
          content: string
          created_at: string
          id: string
          kind: string
          notebook_id: string
          title: string
          url: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          kind: string
          notebook_id: string
          title: string
          url?: string | null
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          kind?: string
          notebook_id?: string
          title?: string
          url?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notebook_sources_notebook_id_user_id_fkey"
            columns: ["notebook_id", "user_id"]
            isOneToOne: false
            referencedRelation: "notebooks"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      notebooks: {
        Row: {
          created_at: string
          id: string
          mode: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          mode?: string
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          mode?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      payment_orders: {
        Row: {
          auto_result: Json | null
          bonus_usd: number
          bot_new_seat: boolean
          created_at: string
          credit_usd: number
          credited_usd: number | null
          decided_at: string | null
          decided_by: string | null
          deposit_address: string
          email: string | null
          expires_at: string
          id: string
          is_upgrade: boolean | null
          network: string
          pay_amount_usd: number
          promo_code: string | null
          quoted_plan_price: number | null
          reject_reason: string | null
          status: string
          submitted_at: string | null
          target_plan_id: string | null
          tx_hash: string | null
          user_id: string
          with_bot: boolean
        }
        ComputedFields: never
        Insert: {
          auto_result?: Json | null
          bonus_usd?: number
          bot_new_seat?: boolean
          created_at?: string
          credit_usd: number
          credited_usd?: number | null
          decided_at?: string | null
          decided_by?: string | null
          deposit_address: string
          email?: string | null
          expires_at?: string
          id?: string
          is_upgrade?: boolean | null
          network: string
          pay_amount_usd: number
          promo_code?: string | null
          quoted_plan_price?: number | null
          reject_reason?: string | null
          status?: string
          submitted_at?: string | null
          target_plan_id?: string | null
          tx_hash?: string | null
          user_id: string
          with_bot?: boolean
        }
        Update: {
          auto_result?: Json | null
          bonus_usd?: number
          bot_new_seat?: boolean
          created_at?: string
          credit_usd?: number
          credited_usd?: number | null
          decided_at?: string | null
          decided_by?: string | null
          deposit_address?: string
          email?: string | null
          expires_at?: string
          id?: string
          is_upgrade?: boolean | null
          network?: string
          pay_amount_usd?: number
          promo_code?: string | null
          quoted_plan_price?: number | null
          reject_reason?: string | null
          status?: string
          submitted_at?: string | null
          target_plan_id?: string | null
          tx_hash?: string | null
          user_id?: string
          with_bot?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "payment_orders_target_plan_id_fkey"
            columns: ["target_plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      plan_gift_codes: {
        Row: {
          code: string
          created_at: string
          email_sent_at: string | null
          expires_at: string | null
          months: number
          months_credited: number
          next_credit_at: string | null
          note: string | null
          plan_ends_at: string | null
          plan_id: string
          recipient_email: string
          redeemed_at: string | null
          redeemed_by: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          email_sent_at?: string | null
          expires_at?: string | null
          months: number
          months_credited?: number
          next_credit_at?: string | null
          note?: string | null
          plan_ends_at?: string | null
          plan_id: string
          recipient_email: string
          redeemed_at?: string | null
          redeemed_by?: string | null
          status?: string
        }
        Update: {
          code?: string
          created_at?: string
          email_sent_at?: string | null
          expires_at?: string | null
          months?: number
          months_credited?: number
          next_credit_at?: string | null
          note?: string | null
          plan_ends_at?: string | null
          plan_id?: string
          recipient_email?: string
          redeemed_at?: string | null
          redeemed_by?: string | null
          status?: string
        }
        Relationships: []
      }
      plans: {
        Row: {
          annual_discount_pct: number | null
          annual_price_usd: number | null
          created_at: string
          extension_key_limit: number
          feature_full_ict: boolean
          feature_journal: boolean
          feature_realtime_alerts: boolean
          feature_scanner: boolean
          id: string
          markup_multiplier: number
          monthly_credits: number
          name: string
          price_usd: number
          rollover_months: number
          sort_order: number
          wallet_usd: number
        }
        ComputedFields: never
        Insert: {
          annual_discount_pct?: number | null
          annual_price_usd?: number | null
          created_at?: string
          extension_key_limit?: number
          feature_full_ict?: boolean
          feature_journal?: boolean
          feature_realtime_alerts?: boolean
          feature_scanner?: boolean
          id: string
          markup_multiplier?: number
          monthly_credits?: number
          name: string
          price_usd?: number
          rollover_months?: number
          sort_order?: number
          wallet_usd?: number
        }
        Update: {
          annual_discount_pct?: number | null
          annual_price_usd?: number | null
          created_at?: string
          extension_key_limit?: number
          feature_full_ict?: boolean
          feature_journal?: boolean
          feature_realtime_alerts?: boolean
          feature_scanner?: boolean
          id?: string
          markup_multiplier?: number
          monthly_credits?: number
          name?: string
          price_usd?: number
          rollover_months?: number
          sort_order?: number
          wallet_usd?: number
        }
        Relationships: []
      }
      playground_chat_saves: {
        Row: {
          data: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          data: NonNullable<Json>
          updated_at?: string
          user_id: string
        }
        Update: {
          data?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      playground_conversations: {
        Row: {
          created_at: string
          data: NonNullable<Json>
          id: string
          notebook_id: string | null
          pinned: boolean
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          notebook_id?: string | null
          pinned?: boolean
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          notebook_id?: string | null
          pinned?: boolean
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "playground_notebook_owner_fk"
            columns: ["notebook_id", "user_id"]
            isOneToOne: false
            referencedRelation: "notebooks"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      profiles: {
        Row: {
          alerts_last_seen_at: string | null
          avatar_url: string | null
          created_at: string
          full_name: string | null
          id: string
          journal_last_seen_at: string | null
          killzone_notice_dismissed: boolean
          plan: string
          saved_last_seen_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          alerts_last_seen_at?: string | null
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id: string
          journal_last_seen_at?: string | null
          killzone_notice_dismissed?: boolean
          plan?: string
          saved_last_seen_at?: string | null
          updated_at?: string
        }
        Update: {
          alerts_last_seen_at?: string | null
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          journal_last_seen_at?: string | null
          killzone_notice_dismissed?: boolean
          plan?: string
          saved_last_seen_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      promo_codes: {
        Row: {
          active: boolean
          code: string
          created_at: string
          expires_at: string | null
          max_bonus_usd: number | null
          min_topup_usd: number
          note: string | null
          per_user_limit: number
          type: string
          usage_limit: number | null
          used_count: number
          value: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          expires_at?: string | null
          max_bonus_usd?: number | null
          min_topup_usd?: number
          note?: string | null
          per_user_limit?: number
          type: string
          usage_limit?: number | null
          used_count?: number
          value: number
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          expires_at?: string | null
          max_bonus_usd?: number | null
          min_topup_usd?: number
          note?: string | null
          per_user_limit?: number
          type?: string
          usage_limit?: number | null
          used_count?: number
          value?: number
        }
        Relationships: []
      }
      promo_redemptions: {
        Row: {
          bonus_usd: number
          code: string
          created_at: string
          id: string
          order_id: string | null
          pay_amount_usd: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bonus_usd?: number
          code: string
          created_at?: string
          id?: string
          order_id?: string | null
          pay_amount_usd?: number
          user_id: string
        }
        Update: {
          bonus_usd?: number
          code?: string
          created_at?: string
          id?: string
          order_id?: string | null
          pay_amount_usd?: number
          user_id?: string
        }
        Relationships: []
      }
      purchase_promo_claims: {
        Row: {
          claimed_at: string
          code: string
          order_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          claimed_at?: string
          code: string
          order_id: string
          user_id: string
        }
        Update: {
          claimed_at?: string
          code?: string
          order_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "purchase_promo_claims_code_fkey"
            columns: ["code"]
            isOneToOne: false
            referencedRelation: "purchase_promotions"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "purchase_promo_claims_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "payment_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_promotions: {
        Row: {
          active: boolean
          code: string
          discount_pct: number
          ends_at: string | null
          first_purchase_only: boolean
          starts_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          code: string
          discount_pct: number
          ends_at?: string | null
          first_purchase_only?: boolean
          starts_at: string
        }
        Update: {
          active?: boolean
          code?: string
          discount_pct?: number
          ends_at?: string | null
          first_purchase_only?: boolean
          starts_at?: string
        }
        Relationships: []
      }
      referral_codes: {
        Row: {
          code: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          user_id: string
        }
        Update: {
          code?: string
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      referrals: {
        Row: {
          code: string
          converted_at: string | null
          created_at: string
          credits_awarded: number
          id: string
          referred_user_id: string
          referrer_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          code: string
          converted_at?: string | null
          created_at?: string
          credits_awarded?: number
          id?: string
          referred_user_id: string
          referrer_id: string
          status?: string
        }
        Update: {
          code?: string
          converted_at?: string | null
          created_at?: string
          credits_awarded?: number
          id?: string
          referred_user_id?: string
          referrer_id?: string
          status?: string
        }
        Relationships: []
      }
      saved_signals: {
        Row: {
          alert_id: string | null
          created_at: string
          id: string
          notes: string | null
          snapshot: Json | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          alert_id?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          snapshot?: Json | null
          user_id: string
        }
        Update: {
          alert_id?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          snapshot?: Json | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_signals_alert_id_fkey"
            columns: ["alert_id"]
            isOneToOne: false
            referencedRelation: "signal_alerts"
            referencedColumns: ["id"]
          },
        ]
      }
      scam_daily_stats: {
        Row: {
          day: string
          flagged: number
          page_views: number
          scans: number
          suspicious: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          day: string
          flagged?: number
          page_views?: number
          scans?: number
          suspicious?: number
          updated_at?: string
        }
        Update: {
          day?: string
          flagged?: number
          page_views?: number
          scans?: number
          suspicious?: number
          updated_at?: string
        }
        Relationships: []
      }
      service_status_probe_requests: {
        Row: {
          request_id: number
          requested_at: string
          service: string
        }
        ComputedFields: never
        Insert: {
          request_id: number
          requested_at?: string
          service: string
        }
        Update: {
          request_id?: number
          requested_at?: string
          service?: string
        }
        Relationships: []
      }
      service_status_samples: {
        Row: {
          checked_at: string
          service: string
          state: string
        }
        ComputedFields: never
        Insert: {
          checked_at: string
          service: string
          state: string
        }
        Update: {
          checked_at?: string
          service?: string
          state?: string
        }
        Relationships: []
      }
      shared_chat_links: {
        Row: {
          conversation_id: string
          created_at: string
          id: string
          title: string
          turns: NonNullable<Json>
          user_id: string
        }
        ComputedFields: never
        Insert: {
          conversation_id: string
          created_at?: string
          id?: string
          title: string
          turns: NonNullable<Json>
          user_id: string
        }
        Update: {
          conversation_id?: string
          created_at?: string
          id?: string
          title?: string
          turns?: NonNullable<Json>
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shared_chat_links_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "playground_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      signal_alert_subscribers: {
        Row: {
          created_at: string
          email: string
          id: string
          status: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      signal_alerts: {
        Row: {
          confidence: number | null
          created_at: string
          direction: string
          entry: number
          fired_at: string
          grade: string
          htf_bias: string | null
          id: string
          killzone: string | null
          markings: Json | null
          models_used: string[] | null
          narration: Json | null
          pair: string
          rationale: string | null
          rr: number | null
          session: string | null
          setup_score: number | null
          sl: number
          structure: Json | null
          swings: Json | null
          tp: number
        }
        ComputedFields: never
        Insert: {
          confidence?: number | null
          created_at?: string
          direction: string
          entry: number
          fired_at?: string
          grade: string
          htf_bias?: string | null
          id?: string
          killzone?: string | null
          markings?: Json | null
          models_used?: string[] | null
          narration?: Json | null
          pair?: string
          rationale?: string | null
          rr?: number | null
          session?: string | null
          setup_score?: number | null
          sl: number
          structure?: Json | null
          swings?: Json | null
          tp: number
        }
        Update: {
          confidence?: number | null
          created_at?: string
          direction?: string
          entry?: number
          fired_at?: string
          grade?: string
          htf_bias?: string | null
          id?: string
          killzone?: string | null
          markings?: Json | null
          models_used?: string[] | null
          narration?: Json | null
          pair?: string
          rationale?: string | null
          rr?: number | null
          session?: string | null
          setup_score?: number | null
          sl?: number
          structure?: Json | null
          swings?: Json | null
          tp?: number
        }
        Relationships: []
      }
      signal_confidence_memory: {
        Row: {
          direction: string
          pair: string
          raw_conf: number
          smoothed_conf: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          direction: string
          pair: string
          raw_conf: number
          smoothed_conf: number
          updated_at?: string
        }
        Update: {
          direction?: string
          pair?: string
          raw_conf?: number
          smoothed_conf?: number
          updated_at?: string
        }
        Relationships: []
      }
      signal_locks: {
        Row: {
          created_at: string
          direction: string
          entry_px: number
          expires_at: string
          instrument: string
          signal: NonNullable<Json>
          sl_px: number
          timeframe: string
          tp1_px: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          direction: string
          entry_px: number
          expires_at: string
          instrument: string
          signal: NonNullable<Json>
          sl_px: number
          timeframe: string
          tp1_px?: number | null
          user_id: string
        }
        Update: {
          created_at?: string
          direction?: string
          entry_px?: number
          expires_at?: string
          instrument?: string
          signal?: NonNullable<Json>
          sl_px?: number
          timeframe?: string
          tp1_px?: number | null
          user_id?: string
        }
        Relationships: []
      }
      signal_paper_trades: {
        Row: {
          broadcast_alert_id: string | null
          confidence: number
          created_at: string
          direction: string
          entry: number
          fired_at: string
          gates: NonNullable<Json>
          grade: string | null
          htf_bias: string | null
          id: string
          killzone: string | null
          models_used: string[] | null
          notes: string | null
          outcome: string | null
          pair: string
          realized_r: number | null
          resolution_method: string | null
          resolved_at: string | null
          reversal_notified_at: string | null
          rr: number | null
          session: string | null
          setup_score: number | null
          sl: number
          tp: number
        }
        ComputedFields: never
        Insert: {
          broadcast_alert_id?: string | null
          confidence: number
          created_at?: string
          direction: string
          entry: number
          fired_at?: string
          gates?: NonNullable<Json>
          grade?: string | null
          htf_bias?: string | null
          id?: string
          killzone?: string | null
          models_used?: string[] | null
          notes?: string | null
          outcome?: string | null
          pair: string
          realized_r?: number | null
          resolution_method?: string | null
          resolved_at?: string | null
          reversal_notified_at?: string | null
          rr?: number | null
          session?: string | null
          setup_score?: number | null
          sl: number
          tp: number
        }
        Update: {
          broadcast_alert_id?: string | null
          confidence?: number
          created_at?: string
          direction?: string
          entry?: number
          fired_at?: string
          gates?: NonNullable<Json>
          grade?: string | null
          htf_bias?: string | null
          id?: string
          killzone?: string | null
          models_used?: string[] | null
          notes?: string | null
          outcome?: string | null
          pair?: string
          realized_r?: number | null
          resolution_method?: string | null
          resolved_at?: string | null
          reversal_notified_at?: string | null
          rr?: number | null
          session?: string | null
          setup_score?: number | null
          sl?: number
          tp?: number
        }
        Relationships: []
      }
      signal_weight_configs: {
        Row: {
          activated_at: string | null
          created_at: string
          created_by: string
          id: string
          notes: string | null
          retired_at: string | null
          status: string
          updated_at: string
          validated: boolean
          validated_at: string | null
          validation_summary: Json | null
          version: number
          weights: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          activated_at?: string | null
          created_at?: string
          created_by: string
          id?: string
          notes?: string | null
          retired_at?: string | null
          status?: string
          updated_at?: string
          validated?: boolean
          validated_at?: string | null
          validation_summary?: Json | null
          version: number
          weights: NonNullable<Json>
        }
        Update: {
          activated_at?: string | null
          created_at?: string
          created_by?: string
          id?: string
          notes?: string | null
          retired_at?: string | null
          status?: string
          updated_at?: string
          validated?: boolean
          validated_at?: string | null
          validation_summary?: Json | null
          version?: number
          weights?: NonNullable<Json>
        }
        Relationships: []
      }
      signal_weight_tuning_runs: {
        Row: {
          best_config_id: string | null
          combinations_tested: number
          created_at: string
          created_by: string | null
          finished_at: string | null
          id: string
          metrics: NonNullable<Json>
          mode: string
          range_end: string
          range_start: string
          started_at: string
          status: string
          symbol: string
        }
        ComputedFields: never
        Insert: {
          best_config_id?: string | null
          combinations_tested?: number
          created_at?: string
          created_by?: string | null
          finished_at?: string | null
          id?: string
          metrics?: NonNullable<Json>
          mode: string
          range_end: string
          range_start: string
          started_at?: string
          status?: string
          symbol: string
        }
        Update: {
          best_config_id?: string | null
          combinations_tested?: number
          created_at?: string
          created_by?: string | null
          finished_at?: string | null
          id?: string
          metrics?: NonNullable<Json>
          mode?: string
          range_end?: string
          range_start?: string
          started_at?: string
          status?: string
          symbol?: string
        }
        Relationships: [
          {
            foreignKeyName: "signal_weight_tuning_runs_best_config_id_fkey"
            columns: ["best_config_id"]
            isOneToOne: false
            referencedRelation: "signal_weight_configs"
            referencedColumns: ["id"]
          },
        ]
      }
      signal_weight_window_results: {
        Row: {
          config_id: string | null
          created_at: string
          expectancy_r: number | null
          fold_index: number
          id: string
          in_sample_end: string
          in_sample_start: string
          in_sample_win_rate: number | null
          max_drawdown_r: number | null
          metrics: NonNullable<Json>
          oos_end: string
          oos_start: string
          passed: boolean
          run_id: string
          sample_size: number
          win_rate: number | null
        }
        ComputedFields: never
        Insert: {
          config_id?: string | null
          created_at?: string
          expectancy_r?: number | null
          fold_index: number
          id?: string
          in_sample_end: string
          in_sample_start: string
          in_sample_win_rate?: number | null
          max_drawdown_r?: number | null
          metrics?: NonNullable<Json>
          oos_end: string
          oos_start: string
          passed?: boolean
          run_id: string
          sample_size?: number
          win_rate?: number | null
        }
        Update: {
          config_id?: string | null
          created_at?: string
          expectancy_r?: number | null
          fold_index?: number
          id?: string
          in_sample_end?: string
          in_sample_start?: string
          in_sample_win_rate?: number | null
          max_drawdown_r?: number | null
          metrics?: NonNullable<Json>
          oos_end?: string
          oos_start?: string
          passed?: boolean
          run_id?: string
          sample_size?: number
          win_rate?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "signal_weight_window_results_config_id_fkey"
            columns: ["config_id"]
            isOneToOne: false
            referencedRelation: "signal_weight_configs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "signal_weight_window_results_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "signal_weight_tuning_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      signup_attempts: {
        Row: {
          country: string | null
          created_at: string
          email: string | null
          id: string
          ip: string
        }
        ComputedFields: never
        Insert: {
          country?: string | null
          created_at?: string
          email?: string | null
          id?: string
          ip: string
        }
        Update: {
          country?: string | null
          created_at?: string
          email?: string | null
          id?: string
          ip?: string
        }
        Relationships: []
      }
      site_announcements: {
        Row: {
          active: boolean
          body: string | null
          created_at: string
          created_by: string | null
          id: string
          kind: string
          link_label: string | null
          link_url: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          body?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          kind?: string
          link_label?: string | null
          link_url?: string | null
          title: string
        }
        Update: {
          active?: boolean
          body?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          kind?: string
          link_label?: string | null
          link_url?: string | null
          title?: string
        }
        Relationships: []
      }
      site_inspect_usage: {
        Row: {
          count: number
          day: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          count?: number
          day?: string
          user_id: string
        }
        Update: {
          count?: number
          day?: string
          user_id?: string
        }
        Relationships: []
      }
      structure_alert_sends: {
        Row: {
          alert_key: string
          asset: string
          created_at: string
          label: string
          price: number
          price_action: string | null
          sweep: string | null
          swing_at: string
          timeframe: string
        }
        ComputedFields: never
        Insert: {
          alert_key: string
          asset: string
          created_at?: string
          label: string
          price: number
          price_action?: string | null
          sweep?: string | null
          swing_at: string
          timeframe: string
        }
        Update: {
          alert_key?: string
          asset?: string
          created_at?: string
          label?: string
          price?: number
          price_action?: string | null
          sweep?: string | null
          swing_at?: string
          timeframe?: string
        }
        Relationships: []
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      swing_audits: {
        Row: {
          asset: string
          backfilled: boolean
          bars_tracked: number
          confluence: string
          entry: number | null
          first_seen_at: string
          kind: string
          label: string
          locked: boolean
          mae_pips: number
          mfe_pips: number
          outcome: string
          price: number
          price_action: string | null
          price_action_strong: boolean
          reached_next_swing: boolean | null
          repainted: boolean
          sweep: string | null
          sweep_strong: boolean
          swing_at: string
          swing_key: string
          target: number | null
          timeframe: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          asset: string
          backfilled?: boolean
          bars_tracked?: number
          confluence?: string
          entry?: number | null
          first_seen_at?: string
          kind: string
          label: string
          locked?: boolean
          mae_pips?: number
          mfe_pips?: number
          outcome?: string
          price: number
          price_action?: string | null
          price_action_strong?: boolean
          reached_next_swing?: boolean | null
          repainted?: boolean
          sweep?: string | null
          sweep_strong?: boolean
          swing_at: string
          swing_key: string
          target?: number | null
          timeframe: string
          updated_at?: string
        }
        Update: {
          asset?: string
          backfilled?: boolean
          bars_tracked?: number
          confluence?: string
          entry?: number | null
          first_seen_at?: string
          kind?: string
          label?: string
          locked?: boolean
          mae_pips?: number
          mfe_pips?: number
          outcome?: string
          price?: number
          price_action?: string | null
          price_action_strong?: boolean
          reached_next_swing?: boolean | null
          repainted?: boolean
          sweep?: string | null
          sweep_strong?: boolean
          swing_at?: string
          swing_key?: string
          target?: number | null
          timeframe?: string
          updated_at?: string
        }
        Relationships: []
      }
      system_settings: {
        Row: {
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      telegram_alert_links: {
        Row: {
          chat_id: string
          code_attempts: number
          code_expires_at: string | null
          created_at: string
          last_error: string | null
          telegram_enabled: boolean
          updated_at: string
          user_id: string
          verification_code: string | null
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          chat_id: string
          code_attempts?: number
          code_expires_at?: string | null
          created_at?: string
          last_error?: string | null
          telegram_enabled?: boolean
          updated_at?: string
          user_id: string
          verification_code?: string | null
          verified_at?: string | null
        }
        Update: {
          chat_id?: string
          code_attempts?: number
          code_expires_at?: string | null
          created_at?: string
          last_error?: string | null
          telegram_enabled?: boolean
          updated_at?: string
          user_id?: string
          verification_code?: string | null
          verified_at?: string | null
        }
        Relationships: []
      }
      terminal_bot_signals: {
        Row: {
          key: string
          payload: Json | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          key: string
          payload?: Json | null
          updated_at?: string
        }
        Update: {
          key?: string
          payload?: Json | null
          updated_at?: string
        }
        Relationships: []
      }
      terminal_copier_snapshot: {
        Row: {
          data: Json | null
          key: string
          lease_id: string | null
          lease_until: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          data?: Json | null
          key: string
          lease_id?: string | null
          lease_until?: string | null
          updated_at?: string | null
        }
        Update: {
          data?: Json | null
          key?: string
          lease_id?: string | null
          lease_until?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      terminal_entry_email_deliveries: {
        Row: {
          entry_at: string
          lease_until: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          entry_at: string
          lease_until?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          entry_at?: string
          lease_until?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "terminal_entry_email_deliveries_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "ops_account_payments"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "terminal_entry_email_deliveries_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      terminal_entry_email_preferences: {
        Row: {
          enabled: boolean
          enabled_at: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          enabled?: boolean
          enabled_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          enabled?: boolean
          enabled_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "terminal_entry_email_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "ops_account_payments"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "terminal_entry_email_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      terminal_strategy_usage: {
        Row: {
          day: string
          last_tick_at: string | null
          seconds: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          day: string
          last_tick_at?: string | null
          seconds?: number
          user_id: string
        }
        Update: {
          day?: string
          last_tick_at?: string | null
          seconds?: number
          user_id?: string
        }
        Relationships: []
      }
      tool_lead_searches: {
        Row: {
          created_at: string
          credits_spent: number
          enriched: boolean
          id: string
          query: string
          results_count: number
          tool_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credits_spent?: number
          enriched?: boolean
          id?: string
          query: string
          results_count?: number
          tool_user_id?: string | null
        }
        Update: {
          created_at?: string
          credits_spent?: number
          enriched?: boolean
          id?: string
          query?: string
          results_count?: number
          tool_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tool_lead_searches_tool_user_id_fkey"
            columns: ["tool_user_id"]
            isOneToOne: false
            referencedRelation: "tool_users"
            referencedColumns: ["id"]
          },
        ]
      }
      tool_user_credit_log: {
        Row: {
          balance_after: number
          created_at: string
          delta: number
          id: string
          metadata: NonNullable<Json>
          reason: string
          tool_user_id: string
        }
        ComputedFields: never
        Insert: {
          balance_after: number
          created_at?: string
          delta: number
          id?: string
          metadata?: NonNullable<Json>
          reason: string
          tool_user_id: string
        }
        Update: {
          balance_after?: number
          created_at?: string
          delta?: number
          id?: string
          metadata?: NonNullable<Json>
          reason?: string
          tool_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tool_user_credit_log_tool_user_id_fkey"
            columns: ["tool_user_id"]
            isOneToOne: false
            referencedRelation: "tool_users"
            referencedColumns: ["id"]
          },
        ]
      }
      tool_users: {
        Row: {
          active: boolean
          created_at: string
          credits: number
          display_name: string | null
          id: string
          last_login_at: string | null
          password_hash: string
          username: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          credits?: number
          display_name?: string | null
          id?: string
          last_login_at?: string | null
          password_hash: string
          username: string
        }
        Update: {
          active?: boolean
          created_at?: string
          credits?: number
          display_name?: string | null
          id?: string
          last_login_at?: string | null
          password_hash?: string
          username?: string
        }
        Relationships: []
      }
      topup_packs: {
        Row: {
          credits: number
          id: string
          label: string
          price_usd: number
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          credits: number
          id: string
          label: string
          price_usd: number
          sort_order?: number
        }
        Update: {
          credits?: number
          id?: string
          label?: string
          price_usd?: number
          sort_order?: number
        }
        Relationships: []
      }
      trade_journal: {
        Row: {
          closed_at: string | null
          created_at: string
          direction: string
          entry: number | null
          id: string
          notes: string | null
          opened_at: string
          outcome: string
          pair: string
          pnl: number | null
          source: string
          stop_loss: number | null
          take_profit: number | null
          tp1_hit_at: string | null
          tp2_hit_at: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          closed_at?: string | null
          created_at?: string
          direction: string
          entry?: number | null
          id?: string
          notes?: string | null
          opened_at?: string
          outcome?: string
          pair?: string
          pnl?: number | null
          source?: string
          stop_loss?: number | null
          take_profit?: number | null
          tp1_hit_at?: string | null
          tp2_hit_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          closed_at?: string | null
          created_at?: string
          direction?: string
          entry?: number | null
          id?: string
          notes?: string | null
          opened_at?: string
          outcome?: string
          pair?: string
          pnl?: number | null
          source?: string
          stop_loss?: number | null
          take_profit?: number | null
          tp1_hit_at?: string | null
          tp2_hit_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      trade_setup_links: {
        Row: {
          created_at: string
          setup_id: string
          trade_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          setup_id: string
          trade_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          setup_id?: string
          trade_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trade_setup_links_setup_id_fkey"
            columns: ["setup_id"]
            isOneToOne: false
            referencedRelation: "trade_setups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trade_setup_links_trade_id_fkey"
            columns: ["trade_id"]
            isOneToOne: false
            referencedRelation: "trade_journal"
            referencedColumns: ["id"]
          },
        ]
      }
      trade_setups: {
        Row: {
          category: string
          color: string
          created_at: string
          description: string | null
          id: string
          name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          color?: string
          created_at?: string
          description?: string | null
          id?: string
          name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string
          color?: string
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      trial_claims: {
        Row: {
          created_at: string
          fingerprint: string | null
          id: string
          ip_hash: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          fingerprint?: string | null
          id?: string
          ip_hash?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          fingerprint?: string | null
          id?: string
          ip_hash?: string | null
          user_id?: string
        }
        Relationships: []
      }
      trusted_device_sessions: {
        Row: {
          created_at: string
          session_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          session_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          session_id?: string
          user_id?: string
        }
        Relationships: []
      }
      trusted_devices: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          label: string | null
          last_used_at: string
          token_hash: string
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string
          id?: string
          label?: string | null
          last_used_at?: string
          token_hash: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          label?: string | null
          last_used_at?: string
          token_hash?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_notifications: {
        Row: {
          body: string | null
          created_at: string
          data: NonNullable<Json>
          id: string
          read_at: string | null
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          read_at?: string | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          read_at?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      user_risk_settings: {
        Row: {
          account_balance_usd: number
          created_at: string
          daily_loss_limit_usd: number | null
          kill_switch_enabled: boolean
          risk_pct: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_balance_usd?: number
          created_at?: string
          daily_loss_limit_usd?: number | null
          kill_switch_enabled?: boolean
          risk_pct?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          account_balance_usd?: number
          created_at?: string
          daily_loss_limit_usd?: number | null
          kill_switch_enabled?: boolean
          risk_pct?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_subscriptions: {
        Row: {
          billing_interval: string
          bot_included: boolean
          created_at: string
          current_period_end: string | null
          current_period_start: string
          id: string
          is_trial: boolean
          lapsed_at: string | null
          lapsed_plan_id: string | null
          plan_id: string
          renewal_due_at: string | null
          renewal_notice_at: string | null
          status: string
          trial_ends_at: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          billing_interval?: string
          bot_included?: boolean
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string
          id?: string
          is_trial?: boolean
          lapsed_at?: string | null
          lapsed_plan_id?: string | null
          plan_id: string
          renewal_due_at?: string | null
          renewal_notice_at?: string | null
          status?: string
          trial_ends_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          billing_interval?: string
          bot_included?: boolean
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string
          id?: string
          is_trial?: boolean
          lapsed_at?: string | null
          lapsed_plan_id?: string | null
          plan_id?: string
          renewal_due_at?: string | null
          renewal_notice_at?: string | null
          status?: string
          trial_ends_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      voice_history: {
        Row: {
          created_at: string
          id: string
          query: string
          reply: string
          source: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          query: string
          reply: string
          source?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          query?: string
          reply?: string
          source?: string | null
          user_id?: string
        }
        Relationships: []
      }
      whatsapp_alert_links: {
        Row: {
          code_attempts: number
          code_expires_at: string | null
          created_at: string | null
          id: string
          last_error: string | null
          phone_number: string
          updated_at: string | null
          user_id: string
          verification_code: string | null
          verified_at: string | null
          whatsapp_enabled: boolean | null
        }
        ComputedFields: never
        Insert: {
          code_attempts?: number
          code_expires_at?: string | null
          created_at?: string | null
          id?: string
          last_error?: string | null
          phone_number: string
          updated_at?: string | null
          user_id: string
          verification_code?: string | null
          verified_at?: string | null
          whatsapp_enabled?: boolean | null
        }
        Update: {
          code_attempts?: number
          code_expires_at?: string | null
          created_at?: string | null
          id?: string
          last_error?: string | null
          phone_number?: string
          updated_at?: string | null
          user_id?: string
          verification_code?: string | null
          verified_at?: string | null
          whatsapp_enabled?: boolean | null
        }
        Relationships: []
      }
      xau_projection_cache: {
        Row: {
          bias: string | null
          bias_at: string | null
          id: string
          payload: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bias?: string | null
          bias_at?: string | null
          id: string
          payload: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          bias?: string | null
          bias_at?: string | null
          id?: string
          payload?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      ops_account_payments: {
        Row: {
          access_status: string | null
          approved_orders: number | null
          created_at: string | null
          email: string | null
          full_name: string | null
          is_trial: boolean | null
          last_paid_at: string | null
          paid_total: number | null
          payment_status: string | null
          pending_orders: number | null
          plan_ends_at: string | null
          plan_id: string | null
          subscription_status: string | null
          user_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "user_subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      v_scan_charge_mismatches: {
        Row: {
          callers: string[] | null
          charge_count: number | null
          first_at: string | null
          last_at: string | null
          reasons: string[] | null
          scan_id: string | null
          sources: string[] | null
          total_amount: number | null
          user_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      acquire_insight_generation_job: {
        Args: { _job_key: string; _lease_seconds?: number }
        Returns: {
          article_parts: NonNullable<Json>
          consecutive_rate_limits: number
          created_at: string
          id: string
          job_key: string
          last_completed_at: string | null
          last_error: string | null
          last_index_status: Json | null
          last_insight_id: string | null
          last_model: string | null
          last_started_at: string | null
          last_topic_id: string | null
          locked_until: string | null
          pause_reason: string | null
          research: Json | null
          run_day: string | null
          selected_site_url: string | null
          status: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "insight_generation_jobs"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      activate_founding_trial: {
        Args: { _plan_id: string; _user_id: string }
        Returns: undefined
      }
      add_api_key_tokens: {
        Args: { p_key: string; p_tokens: number }
        Returns: undefined
      }
      admin_auto_scan_cron_history: {
        Args: Record<PropertyKey, never>
        Returns: {
          end_time: string
          job_pid: number
          jobid: number
          return_message: string
          runid: number
          start_time: string
          status: string
        }[]
      }
      admin_email_recipient_known: {
        Args: { _email: string }
        Returns: boolean
      }
      apply_referral_code: { Args: { _code: string }; Returns: Json }
      approve_payment_order_atomic: {
        Args: { _by: string; _expected_hash?: string; _order_id: string }
        Returns: Json
      }
      approve_reviewed_payment: {
        Args: { _by: string; _order_id: string; _reviewed_hash: string }
        Returns: Json
      }
      award_founding_referral: {
        Args: { _application_id: string }
        Returns: Json
      }
      award_founding_referral_by_user: {
        Args: { _user_id: string }
        Returns: undefined
      }
      bind_terminal_receiver: {
        Args: { _account: string; _ip: string; _key: string }
        Returns: Json
      }
      bug_notify_dispatch: {
        Args: { _fingerprint: string; _kind: string; _occurrences: number }
        Returns: undefined
      }
      bump_ask_jenvu_anon: { Args: { _bucket: string }; Returns: number }
      bump_scam_stat: {
        Args: { _kind: string; _verdict?: string }
        Returns: undefined
      }
      bump_site_inspect: {
        Args: { _limit: number; _user_id: string }
        Returns: boolean
      }
      cancel_user_plan: { Args: { _user_id: string }; Returns: Json }
      charge_extension_usage: {
        Args: {
          _amount: number
          _metadata?: Json
          _request_id: string
          _user_id: string
        }
        Returns: number
      }
      charge_terminal_daily_access: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      check_account_device_request: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      claim_free_trial: { Args: Record<PropertyKey, never>; Returns: Json }
      claim_purchase_promo: { Args: { _order_id: string }; Returns: undefined }
      claim_terminal_copier_snapshot: {
        Args: { _lease: string }
        Returns: boolean
      }
      claim_terminal_entry_email: {
        Args: { _entry_at: string; _user_id: string }
        Returns: boolean
      }
      close_chat_session: { Args: { _session_id: string }; Returns: undefined }
      community_block_between: { Args: { _other: string }; Returns: boolean }
      community_bump_counter: {
        Args: { _col: string; _delta: number; _post_id: string }
        Returns: undefined
      }
      community_get_tier: { Args: { _user_id: string }; Returns: string }
      community_parent_visible: { Args: { _parent: string }; Returns: boolean }
      complete_founding_meet: {
        Args: { _application_id: string; _reviewer: string }
        Returns: boolean
      }
      convert_referral: { Args: { _user_id: string }; Returns: undefined }
      copier_trade_totals: { Args: { _account?: string }; Returns: Json }
      copier_usage_range: {
        Args: { _account?: string; _end: string; _start: string }
        Returns: Json
      }
      copier_usage_totals: {
        Args: { _account?: string; _days?: number }
        Returns: Json
      }
      create_chat_session: {
        Args: { _email: string; _name: string; _user_agent?: string }
        Returns: {
          session_id: string
          session_token: string
        }[]
      }
      current_profile_plan: { Args: { _user_id: string }; Returns: string }
      email_delivery_state: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      ensure_free_account: { Args: { _user_id: string }; Returns: boolean }
      error_fingerprint: {
        Args: { _message: string; _stack: string }
        Returns: string
      }
      expire_credits: { Args: Record<PropertyKey, never>; Returns: number }
      expire_my_pro_trial: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      expire_pro_trials: { Args: Record<PropertyKey, never>; Returns: number }
      expire_trial_account: { Args: { _user_id: string }; Returns: boolean }
      founding_bot_check: { Args: { _user_id: string }; Returns: Json }
      free_trial_eligible: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      fund_founding_application_atomic: {
        Args: { _application_id: string; _user_id: string }
        Returns: boolean
      }
      get_guest_messages: {
        Args: { _token: string }
        Returns: {
          content: string
          created_at: string
          id: string
          sender: string
          session_status: string
        }[]
      }
      get_live_scanner_status: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_or_create_referral_code: {
        Args: { _user_id: string }
        Returns: string
      }
      grant_credits: {
        Args: {
          _amount: number
          _metadata?: Json
          _reason: string
          _user_id: string
        }
        Returns: number
      }
      grant_monthly_credits: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      has_lg_role: {
        Args: {
          _role: Database["public"]["Enums"]["lg_role"]
          _user_id: string
        }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      id_actions_locked: { Args: { _user_id: string }; Returns: boolean }
      is_founding_member: { Args: { _user_id: string }; Returns: boolean }
      journal_stats: { Args: { _from?: string; _to?: string }; Returns: Json }
      jx_bot_seats_taken: { Args: Record<PropertyKey, never>; Returns: number }
      lg_charge_credits: {
        Args: {
          _credits: number
          _kind: string
          _meta?: Json
          _ref?: string
          _user_id: string
        }
        Returns: number
      }
      lg_credit_state: {
        Args: { _user_id?: string }
        Returns: {
          monthly_limit: number
          remaining: number
          used: number
        }[]
      }
      log_charge_audit: {
        Args: {
          _amount: number
          _balance_after: number
          _caller: string
          _metadata?: Json
          _reason: string
          _request_ip: string
          _scan_id: string
          _source: string
          _symbol: string
          _user_agent: string
          _user_id: string
        }
        Returns: string
      }
      log_error: {
        Args: {
          _mechanism?: string
          _message: string
          _metadata?: Json
          _route?: string
          _severity?: string
          _source?: string
          _stack?: string
          _user_agent?: string
        }
        Returns: string
      }
      mail_claim_address: { Args: { _local_part: string }; Returns: string }
      mail_directory_search: {
        Args: { _q: string }
        Returns: {
          address: string
          full_name: string
        }[]
      }
      mail_get_badges: {
        Args: { _addresses: string[] }
        Returns: {
          address: string
          tier: string
        }[]
      }
      mail_list_my_addresses: {
        Args: Record<PropertyKey, never>
        Returns: {
          address: string
          created_at: string
          is_primary: boolean
          local_part: string
        }[]
      }
      mail_send: {
        Args: {
          _body: string
          _from_address?: string
          _subject: string
          _to_address: string
        }
        Returns: string
      }
      mail_system_send: {
        Args: {
          _body: string
          _from_address: string
          _subject: string
          _to_user_id: string
        }
        Returns: string
      }
      mark_chat_read: { Args: { _session_id: string }; Returns: undefined }
      monitor_service_status: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      next_first_of_month: { Args: { _t: string }; Returns: string }
      ops_payment_totals: { Args: Record<PropertyKey, never>; Returns: Json }
      post_admin_message: {
        Args: { _content: string; _session_id: string }
        Returns: string
      }
      post_guest_message: {
        Args: { _content: string; _token: string }
        Returns: string
      }
      process_founding_bot_milestones: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      process_founding_renewals: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      process_free_monthly_credit: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      process_paid_plan_expiry: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      process_plan_gift_credit: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      public_home_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      publish_daily_insight: {
        Args: { _article: Json; _day: string; _lease: string }
        Returns: string
      }
      read_shared_chat: { Args: { link_id: string }; Returns: Json }
      record_copier_daily_guard: {
        Args: {
          _account: string
          _equity: number
          _license: string
          _locked?: boolean
          _start: number
        }
        Returns: Json
      }
      redeem_api_credit_promo: {
        Args: { _code: string; _user_id: string }
        Returns: Json
      }
      redeem_plan_gift: {
        Args: { _code: string; _user_id: string }
        Returns: Json
      }
      register_account_device_session: {
        Args: { _session_id: string; _user_agent: string; _user_id: string }
        Returns: boolean
      }
      reject_payment_order_atomic: {
        Args: { _by: string; _order_id: string; _reason: string }
        Returns: boolean
      }
      release_founding_credit: { Args: { _user_id: string }; Returns: boolean }
      release_unstarted_image_credit: {
        Args: { _id: string; _user_id: string }
        Returns: number
      }
      remove_inactive_mt5_account: {
        Args: { _account: string; _owner: string }
        Returns: Json
      }
      renew_founding_plan: {
        Args: { _plan_id: string; _user_id: string }
        Returns: undefined
      }
      reserve_admin_email: {
        Args: {
          p_body: string
          p_box: string
          p_contact_message_id: string
          p_id: string
          p_limit: number
          p_sender: string
          p_subject: string
          p_to: string
        }
        Returns: boolean
      }
      reserve_image_credit: {
        Args: { _id: string; _user_id: string }
        Returns: boolean
      }
      resync_all_credit_lots: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      revoke_pro_trial: {
        Args: { _reason?: string; _user_id: string }
        Returns: undefined
      }
      save_terminal_copier_snapshot: {
        Args: { _data: Json; _lease: string }
        Returns: boolean
      }
      seed_default_setups: { Args: { _user_id: string }; Returns: undefined }
      service_status_daily_history: {
        Args: Record<PropertyKey, never>
        Returns: {
          checked_at: string
          service: string
          state: string
        }[]
      }
      set_user_plan: {
        Args: { _billing_interval?: string; _plan_id: string; _user_id: string }
        Returns: undefined
      }
      settle_image_credit: {
        Args: {
          _id: string
          _input: number
          _metadata: Json
          _output: number
          _user_id: string
        }
        Returns: number
      }
      spend_credits: {
        Args: {
          _amount: number
          _metadata?: Json
          _reason: string
          _user_id: string
        }
        Returns: number
      }
      start_founding_month: { Args: { _user_id: string }; Returns: boolean }
      start_signup_trial: { Args: { _user_id: string }; Returns: Json }
      tick_terminal_strategy_usage: {
        Args: { _add?: boolean }
        Returns: number
      }
      user_has_plan_feature: {
        Args: { _feature: string; _user_id: string }
        Returns: boolean
      }
      verify_cron_secret: { Args: { _secret: string }; Returns: boolean }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
      community_report_status: "open" | "reviewed" | "actioned" | "dismissed"
      community_verified_tier: "gold" | "blue"
      killzone_session: "london" | "new_york" | "asia"
      lg_role: "admin" | "member"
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
      app_role: ["admin", "moderator", "user"],
      community_report_status: ["open", "reviewed", "actioned", "dismissed"],
      community_verified_tier: ["gold", "blue"],
      killzone_session: ["london", "new_york", "asia"],
      lg_role: ["admin", "member"],
    },
  },
} as const
