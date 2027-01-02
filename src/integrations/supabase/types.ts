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
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      admins: {
        Row: {
          created_at: string
          email: string
          role: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          role?: string
        }
        Update: {
          created_at?: string
          email?: string
          role?: string
        }
        Relationships: []
      }
      apple_devices: {
        Row: {
          created_at: string
          device_id: string
          push_token: string
          serial: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          device_id: string
          push_token: string
          serial: string
        }
        Update: {
          created_at?: string
          device_id?: string
          push_token?: string
          serial?: string
        }
        Relationships: [
          {
            foreignKeyName: "apple_devices_serial_fkey"
            columns: ["serial"]
            isOneToOne: false
            referencedRelation: "apple_passes"
            referencedColumns: ["serial"]
          },
        ]
      }
      apple_pass_identity: {
        Row: {
          cert_expires_at: string | null
          cert_pem: string | null
          cert_uploaded_at: string | null
          csr_pem: string | null
          id: boolean
          key_created_at: string | null
          last_push_at: string | null
          last_push_status: string | null
          pass_type_id: string
          private_key: string | null
          provider_address: string | null
          provider_email: string | null
          provider_name: string
          provider_phone: string | null
          team_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cert_expires_at?: string | null
          cert_pem?: string | null
          cert_uploaded_at?: string | null
          csr_pem?: string | null
          id?: boolean
          key_created_at?: string | null
          last_push_at?: string | null
          last_push_status?: string | null
          pass_type_id?: string
          private_key?: string | null
          provider_address?: string | null
          provider_email?: string | null
          provider_name?: string
          provider_phone?: string | null
          team_id?: string
          updated_at?: string
        }
        Update: {
          cert_expires_at?: string | null
          cert_pem?: string | null
          cert_uploaded_at?: string | null
          csr_pem?: string | null
          id?: boolean
          key_created_at?: string | null
          last_push_at?: string | null
          last_push_status?: string | null
          pass_type_id?: string
          private_key?: string | null
          provider_address?: string | null
          provider_email?: string | null
          provider_name?: string
          provider_phone?: string | null
          team_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      apple_passes: {
        Row: {
          auth_token: string
          brand: string
          client_id: string
          created_at: string
          scan_code: string
          serial: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_token?: string
          brand?: string
          client_id: string
          created_at?: string
          scan_code?: string
          serial?: string
          updated_at?: string
        }
        Update: {
          auth_token?: string
          brand?: string
          client_id?: string
          created_at?: string
          scan_code?: string
          serial?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "apple_passes_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: true
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apple_passes_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: true
            referencedRelation: "team_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      appointment_payments: {
        Row: {
          amount: number
          appointment_id: string
          auth_token: string | null
          created_at: string
          external_id: string | null
          id: string
          paid_at: string | null
          provider: string
          reference: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          appointment_id: string
          auth_token?: string | null
          created_at?: string
          external_id?: string | null
          id?: string
          paid_at?: string | null
          provider: string
          reference?: string | null
          status?: string
        }
        Update: {
          amount?: number
          appointment_id?: string
          auth_token?: string | null
          created_at?: string
          external_id?: string | null
          id?: string
          paid_at?: string | null
          provider?: string
          reference?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointment_payments_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
        ]
      }
      appointment_prices: {
        Row: {
          appointment_id: string
          price: number
        }
        ComputedFields: never
        Insert: {
          appointment_id: string
          price: number
        }
        Update: {
          appointment_id?: string
          price?: number
        }
        Relationships: [
          {
            foreignKeyName: "appointment_prices_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: true
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
        ]
      }
      appointments: {
        Row: {
          booking_key: string | null
          client_id: string
          completed_at: string | null
          confirmed_by_client: boolean
          created_at: string
          created_by: string
          end_at: string | null
          hold_until: string | null
          id: string
          notes: string | null
          preferred_date: string | null
          preferred_window: string | null
          promo_id: string | null
          reminder_sent_at: string | null
          review_request_sent_at: string | null
          service_id: string | null
          source: Json | null
          staff_id: string | null
          start_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          booking_key?: string | null
          client_id: string
          completed_at?: string | null
          confirmed_by_client?: boolean
          created_at?: string
          created_by?: string
          end_at?: string | null
          hold_until?: string | null
          id?: string
          notes?: string | null
          preferred_date?: string | null
          preferred_window?: string | null
          promo_id?: string | null
          reminder_sent_at?: string | null
          review_request_sent_at?: string | null
          service_id?: string | null
          source?: Json | null
          staff_id?: string | null
          start_at?: string | null
          status?: string
        }
        Update: {
          booking_key?: string | null
          client_id?: string
          completed_at?: string | null
          confirmed_by_client?: boolean
          created_at?: string
          created_by?: string
          end_at?: string | null
          hold_until?: string | null
          id?: string
          notes?: string | null
          preferred_date?: string | null
          preferred_window?: string | null
          promo_id?: string | null
          reminder_sent_at?: string | null
          review_request_sent_at?: string | null
          service_id?: string | null
          source?: Json | null
          staff_id?: string | null
          start_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointments_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "team_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_promo_id_fkey"
            columns: ["promo_id"]
            isOneToOne: false
            referencedRelation: "promos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
      card_requests: {
        Row: {
          attribution: Json | null
          birthday_month: number | null
          client_id: string | null
          consent: boolean | null
          created_at: string | null
          decided_at: string | null
          decided_by: string | null
          email: string | null
          existing_client_id: string | null
          first_name: string | null
          id: string
          language: string | null
          last_name: string | null
          phone: string
          ref: string | null
          secret: string
          status: string
          wants_conversation: string | null
          wants_openings: boolean | null
        }
        ComputedFields: never
        Insert: {
          attribution?: Json | null
          birthday_month?: number | null
          client_id?: string | null
          consent?: boolean | null
          created_at?: string | null
          decided_at?: string | null
          decided_by?: string | null
          email?: string | null
          existing_client_id?: string | null
          first_name?: string | null
          id?: string
          language?: string | null
          last_name?: string | null
          phone: string
          ref?: string | null
          secret: string
          status?: string
          wants_conversation?: string | null
          wants_openings?: boolean | null
        }
        Update: {
          attribution?: Json | null
          birthday_month?: number | null
          client_id?: string | null
          consent?: boolean | null
          created_at?: string | null
          decided_at?: string | null
          decided_by?: string | null
          email?: string | null
          existing_client_id?: string | null
          first_name?: string | null
          id?: string
          language?: string | null
          last_name?: string | null
          phone?: string
          ref?: string | null
          secret?: string
          status?: string
          wants_conversation?: string | null
          wants_openings?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "card_requests_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "card_requests_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "team_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "card_requests_existing_client_id_fkey"
            columns: ["existing_client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "card_requests_existing_client_id_fkey"
            columns: ["existing_client_id"]
            isOneToOne: false
            referencedRelation: "team_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      checkins: {
        Row: {
          client_id: string
          created_at: string
          day: string
          decided_at: string | null
          id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          day?: string
          decided_at?: string | null
          id?: string
          status?: string
        }
        Update: {
          client_id?: string
          created_at?: string
          day?: string
          decided_at?: string | null
          id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "checkins_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checkins_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "team_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      client_formulas: {
        Row: {
          body: string
          client_id: string
          created_at: string
          created_by: string | null
          id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          client_id: string
          created_at?: string
          created_by?: string | null
          id?: string
        }
        Update: {
          body?: string
          client_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_formulas_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_formulas_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "team_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      clients: {
        Row: {
          acq_campaign: string | null
          acq_landing: string | null
          acq_medium: string | null
          acq_source: string | null
          birthday_month: number | null
          card_token: string | null
          created_at: string
          email: string | null
          first_name: string
          first_visit_at: string | null
          id: string
          language: string
          last_name: string
          last_visit_at: string | null
          notes: string | null
          openings_categories: string[]
          phone: string
          referral_code: string | null
          referred_by: string | null
          sms_opt_in: boolean
          sms_opt_in_at: string | null
          sms_opted_out_at: string | null
          source: string
          stamps: number
          visit_count: number
          wants_conversation: string
          wants_openings: boolean
        }
        ComputedFields: never
        Insert: {
          acq_campaign?: string | null
          acq_landing?: string | null
          acq_medium?: string | null
          acq_source?: string | null
          birthday_month?: number | null
          card_token?: string | null
          created_at?: string
          email?: string | null
          first_name: string
          first_visit_at?: string | null
          id?: string
          language?: string
          last_name?: string
          last_visit_at?: string | null
          notes?: string | null
          openings_categories?: string[]
          phone: string
          referral_code?: string | null
          referred_by?: string | null
          sms_opt_in?: boolean
          sms_opt_in_at?: string | null
          sms_opted_out_at?: string | null
          source?: string
          stamps?: number
          visit_count?: number
          wants_conversation?: string
          wants_openings?: boolean
        }
        Update: {
          acq_campaign?: string | null
          acq_landing?: string | null
          acq_medium?: string | null
          acq_source?: string | null
          birthday_month?: number | null
          card_token?: string | null
          created_at?: string
          email?: string | null
          first_name?: string
          first_visit_at?: string | null
          id?: string
          language?: string
          last_name?: string
          last_visit_at?: string | null
          notes?: string | null
          openings_categories?: string[]
          phone?: string
          referral_code?: string | null
          referred_by?: string | null
          sms_opt_in?: boolean
          sms_opt_in_at?: string | null
          sms_opted_out_at?: string | null
          source?: string
          stamps?: number
          visit_count?: number
          wants_conversation?: string
          wants_openings?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "clients_referred_by_fkey"
            columns: ["referred_by"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clients_referred_by_fkey"
            columns: ["referred_by"]
            isOneToOne: false
            referencedRelation: "team_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      feedback: {
        Row: {
          appointment_id: string | null
          client_id: string
          comment: string | null
          created_at: string
          id: string
          owner_followed_up: boolean
          rating: number
        }
        ComputedFields: never
        Insert: {
          appointment_id?: string | null
          client_id: string
          comment?: string | null
          created_at?: string
          id?: string
          owner_followed_up?: boolean
          rating: number
        }
        Update: {
          appointment_id?: string | null
          client_id?: string
          comment?: string | null
          created_at?: string
          id?: string
          owner_followed_up?: boolean
          rating?: number
        }
        Relationships: [
          {
            foreignKeyName: "feedback_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feedback_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feedback_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "team_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      onboarding_answers: {
        Row: {
          answers: NonNullable<Json>
          id: string
          submitted_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          answers?: NonNullable<Json>
          id?: string
          submitted_at?: string | null
          updated_at?: string
        }
        Update: {
          answers?: NonNullable<Json>
          id?: string
          submitted_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      promos: {
        Row: {
          active: boolean
          code: string
          created_at: string
          days: number[]
          ends_on: string | null
          id: string
          once_per_client: boolean
          service_ids: string[]
          starts_on: string | null
          title: string
          value: number
          value_type: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          days?: number[]
          ends_on?: string | null
          id?: string
          once_per_client?: boolean
          service_ids?: string[]
          starts_on?: string | null
          title: string
          value: number
          value_type?: string
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          days?: number[]
          ends_on?: string | null
          id?: string
          once_per_client?: boolean
          service_ids?: string[]
          starts_on?: string | null
          title?: string
          value?: number
          value_type?: string
        }
        Relationships: []
      }
      rewards: {
        Row: {
          client_id: string
          code: string
          created_at: string
          description: string
          expires_at: string | null
          id: string
          redeemed_at: string | null
          reminder_sent_at: string | null
          type: string
          value: number
          value_type: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          code: string
          created_at?: string
          description?: string
          expires_at?: string | null
          id?: string
          redeemed_at?: string | null
          reminder_sent_at?: string | null
          type: string
          value: number
          value_type: string
        }
        Update: {
          client_id?: string
          code?: string
          created_at?: string
          description?: string
          expires_at?: string | null
          id?: string
          redeemed_at?: string | null
          reminder_sent_at?: string | null
          type?: string
          value?: number
          value_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "rewards_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rewards_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "team_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      services: {
        Row: {
          active: boolean
          category: string
          created_at: string
          deposit_amount: number
          duration_min: number | null
          id: string
          name_en: string
          name_es: string
          online: boolean
          price_label: string | null
          rebook_after_days: number
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          category: string
          created_at?: string
          deposit_amount?: number
          duration_min?: number | null
          id?: string
          name_en: string
          name_es: string
          online?: boolean
          price_label?: string | null
          rebook_after_days?: number
          sort_order?: number
        }
        Update: {
          active?: boolean
          category?: string
          created_at?: string
          deposit_amount?: number
          duration_min?: number | null
          id?: string
          name_en?: string
          name_es?: string
          online?: boolean
          price_label?: string | null
          rebook_after_days?: number
          sort_order?: number
        }
        Relationships: []
      }
      settings: {
        Row: {
          birthday_reward_value: number
          birthday_reward_value_type: string
          booking_link: string
          capacity_week: number
          capacity_weekend: number
          closed_dates: string[]
          google_review_url: string
          id: boolean
          inbound_webhook_token: string
          intake_token: string
          loyalty_reward_value: number
          loyalty_reward_value_type: string
          loyalty_valid_days: number
          owner_alert_phone: string | null
          promos_enabled: boolean
          quiet_hours_end: string
          quiet_hours_start: string
          referral_valid_days: number
          referral_value: number
          referral_value_type: string
          review_ask_enabled: boolean
          salon_address: string
          salon_phone: string
          second_visit_enabled: boolean
          second_visit_valid_days: number
          second_visit_value: number
          second_visit_value_type: string
          sms_from_number: string | null
          stamp_tag_key: string
          stamps_for_reward: number
          texts_enabled: boolean
          winback_after_days: number
          winback_valid_days: number
          winback_value: number
          winback_value_type: string
        }
        ComputedFields: never
        Insert: {
          birthday_reward_value?: number
          birthday_reward_value_type?: string
          booking_link?: string
          capacity_week?: number
          capacity_weekend?: number
          closed_dates?: string[]
          google_review_url?: string
          id?: boolean
          inbound_webhook_token?: string
          intake_token?: string
          loyalty_reward_value?: number
          loyalty_reward_value_type?: string
          loyalty_valid_days?: number
          owner_alert_phone?: string | null
          promos_enabled?: boolean
          quiet_hours_end?: string
          quiet_hours_start?: string
          referral_valid_days?: number
          referral_value?: number
          referral_value_type?: string
          review_ask_enabled?: boolean
          salon_address?: string
          salon_phone?: string
          second_visit_enabled?: boolean
          second_visit_valid_days?: number
          second_visit_value?: number
          second_visit_value_type?: string
          sms_from_number?: string | null
          stamp_tag_key?: string
          stamps_for_reward?: number
          texts_enabled?: boolean
          winback_after_days?: number
          winback_valid_days?: number
          winback_value?: number
          winback_value_type?: string
        }
        Update: {
          birthday_reward_value?: number
          birthday_reward_value_type?: string
          booking_link?: string
          capacity_week?: number
          capacity_weekend?: number
          closed_dates?: string[]
          google_review_url?: string
          id?: boolean
          inbound_webhook_token?: string
          intake_token?: string
          loyalty_reward_value?: number
          loyalty_reward_value_type?: string
          loyalty_valid_days?: number
          owner_alert_phone?: string | null
          promos_enabled?: boolean
          quiet_hours_end?: string
          quiet_hours_start?: string
          referral_valid_days?: number
          referral_value?: number
          referral_value_type?: string
          review_ask_enabled?: boolean
          salon_address?: string
          salon_phone?: string
          second_visit_enabled?: boolean
          second_visit_valid_days?: number
          second_visit_value?: number
          second_visit_value_type?: string
          sms_from_number?: string | null
          stamp_tag_key?: string
          stamps_for_reward?: number
          texts_enabled?: boolean
          winback_after_days?: number
          winback_valid_days?: number
          winback_value?: number
          winback_value_type?: string
        }
        Relationships: []
      }
      sms_messages: {
        Row: {
          body: string
          client_id: string | null
          created_at: string
          direction: string
          error: string | null
          id: string
          phone: string
          send_after: string | null
          sent_at: string | null
          status: string
          twilio_sid: string | null
          type: string
        }
        ComputedFields: never
        Insert: {
          body: string
          client_id?: string | null
          created_at?: string
          direction: string
          error?: string | null
          id?: string
          phone: string
          send_after?: string | null
          sent_at?: string | null
          status: string
          twilio_sid?: string | null
          type?: string
        }
        Update: {
          body?: string
          client_id?: string | null
          created_at?: string
          direction?: string
          error?: string | null
          id?: string
          phone?: string
          send_after?: string | null
          sent_at?: string | null
          status?: string
          twilio_sid?: string | null
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "sms_messages_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sms_messages_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "team_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      sms_templates: {
        Row: {
          body_en: string
          body_es: string
          key: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body_en: string
          body_es: string
          key: string
          updated_at?: string
        }
        Update: {
          body_en?: string
          body_es?: string
          key?: string
          updated_at?: string
        }
        Relationships: []
      }
      staff: {
        Row: {
          active: boolean
          created_at: string
          id: string
          name: string
          services: string[]
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          name: string
          services?: string[]
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          name?: string
          services?: string[]
        }
        Relationships: []
      }
      time_off: {
        Row: {
          created_at: string
          created_by: string | null
          end_at: string
          id: string
          kind: string
          note: string | null
          staff_id: string | null
          start_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          end_at: string
          id?: string
          kind?: string
          note?: string | null
          staff_id?: string | null
          start_at: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          end_at?: string
          id?: string
          kind?: string
          note?: string | null
          staff_id?: string | null
          start_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "time_off_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
      wallet_cards: {
        Row: {
          ask_review: boolean
          background_color: string
          brand: string
          business_name: string
          card_name: string
          images: NonNullable<Json>
          label_color: string
          locations: NonNullable<Json>
          lock_text: string
          logo_has_name: boolean
          review_url: string
          terms: string
          text_color: string
          updated_at: string
          website: string
        }
        ComputedFields: never
        Insert: {
          ask_review?: boolean
          background_color?: string
          brand: string
          business_name?: string
          card_name?: string
          images?: NonNullable<Json>
          label_color?: string
          locations?: NonNullable<Json>
          lock_text?: string
          logo_has_name?: boolean
          review_url?: string
          terms?: string
          text_color?: string
          updated_at?: string
          website?: string
        }
        Update: {
          ask_review?: boolean
          background_color?: string
          brand?: string
          business_name?: string
          card_name?: string
          images?: NonNullable<Json>
          label_color?: string
          locations?: NonNullable<Json>
          lock_text?: string
          logo_has_name?: boolean
          review_url?: string
          terms?: string
          text_color?: string
          updated_at?: string
          website?: string
        }
        Relationships: []
      }
    }
    Views: {
      team_card_requests: {
        Row: {
          created_at: string | null
          existing_client_id: string | null
          existing_first_name: string | null
          existing_last_name: string | null
          first_name: string | null
          id: string | null
          last_name: string | null
          phone_last4: string | null
          status: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "card_requests_existing_client_id_fkey"
            columns: ["existing_client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "card_requests_existing_client_id_fkey"
            columns: ["existing_client_id"]
            isOneToOne: false
            referencedRelation: "team_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      team_clients: {
        Row: {
          birthday_month: number | null
          card_token: string | null
          created_at: string | null
          email: string | null
          first_name: string | null
          first_visit_at: string | null
          id: string | null
          language: string | null
          last_name: string | null
          last_visit_at: string | null
          notes: string | null
          phone: string | null
          referral_code: string | null
          sms_opt_in: boolean | null
          sms_opted_out_at: string | null
          source: string | null
          stamps: number | null
          visit_count: number | null
          wants_conversation: string | null
          wants_openings: boolean | null
        }
        ComputedFields: never
        Insert: {
          birthday_month?: never
          card_token?: string | null
          created_at?: string | null
          email?: never
          first_name?: string | null
          first_visit_at?: string | null
          id?: string | null
          language?: string | null
          last_name?: string | null
          last_visit_at?: string | null
          notes?: never
          phone?: never
          referral_code?: string | null
          sms_opt_in?: boolean | null
          sms_opted_out_at?: string | null
          source?: string | null
          stamps?: number | null
          visit_count?: number | null
          wants_conversation?: string | null
          wants_openings?: boolean | null
        }
        Update: {
          birthday_month?: never
          card_token?: string | null
          created_at?: string | null
          email?: never
          first_name?: string | null
          first_visit_at?: string | null
          id?: string | null
          language?: string | null
          last_name?: string | null
          last_visit_at?: string | null
          notes?: never
          phone?: never
          referral_code?: string | null
          sms_opt_in?: boolean | null
          sms_opted_out_at?: string | null
          source?: string | null
          stamps?: number | null
          visit_count?: number | null
          wants_conversation?: string | null
          wants_openings?: boolean | null
        }
        Relationships: []
      }
      team_payments: {
        Row: {
          amount: number | null
          appointment_id: string | null
          paid_at: string | null
          provider: string | null
          reference: string | null
        }
        ComputedFields: never
        Insert: {
          amount?: never
          appointment_id?: string | null
          paid_at?: string | null
          provider?: string | null
          reference?: never
        }
        Update: {
          amount?: never
          appointment_id?: string | null
          paid_at?: string | null
          provider?: string | null
          reference?: never
        }
        Relationships: [
          {
            foreignKeyName: "appointment_payments_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      club_random: { Args: { n: number }; Returns: string }
      club_referral_code: { Args: { p_name: string }; Returns: string }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_staff: { Args: Record<PropertyKey, never>; Returns: boolean }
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
