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
      participants: {
        Row: {
          id: string
          joined_at: string
          nickname: string
          removed_at: string | null
          room_id: string
          token_expires_at: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          joined_at?: string
          nickname: string
          removed_at?: string | null
          room_id: string
          token_expires_at?: string
          token_hash: string
        }
        Update: {
          id?: string
          joined_at?: string
          nickname?: string
          removed_at?: string | null
          room_id?: string
          token_expires_at?: string
          token_hash?: string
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
      rooms: {
        Row: {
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
          pin_hash: string
          status: Database["public"]["Enums"]["room_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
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
          pin_hash: string
          status?: Database["public"]["Enums"]["room_status"]
          updated_at?: string
        }
        Update: {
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
          pin_hash?: string
          status?: Database["public"]["Enums"]["room_status"]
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
      create_secret_santa_invitation: {
        Args: { p_expires_in_days?: number; p_room_id: string }
        Returns: string
      }
      create_secret_santa_room: {
        Args: {
          p_budget_amount?: number
          p_currency_code?: string
          p_event_date?: string
          p_instructions?: string
          p_name: string
          p_pin: string
        }
        Returns: string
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
      organizer_complete_room: { Args: { p_room_id: string }; Returns: boolean }
      organizer_remove_participant: {
        Args: { p_participant_id: string; p_room_id: string }
        Returns: boolean
      }
      organizer_reset_room: { Args: { p_room_id: string }; Returns: boolean }
      organizer_revoke_invitation: {
        Args: { p_invitation_id: string }
        Returns: boolean
      }
      organizer_save_draw: {
        Args: { p_lock?: boolean; p_mapping: Json; p_room_id: string }
        Returns: number
      }
      participant_get_status: {
        Args: { p_token: string }
        Returns: {
          budget_amount: number
          currency_code: string
          editable: boolean
          event_date: string
          nickname: string
          room_name: string
          room_status: Database["public"]["Enums"]["room_status"]
          wishlist: string
        }[]
      }
      participant_reveal: {
        Args: { p_token: string }
        Returns: {
          giver_nickname: string
          recipient_nickname: string
          recipient_wishlist: string
        }[]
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
