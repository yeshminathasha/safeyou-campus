/**
 * Hand-derived from docs/assumed-schema.md — regenerate with
 * `supabase gen types typescript` once a real project exists.
 * Do not treat as final; the shape here mirrors
 * supabase/migrations/0001_init_draft.sql exactly.
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string | null;
          phone: string | null;
          avatar_url: string | null;
          date_of_birth: string | null;
          emergency_message: string | null;
          home_lat: number | null;
          home_lng: number | null;
          is_onboarded: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name?: string | null;
          phone?: string | null;
          avatar_url?: string | null;
          date_of_birth?: string | null;
          emergency_message?: string | null;
          home_lat?: number | null;
          home_lng?: number | null;
          is_onboarded?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['profiles']['Insert']>;
        Relationships: [];
      };
      contacts: {
        Row: {
          id: string;
          user_id: string;
          contact_user_id: string | null;
          name: string;
          phone: string;
          relationship: string | null;
          priority: number;
          is_app_user: boolean;
          invite_status: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          contact_user_id?: string | null;
          name: string;
          phone: string;
          relationship?: string | null;
          priority?: number;
          is_app_user?: boolean;
          invite_status?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['contacts']['Insert']>;
        Relationships: [];
      };
      journeys: {
        Row: {
          id: string;
          user_id: string;
          start_lat: number;
          start_lng: number;
          start_address: string | null;
          destination_lat: number | null;
          destination_lng: number | null;
          destination_address: string | null;
          planned_route: Json | null;
          notify_contact_ids: string[] | null;
          status: string;
          eta: string | null;
          started_at: string;
          ended_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          start_lat: number;
          start_lng: number;
          start_address?: string | null;
          destination_lat?: number | null;
          destination_lng?: number | null;
          destination_address?: string | null;
          planned_route?: Json | null;
          notify_contact_ids?: string[] | null;
          status?: string;
          eta?: string | null;
          started_at?: string;
          ended_at?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['journeys']['Insert']>;
        Relationships: [];
      };
      journey_locations: {
        Row: {
          id: string;
          journey_id: string;
          lat: number;
          lng: number;
          recorded_at: string;
          speed: number | null;
          heading: number | null;
          accuracy: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          journey_id: string;
          lat: number;
          lng: number;
          recorded_at?: string;
          speed?: number | null;
          heading?: number | null;
          accuracy?: number | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['journey_locations']['Insert']>;
        Relationships: [];
      };
      incidents: {
        Row: {
          id: string;
          reporter_id: string | null;
          type: string;
          description: string | null;
          lat: number;
          lng: number;
          address: string | null;
          severity: string;
          occurred_at: string;
          moderation_status: string;
          moderated_by: string | null;
          moderated_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          reporter_id?: string | null;
          type: string;
          description?: string | null;
          lat: number;
          lng: number;
          address?: string | null;
          severity?: string;
          occurred_at?: string;
          moderation_status?: string;
          moderated_by?: string | null;
          moderated_at?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['incidents']['Insert']>;
        Relationships: [];
      };
      sos_events: {
        Row: {
          id: string;
          user_id: string;
          journey_id: string | null;
          lat: number;
          lng: number;
          triggered_at: string;
          trigger_source: string | null;
          status: string;
          resolved_at: string | null;
          resolved_by: string | null;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          journey_id?: string | null;
          lat: number;
          lng: number;
          triggered_at?: string;
          trigger_source?: string | null;
          status?: string;
          resolved_at?: string | null;
          resolved_by?: string | null;
          notes?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['sos_events']['Insert']>;
        Relationships: [];
      };
      sos_event_contacts: {
        Row: {
          id: string;
          sos_event_id: string;
          contact_id: string;
          notification_channel: string | null;
          delivery_status: string;
          notified_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          sos_event_id: string;
          contact_id: string;
          notification_channel?: string | null;
          delivery_status?: string;
          notified_at?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['sos_event_contacts']['Insert']>;
        Relationships: [];
      };
      risk_zones: {
        Row: {
          id: string;
          name: string | null;
          description: string | null;
          risk_level: string;
          source: string | null;
          center_lat: number;
          center_lng: number;
          radius_meters: number | null;
          polygon: Json | null;
          is_active: boolean;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name?: string | null;
          description?: string | null;
          risk_level?: string;
          source?: string | null;
          center_lat: number;
          center_lng: number;
          radius_meters?: number | null;
          polygon?: Json | null;
          is_active?: boolean;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['risk_zones']['Insert']>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
