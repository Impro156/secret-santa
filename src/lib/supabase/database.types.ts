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
      audit_events: {
        Row: {
          actor_id: string | null
          created_at: string
          details: NonNullable<Json>
          event_type: string
          id: number
          room_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          event_type: string
          id?: never
          room_id: string
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          event_type?: string
          id?: never
          room_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_events_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      draws: {
        Row: {
          created_at: string
          locked_at: string | null
          mapping: NonNullable<Json>
          room_id: string
          version: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          locked_at?: string | null
          mapping: NonNullable<Json>
          room_id: string
          version: number
        }
        Update: {
          created_at?: string
          locked_at?: string | null
          mapping?: NonNullable<Json>
          room_id?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "draws_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: true
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      exclusions: {
        Row: {
          created_at: string
          giver_id: string
          recipient_id: string
          room_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          giver_id: string
          recipient_id: string
          room_id: string
        }
        Update: {
          created_at?: string
          giver_id?: string
          recipient_id?: string
          room_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "exclusions_giver_id_fkey"
            columns: ["giver_id"]
            isOneToOne: false
            referencedRelation: "participants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exclusions_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "participants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exclusions_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      invitation_attempts: {
        Row: {
          blocked_until: string | null
          failed_attempts: number
          invitation_id: string
        }
        ComputedFields: never
        Insert: {
          blocked_until?: string | null
          failed_attempts?: number
          invitation_id: string
        }
        Update: {
          blocked_until?: string | null
          failed_attempts?: number
          invitation_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "invitation_attempts_invitation_id_fkey"
            columns: ["invitation_id"]
            isOneToOne: true
            referencedRelation: "invitations"
            referencedColumns: ["id"]
          },
        ]
      }
      invitations: {
        Row: {
          created_at: string
          created_by: string
          expected_nickname: string | null
          expires_at: string
          id: string
          revoked_at: string | null
          room_id: string
          status: Database["public"]["Enums"]["invitation_status"]
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          expected_nickname?: string | null
          expires_at: string
          id?: string
          revoked_at?: string | null
          room_id: string
          status?: Database["public"]["Enums"]["invitation_status"]
          token_hash: string
        }
        Update: {
          created_at?: string
          created_by?: string
          expected_nickname?: string | null
          expires_at?: string
          id?: string
          revoked_at?: string | null
          room_id?: string
          status?: Database["public"]["Enums"]["invitation_status"]
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "invitations_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      organizer_invitations: {
        Row: {
          accepted_at: string | null
          created_at: string
          created_by: string
          email: string
          expires_at: string
          id: string
          revoked_at: string | null
          room_id: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          created_at?: string
          created_by: string
          email: string
          expires_at: string
          id?: string
          revoked_at?: string | null
          room_id: string
          token_hash: string
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          created_by?: string
          email?: string
          expires_at?: string
          id?: string
          revoked_at?: string | null
          room_id?: string
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "organizer_invitations_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      participant_gift_status: {
        Row: {
          participant_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          participant_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          participant_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "participant_gift_status_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: true
            referencedRelation: "participants"
            referencedColumns: ["id"]
          },
        ]
      }
      participant_hints: {
        Row: {
          body: string
          created_at: string
          giver_id: string
          id: string
          recipient_id: string
          room_id: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          giver_id: string
          id?: string
          recipient_id: string
          room_id: string
          sender_id: string
        }
        Update: {
          body?: string
          created_at?: string
          giver_id?: string
          id?: string
          recipient_id?: string
          room_id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "participant_hints_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "participant_hints_room_id_giver_id_fkey"
            columns: ["room_id", "giver_id"]
            isOneToOne: false
            referencedRelation: "participants"
            referencedColumns: ["room_id", "id"]
          },
          {
            foreignKeyName: "participant_hints_room_id_recipient_id_fkey"
            columns: ["room_id", "recipient_id"]
            isOneToOne: false
            referencedRelation: "participants"
            referencedColumns: ["room_id", "id"]
          },
          {
            foreignKeyName: "participant_hints_room_id_sender_id_fkey"
            columns: ["room_id", "sender_id"]
            isOneToOne: false
            referencedRelation: "participants"
            referencedColumns: ["room_id", "id"]
          },
        ]
      }
      participants: {
        Row: {
          auth_user_id: string | null
          group_label: string | null
          id: string
          joined_at: string
          nickname: string
          removed_at: string | null
          room_id: string
          token_expires_at: string
          token_hash: string
          verified_email: string | null
        }
        ComputedFields: never
        Insert: {
          auth_user_id?: string | null
          group_label?: string | null
          id?: string
          joined_at?: string
          nickname: string
          removed_at?: string | null
          room_id: string
          token_expires_at?: string
          token_hash: string
          verified_email?: string | null
        }
        Update: {
          auth_user_id?: string | null
          group_label?: string | null
          id?: string
          joined_at?: string
          nickname?: string
          removed_at?: string | null
          room_id?: string
          token_expires_at?: string
          token_hash?: string
          verified_email?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "participants_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      room_announcements: {
        Row: {
          body: string
          created_at: string
          created_by: string
          id: string
          room_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          created_by: string
          id?: string
          room_id: string
        }
        Update: {
          body?: string
          created_at?: string
          created_by?: string
          id?: string
          room_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "room_announcements_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      room_organizers: {
        Row: {
          created_at: string
          invited_by: string | null
          role: string
          room_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          invited_by?: string | null
          role: string
          room_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          invited_by?: string | null
          role?: string
          room_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "room_organizers_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      room_party_presence: {
        Row: {
          checked_in_at: string
          participant_id: string
          room_id: string
        }
        ComputedFields: never
        Insert: {
          checked_in_at?: string
          participant_id: string
          room_id: string
        }
        Update: {
          checked_in_at?: string
          participant_id?: string
          room_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "room_party_presence_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: true
            referencedRelation: "participants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "room_party_presence_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "room_party_presence_room_id_participant_id_fkey"
            columns: ["room_id", "participant_id"]
            isOneToOne: false
            referencedRelation: "participants"
            referencedColumns: ["room_id", "id"]
          },
        ]
      }
      rooms: {
        Row: {
          allowed_email_domains: string[]
          avoid_same_group: boolean
          budget_amount: number | null
          completed_at: string | null
          created_at: string
          currency_code: string
          draw_version: number
          event_date: string | null
          id: string
          instructions: string
          locked_at: string | null
          name: string
          organizer_id: string
          party_mode_enabled: boolean
          pin_hash: string
          reveal_at: string | null
          status: Database["public"]["Enums"]["room_status"]
          theme_key: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          allowed_email_domains?: string[]
          avoid_same_group?: boolean
          budget_amount?: number | null
          completed_at?: string | null
          created_at?: string
          currency_code?: string
          draw_version?: number
          event_date?: string | null
          id?: string
          instructions?: string
          locked_at?: string | null
          name: string
          organizer_id: string
          party_mode_enabled?: boolean
          pin_hash: string
          reveal_at?: string | null
          status?: Database["public"]["Enums"]["room_status"]
          theme_key?: string
          updated_at?: string
        }
        Update: {
          allowed_email_domains?: string[]
          avoid_same_group?: boolean
          budget_amount?: number | null
          completed_at?: string | null
          created_at?: string
          currency_code?: string
          draw_version?: number
          event_date?: string | null
          id?: string
          instructions?: string
          locked_at?: string | null
          name?: string
          organizer_id?: string
          party_mode_enabled?: boolean
          pin_hash?: string
          reveal_at?: string | null
          status?: Database["public"]["Enums"]["room_status"]
          theme_key?: string
          updated_at?: string
        }
        Relationships: []
      }
      wishlists: {
        Row: {
          items: string
          participant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          items?: string
          participant_id: string
          updated_at?: string
        }
        Update: {
          items?: string
          participant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "wishlists_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: true
            referencedRelation: "participants"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      create_named_invitations: {
        Args: { p_nicknames: string[]; p_room_id: string }
        Returns: {
          nickname: string
          token: string
        }[]
      }
      create_secret_santa_invitation: {
        Args: { p_expires_in_days?: number; p_room_id: string }
        Returns: string
      }
      create_secret_santa_room: {
        Args: {
          p_allowed_email_domains?: string[]
          p_budget_amount?: number
          p_currency_code?: string
          p_event_date?: string
          p_instructions?: string
          p_name: string
          p_pin: string
        }
        Returns: string
      }
      get_invitation_requirements: {
        Args: { p_invite_token: string }
        Returns: {
          room_name: string
          verified_email_required: boolean
        }[]
      }
      join_secret_santa_room: {
        Args: { p_invite_token: string; p_nickname: string; p_pin: string }
        Returns: {
          budget_amount: number
          currency_code: string
          event_date: string
          participant_id: string
          participant_token: string
          room_name: string
        }[]
      }
      organizer_accept_member_invitation: {
        Args: { p_token: string }
        Returns: string
      }
      organizer_complete_room: { Args: { p_room_id: string }; Returns: boolean }
      organizer_create_announcement: {
        Args: { p_body: string; p_room_id: string }
        Returns: string
      }
      organizer_create_member_invitation: {
        Args: { p_email: string; p_room_id: string }
        Returns: string
      }
      organizer_get_gift_progress: {
        Args: { p_room_id: string }
        Returns: {
          participant_count: number
          status: string
        }[]
      }
      organizer_get_participant_export: {
        Args: { p_room_id: string }
        Returns: {
          gift_status: string
          group_label: string
          joined_at: string
          nickname: string
          wishlist: string
        }[]
      }
      organizer_issue_recovery_link: {
        Args: { p_participant_id: string; p_room_id: string }
        Returns: string
      }
      organizer_list_members: {
        Args: { p_room_id: string }
        Returns: {
          created_at: string
          email: string
          role: string
          user_id: string
        }[]
      }
      organizer_remove_participant: {
        Args: { p_participant_id: string; p_room_id: string }
        Returns: boolean
      }
      organizer_reset_room: { Args: { p_room_id: string }; Returns: boolean }
      organizer_revoke_invitation: {
        Args: { p_invitation_id: string }
        Returns: boolean
      }
      organizer_revoke_member: {
        Args: { p_room_id: string; p_user_id: string }
        Returns: boolean
      }
      organizer_save_draw: {
        Args: { p_lock?: boolean; p_mapping: Json; p_room_id: string }
        Returns: number
      }
      organizer_set_reveal_time: {
        Args: { p_party_mode: boolean; p_reveal_at: string | null; p_room_id: string }
        Returns: boolean
      }
      organizer_update_participant_group: {
        Args: {
          p_group_label: string
          p_participant_id: string
          p_room_id: string
        }
        Returns: boolean
      }
      organizer_update_room_settings: {
        Args: {
          p_allowed_email_domains: string[]
          p_avoid_same_group: boolean
          p_room_id: string
          p_theme_key: string
        }
        Returns: boolean
      }
      participant_get_gift_status: {
        Args: { p_token: string }
        Returns: string
      }
      participant_get_party_count: {
        Args: { p_token: string }
        Returns: number | null
      }
      participant_get_status: {
        Args: { p_token: string }
        Returns: {
          budget_amount: number
          currency_code: string
          editable: boolean
          event_date: string | null
          gift_status: string
          nickname: string
          party_mode_enabled: boolean
          reveal_at: string | null
          room_name: string
          room_status: Database["public"]["Enums"]["room_status"]
          theme_key: string
          wishlist: string | null
        }[]
      }
      participant_list_announcements: {
        Args: { p_token: string }
        Returns: {
          body: string
          created_at: string
        }[]
      }
      participant_list_hints: {
        Args: { p_token: string }
        Returns: {
          body: string
          created_at: string
          sender_is_you: boolean
        }[]
      }
      participant_list_recoverable_rooms: {
        Args: Record<PropertyKey, never>
        Returns: {
          event_date: string | null
          room_id: string
          room_name: string
        }[]
      }
      participant_party_checkin: { Args: { p_token: string }; Returns: number }
      participant_recover_session: {
        Args: { p_room_id: string }
        Returns: string | null
      }
      participant_reveal: {
        Args: { p_token: string }
        Returns: {
          giver_nickname: string
          recipient_nickname: string
          recipient_wishlist: string
        }[]
      }
      participant_send_hint: {
        Args: { p_body: string; p_token: string }
        Returns: boolean
      }
      participant_update_gift_status: {
        Args: { p_status: string; p_token: string }
        Returns: boolean
      }
      participant_update_nickname: {
        Args: { p_nickname: string; p_token: string }
        Returns: boolean
      }
      participant_update_wishlist: {
        Args: { p_items: string; p_token: string }
        Returns: boolean
      }
    }
    Enums: {
      invitation_status: "active" | "revoked"
      room_status: "open" | "draw_locked" | "completed" | "reset"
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
      invitation_status: ["active", "revoked"],
      room_status: ["open", "draw_locked", "completed", "reset"],
    },
  },
} as const
