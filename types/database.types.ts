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
      shopify_oauth_states: {
        Row: {
          expires_at: string
          organization_id: string
          shop: string
          state_hash: string
          user_id: string
          website_id: string
        }
        ComputedFields: never
        Insert: {
          expires_at: string
          organization_id: string
          shop: string
          state_hash: string
          user_id: string
          website_id: string
        }
        Update: {
          expires_at?: string
          organization_id?: string
          shop?: string
          state_hash?: string
          user_id?: string
          website_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shopify_oauth_states_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shopify_oauth_states_website_id_fkey"
            columns: ["website_id"]
            isOneToOne: false
            referencedRelation: "websites"
            referencedColumns: ["id"]
          },
        ]
      }
      shopify_credentials: {
        Row: {
          connected_at: string | null
          last_read_at: string | null
          lease_id: string | null
          lease_until: string | null
          organization_id: string
          provider_link_id: string
          sealed_tokens: string | null
          website_id: string
        }
        ComputedFields: never
        Insert: {
          connected_at?: string | null
          last_read_at?: string | null
          lease_id?: string | null
          lease_until?: string | null
          organization_id: string
          provider_link_id: string
          sealed_tokens?: string | null
          website_id: string
        }
        Update: {
          connected_at?: string | null
          last_read_at?: string | null
          lease_id?: string | null
          lease_until?: string | null
          organization_id?: string
          provider_link_id?: string
          sealed_tokens?: string | null
          website_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shopify_credentials_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shopify_credentials_provider_link_id_fkey"
            columns: ["provider_link_id"]
            isOneToOne: true
            referencedRelation: "provider_links"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shopify_credentials_website_id_fkey"
            columns: ["website_id"]
            isOneToOne: true
            referencedRelation: "websites"
            referencedColumns: ["id"]
          },
        ]
      }
      product_booking_resources: {
        Row: {
          collection_id: string
          product_id: string
          website_id: string
          organization_id: string
          resource_id: string
        }
        ComputedFields: never
        Insert: {
          collection_id: string
          product_id: string
          website_id: string
          organization_id: string
          resource_id: string
        }
        Update: {
          collection_id?: string
          product_id?: string
          website_id?: string
          organization_id?: string
          resource_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_booking_resources_collection_id_website_id_organiz_fkey"
            columns: ["collection_id", "website_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "website_content_collections"
            referencedColumns: ["id", "website_id", "organization_id"]
          },
          {
            foreignKeyName: "product_booking_resources_resource_id_website_id_organizat_fkey"
            columns: ["resource_id", "website_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "booking_resources"
            referencedColumns: ["id", "website_id", "organization_id"]
          },
        ]
      }
      product_test_orders: {
        Row: {
          id: string
          organization_id: string
          website_id: string
          product_id: string
          title: string
          subtotal_cents: number
          shipping_cents: number
          created_at: string
          paid_at: string | null
        }
        ComputedFields: never
        Insert: {
          id: string
          organization_id: string
          website_id: string
          product_id: string
          title: string
          subtotal_cents: number
          shipping_cents: number
          created_at?: string
          paid_at?: string | null
        }
        Update: {
          id?: string
          organization_id?: string
          website_id?: string
          product_id?: string
          title?: string
          subtotal_cents?: number
          shipping_cents?: number
          created_at?: string
          paid_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "product_test_orders_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_test_orders_website_id_fkey"
            columns: ["website_id"]
            isOneToOne: false
            referencedRelation: "websites"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_test_orders_product_id_organization_id_fkey"
            columns: ["product_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "workspace_products"
            referencedColumns: ["id", "organization_id"]
          },
        ]
      }
      product_checkout_shipping: {
        Row: {
          website_id: string
          organization_id: string
          amount_cents: number
          revision: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          website_id: string
          organization_id: string
          amount_cents: number
          revision?: number
          updated_at?: string
        }
        Update: {
          website_id?: string
          organization_id?: string
          amount_cents?: number
          revision?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_checkout_shipping_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_checkout_shipping_website_id_fkey"
            columns: ["website_id"]
            isOneToOne: true
            referencedRelation: "websites"
            referencedColumns: ["id"]
          },
        ]
      }
      workspace_product_publications: {
        Row: {
          collection_id: string
          website_id: string
          organization_id: string
          product_id: string
          source_revision: number
        }
        ComputedFields: never
        Insert: {
          collection_id: string
          website_id: string
          organization_id: string
          product_id: string
          source_revision: number
        }
        Update: {
          collection_id?: string
          website_id?: string
          organization_id?: string
          product_id?: string
          source_revision?: number
        }
        Relationships: [
          {
            foreignKeyName: "workspace_product_publication_collection_id_website_id_org_fkey"
            columns: ["collection_id", "website_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "website_content_collections"
            referencedColumns: ["id", "website_id", "organization_id"]
          },
          {
            foreignKeyName: "workspace_product_publications_product_id_organization_id_fkey"
            columns: ["product_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "workspace_products"
            referencedColumns: ["id", "organization_id"]
          },
        ]
      }
      workspace_products: {
        Row: {
          id: string
          organization_id: string
          title: string
          description: string
          category: string
          price_label: string
          photo_path: string | null
          photo_bytes: number
          revision: number
          archived_at: string | null
          created_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id: string
          organization_id: string
          title: string
          description?: string
          category?: string
          price_label?: string
          photo_path?: string | null
          photo_bytes?: number
          revision?: number
          archived_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          organization_id?: string
          title?: string
          description?: string
          category?: string
          price_label?: string
          photo_path?: string | null
          photo_bytes?: number
          revision?: number
          archived_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_products_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      workspace_brands: {
        Row: {
          organization_id: string
          primary_color: string
          secondary_color: string | null
          logo_url: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          organization_id: string
          primary_color: string
          secondary_color?: string | null
          logo_url?: string | null
          updated_at?: string
        }
        Update: {
          organization_id?: string
          primary_color?: string
          secondary_color?: string | null
          logo_url?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_brands_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      appointment_events: {
        Row: {
          actor_user_id: string | null
          appointment_id: string
          created_at: string
          details: Json
          id: number
          kind: string
          organization_id: string
          website_id: string
        }
        Insert: {
          actor_user_id?: string | null
          appointment_id: string
          created_at?: string
          details?: Json
          id?: never
          kind: string
          organization_id: string
          website_id: string
        }
        Update: {
          actor_user_id?: string | null
          appointment_id?: string
          created_at?: string
          details?: Json
          id?: never
          kind?: string
          organization_id?: string
          website_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointment_events_actor_user_id_fkey"
            columns: ["actor_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointment_events_appointment_id_website_id_organization__fkey"
            columns: ["appointment_id", "website_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id", "website_id", "organization_id"]
          },
        ]
      }

      appointments: {
        Row: {
          buffer_after: number
          buffer_before: number
          confirmation_mode: string
          contact: NonNullable<Json>
          created_at: string
          duration: number
          ends_at: string
          guest_token_hash: string | null
          id: string
          lead_id: string | null
          notes: string
          organization_id: string
          party_size: number | null
          request_expires_at: string | null
          requested_start_at: string | null
          reserved_from: string
          reserved_until: string
          resource_id: string
          revision: number
          service_id: string
          service_name: string
          starts_at: string
          status: string
          submission_hash: string | null
          submission_key: string | null
          time_zone: string
          updated_at: string
          website_id: string
        }
        ComputedFields: never
        Insert: {
          buffer_after: number
          buffer_before: number
          confirmation_mode: string
          contact: NonNullable<Json>
          created_at?: string
          duration: number
          ends_at: string
          guest_token_hash?: string | null
          id?: string
          lead_id?: string | null
          notes?: string
          organization_id: string
          party_size?: number | null
          request_expires_at?: string | null
          requested_start_at?: string | null
          reserved_from: string
          reserved_until: string
          resource_id: string
          revision?: number
          service_id: string
          service_name: string
          starts_at: string
          status: string
          submission_hash?: string | null
          submission_key?: string | null
          time_zone: string
          updated_at?: string
          website_id: string
        }
        Update: {
          buffer_after?: number
          buffer_before?: number
          confirmation_mode?: string
          contact?: NonNullable<Json>
          created_at?: string
          duration?: number
          ends_at?: string
          guest_token_hash?: string | null
          id?: string
          lead_id?: string | null
          notes?: string
          organization_id?: string
          party_size?: number | null
          request_expires_at?: string | null
          requested_start_at?: string | null
          reserved_from?: string
          reserved_until?: string
          resource_id?: string
          revision?: number
          service_id?: string
          service_name?: string
          starts_at?: string
          status?: string
          submission_hash?: string | null
          submission_key?: string | null
          time_zone?: string
          updated_at?: string
          website_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointments_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_resource_id_website_id_organization_id_fkey"
            columns: ["resource_id", "website_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "booking_resources"
            referencedColumns: ["id", "website_id", "organization_id"]
          },
          {
            foreignKeyName: "appointments_service_id_website_id_organization_id_fkey"
            columns: ["service_id", "website_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "booking_services"
            referencedColumns: ["id", "website_id", "organization_id"]
          },
          {
            foreignKeyName: "booking_lead_same_site"
            columns: ["lead_id", "website_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id", "website_id", "organization_id"]
          },
        ]
      }

      booking_blocks: {
        Row: {
          created_at: string
          ends_at: string
          id: string
          organization_id: string
          reason: string
          resource_id: string
          starts_at: string
          website_id: string
        }
        Insert: {
          created_at?: string
          ends_at: string
          id?: string
          organization_id: string
          reason?: string
          resource_id: string
          starts_at: string
          website_id: string
        }
        Update: {
          created_at?: string
          ends_at?: string
          id?: string
          organization_id?: string
          reason?: string
          resource_id?: string
          starts_at?: string
          website_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "booking_blocks_resource_id_website_id_organization_id_fkey"
            columns: ["resource_id", "website_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "booking_resources"
            referencedColumns: ["id", "website_id", "organization_id"]
          },
        ]
      }

      booking_resources: {
        Row: {
          active: boolean
          created_at: string
          hours: NonNullable<Json>
          id: string
          kind: string
          max_party: number | null
          min_party: number | null
          name: string
          organization_id: string
          updated_at: string
          website_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          hours?: NonNullable<Json>
          id?: string
          kind?: string
          max_party?: number | null
          min_party?: number | null
          name: string
          organization_id: string
          updated_at?: string
          website_id: string
        }
        Update: {
          active?: boolean
          created_at?: string
          hours?: NonNullable<Json>
          id?: string
          kind?: string
          max_party?: number | null
          min_party?: number | null
          name?: string
          organization_id?: string
          updated_at?: string
          website_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "booking_resources_website_id_organization_id_fkey"
            columns: ["website_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "booking_settings"
            referencedColumns: ["website_id", "organization_id"]
          },
        ]
      }

      booking_services: {
        Row: {
          active: boolean
          allocation: string
          buffer_after: number
          buffer_before: number
          created_at: string
          description: string
          duration: number
          id: string
          mode: string
          name: string
          organization_id: string
          resource_id: string | null
          updated_at: string
          website_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          allocation?: string
          buffer_after?: number
          buffer_before?: number
          created_at?: string
          description?: string
          duration: number
          id?: string
          mode: string
          name: string
          organization_id: string
          resource_id?: string | null
          updated_at?: string
          website_id: string
        }
        Update: {
          active?: boolean
          allocation?: string
          buffer_after?: number
          buffer_before?: number
          created_at?: string
          description?: string
          duration?: number
          id?: string
          mode?: string
          name?: string
          organization_id?: string
          resource_id?: string | null
          updated_at?: string
          website_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "booking_services_resource_id_website_id_organization_id_fkey"
            columns: ["resource_id", "website_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "booking_resources"
            referencedColumns: ["id", "website_id", "organization_id"]
          },
        ]
      }

      booking_settings: {
        Row: {
          availability_acknowledged_at: string | null
          change_notice: number
          component_ready: boolean
          dining_hours: NonNullable<Json>
          enabled: boolean
          experience: NonNullable<Json>
          horizon_days: number
          minimum_notice: number
          organization_id: string
          time_zone: string
          updated_at: string
          website_id: string
        }
        ComputedFields: never
        Insert: {
          availability_acknowledged_at?: string | null
          change_notice?: number
          component_ready?: boolean
          dining_hours?: NonNullable<Json>
          enabled?: boolean
          experience?: NonNullable<Json>
          horizon_days?: number
          minimum_notice?: number
          organization_id: string
          time_zone?: string
          updated_at?: string
          website_id: string
        }
        Update: {
          availability_acknowledged_at?: string | null
          change_notice?: number
          component_ready?: boolean
          dining_hours?: NonNullable<Json>
          enabled?: boolean
          experience?: NonNullable<Json>
          horizon_days?: number
          minimum_notice?: number
          organization_id?: string
          time_zone?: string
          updated_at?: string
          website_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "booking_settings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_settings_website_id_fkey"
            columns: ["website_id"]
            isOneToOne: true
            referencedRelation: "websites"
            referencedColumns: ["id"]
          },
        ]
      }

      audit_events: {
        Row: {
          action: string
          actor_kind: Database["public"]["Enums"]["actor_kind"]
          actor_user_id: string | null
          after: Json | null
          before: Json | null
          created_at: string
          entity_id: string | null
          entity_type: string
          id: number
          metadata: Json
          organization_id: string | null
        }
        Insert: {
          action: string
          actor_kind: Database["public"]["Enums"]["actor_kind"]
          actor_user_id?: string | null
          after?: Json | null
          before?: Json | null
          created_at?: string
          entity_id?: string | null
          entity_type: string
          id?: never
          metadata?: Json
          organization_id?: string | null
        }
        Update: {
          action?: string
          actor_kind?: Database["public"]["Enums"]["actor_kind"]
          actor_user_id?: string | null
          after?: Json | null
          before?: Json | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string
          id?: never
          metadata?: Json
          organization_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_events_actor_user_id_fkey"
            columns: ["actor_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_events_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      build_prices: {
        Row: {
          amount_cents: number | null
          created_at: string
          currency: string
          description: string | null
          id: string
          is_active: boolean
          kind: Database["public"]["Enums"]["project_kind"]
          name: string
          updated_at: string
        }
        Insert: {
          amount_cents?: number | null
          created_at?: string
          currency?: string
          description?: string | null
          id?: string
          is_active?: boolean
          kind: Database["public"]["Enums"]["project_kind"]
          name: string
          updated_at?: string
        }
        Update: {
          amount_cents?: number | null
          created_at?: string
          currency?: string
          description?: string | null
          id?: string
          is_active?: boolean
          kind?: Database["public"]["Enums"]["project_kind"]
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      change_request_attachments: {
        Row: {
          bucket_id: string
          change_request_id: string
          content_type: string
          created_at: string
          file_name: string
          id: string
          object_path: string
          organization_id: string
          size_bytes: number
          uploaded_by: string | null
        }
        Insert: {
          bucket_id?: string
          change_request_id: string
          content_type: string
          created_at?: string
          file_name: string
          id?: string
          object_path: string
          organization_id: string
          size_bytes: number
          uploaded_by?: string | null
        }
        Update: {
          bucket_id?: string
          change_request_id?: string
          content_type?: string
          created_at?: string
          file_name?: string
          id?: string
          object_path?: string
          organization_id?: string
          size_bytes?: number
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "change_request_attachments_change_request_id_fkey"
            columns: ["change_request_id"]
            isOneToOne: false
            referencedRelation: "change_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "change_request_attachments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "change_request_attachments_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      change_requests: {
        Row: {
          assigned_to: string | null
          closed_at: string | null
          counts_toward_allowance: boolean
          created_at: string
          delivered_at: string | null
          description: string | null
          id: string
          metadata: Json
          organization_id: string
          priority: Database["public"]["Enums"]["change_request_priority"]
          requested_by: string | null
          status: Database["public"]["Enums"]["change_request_status"]
          submitted_at: string | null
          title: string
          updated_at: string
          website_id: string | null
        }
        Insert: {
          assigned_to?: string | null
          closed_at?: string | null
          counts_toward_allowance?: boolean
          created_at?: string
          delivered_at?: string | null
          description?: string | null
          id?: string
          metadata?: Json
          organization_id: string
          priority?: Database["public"]["Enums"]["change_request_priority"]
          requested_by?: string | null
          status?: Database["public"]["Enums"]["change_request_status"]
          submitted_at?: string | null
          title: string
          updated_at?: string
          website_id?: string | null
        }
        Update: {
          assigned_to?: string | null
          closed_at?: string | null
          counts_toward_allowance?: boolean
          created_at?: string
          delivered_at?: string | null
          description?: string | null
          id?: string
          metadata?: Json
          organization_id?: string
          priority?: Database["public"]["Enums"]["change_request_priority"]
          requested_by?: string | null
          status?: Database["public"]["Enums"]["change_request_status"]
          submitted_at?: string | null
          title?: string
          updated_at?: string
          website_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "change_requests_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "change_requests_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "change_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "change_requests_website_id_fkey"
            columns: ["website_id"]
            isOneToOne: false
            referencedRelation: "websites"
            referencedColumns: ["id"]
          },
        ]
      }
      creative_workspaces: {
        Row: {
          asset_counts: Json
          commit_sha: string | null
          created_at: string
          error: Json | null
          finished_at: string | null
          generated_at: string | null
          generated_files: Json
          id: string
          idempotency_key: string | null
          intelligence: Json | null
          intelligence_at: string | null
          intelligence_usage: Json | null
          model_id: string | null
          organization_id: string
          project_id: string | null
          prompt_version: number | null
          schema_version: number | null
          source_checksum: string | null
          started_at: string | null
          status: string
          template_version: number | null
          updated_at: string
          warnings: Json
          website_id: string
          workflow_version: number
        }
        Insert: {
          asset_counts?: Json
          commit_sha?: string | null
          created_at?: string
          error?: Json | null
          finished_at?: string | null
          generated_at?: string | null
          generated_files?: Json
          id?: string
          idempotency_key?: string | null
          intelligence?: Json | null
          intelligence_at?: string | null
          intelligence_usage?: Json | null
          model_id?: string | null
          organization_id: string
          project_id?: string | null
          prompt_version?: number | null
          schema_version?: number | null
          source_checksum?: string | null
          started_at?: string | null
          status?: string
          template_version?: number | null
          updated_at?: string
          warnings?: Json
          website_id: string
          workflow_version?: number
        }
        Update: {
          asset_counts?: Json
          commit_sha?: string | null
          created_at?: string
          error?: Json | null
          finished_at?: string | null
          generated_at?: string | null
          generated_files?: Json
          id?: string
          idempotency_key?: string | null
          intelligence?: Json | null
          intelligence_at?: string | null
          intelligence_usage?: Json | null
          model_id?: string | null
          organization_id?: string
          project_id?: string | null
          prompt_version?: number | null
          schema_version?: number | null
          source_checksum?: string | null
          started_at?: string | null
          status?: string
          template_version?: number | null
          updated_at?: string
          warnings?: Json
          website_id?: string
          workflow_version?: number
        }
        Relationships: [
          {
            foreignKeyName: "creative_workspaces_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "creative_workspaces_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "creative_workspaces_website_id_fkey"
            columns: ["website_id"]
            isOneToOne: true
            referencedRelation: "websites"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_deletion_log: {
        Row: {
          archived_at: string | null
          billing_email: string | null
          cleanup: Json
          deleted_at: string
          deleted_by: string | null
          former_organization_id: string
          id: string
          organization_name: string
          organization_slug: string
          snapshot: Json
        }
        Insert: {
          archived_at?: string | null
          billing_email?: string | null
          cleanup?: Json
          deleted_at?: string
          deleted_by?: string | null
          former_organization_id: string
          id?: string
          organization_name: string
          organization_slug: string
          snapshot?: Json
        }
        Update: {
          archived_at?: string | null
          billing_email?: string | null
          cleanup?: Json
          deleted_at?: string
          deleted_by?: string | null
          former_organization_id?: string
          id?: string
          organization_name?: string
          organization_slug?: string
          snapshot?: Json
        }
        Relationships: []
      }
      deployments: {
        Row: {
          commit_ref: string | null
          created_at: string
          environment: Database["public"]["Enums"]["deployment_environment"]
          error: Json | null
          finished_at: string | null
          id: string
          metadata: Json
          organization_id: string
          started_at: string | null
          status: Database["public"]["Enums"]["deployment_status"]
          triggered_by: string | null
          updated_at: string
          url: string | null
          website_id: string
        }
        Insert: {
          commit_ref?: string | null
          created_at?: string
          environment?: Database["public"]["Enums"]["deployment_environment"]
          error?: Json | null
          finished_at?: string | null
          id?: string
          metadata?: Json
          organization_id: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["deployment_status"]
          triggered_by?: string | null
          updated_at?: string
          url?: string | null
          website_id: string
        }
        Update: {
          commit_ref?: string | null
          created_at?: string
          environment?: Database["public"]["Enums"]["deployment_environment"]
          error?: Json | null
          finished_at?: string | null
          id?: string
          metadata?: Json
          organization_id?: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["deployment_status"]
          triggered_by?: string | null
          updated_at?: string
          url?: string | null
          website_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "deployments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deployments_triggered_by_fkey"
            columns: ["triggered_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deployments_website_id_fkey"
            columns: ["website_id"]
            isOneToOne: false
            referencedRelation: "websites"
            referencedColumns: ["id"]
          },
        ]
      }
      design_workspaces: {
        Row: {
          created_at: string
          engine_version: string
          generated_files: Json
          id: string
          organization_id: string
          pending_files: Json
          project_id: string
          repository_commit: string | null
          repository_revision: number | null
          revision: number
          site_definition: Json
          sync_error: string | null
          sync_token: string | null
          sync_until: string | null
          updated_at: string
          updated_by: string | null
          website_id: string
        }
        Insert: {
          created_at?: string
          engine_version: string
          generated_files?: Json
          id?: string
          organization_id: string
          pending_files?: Json
          project_id: string
          repository_commit?: string | null
          repository_revision?: number | null
          revision?: number
          site_definition: Json
          sync_error?: string | null
          sync_token?: string | null
          sync_until?: string | null
          updated_at?: string
          updated_by?: string | null
          website_id: string
        }
        Update: {
          created_at?: string
          engine_version?: string
          generated_files?: Json
          id?: string
          organization_id?: string
          pending_files?: Json
          project_id?: string
          repository_commit?: string | null
          repository_revision?: number | null
          revision?: number
          site_definition?: Json
          sync_error?: string | null
          sync_token?: string | null
          sync_until?: string | null
          updated_at?: string
          updated_by?: string | null
          website_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "design_workspaces_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "design_workspaces_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "design_workspaces_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "design_workspaces_website_id_fkey"
            columns: ["website_id"]
            isOneToOne: true
            referencedRelation: "websites"
            referencedColumns: ["id"]
          },
        ]
      }
      dns_authorizations: {
        Row: {
          consented_at: string | null
          created_at: string
          dns_provider: string
          domain_id: string
          environment: string
          expires_at: string
          id: string
          organization_id: string
          requested_by: string
          requested_records: Json
          revoked_at: string | null
          status: string
          template_version: number
        }
        Insert: {
          consented_at?: string | null
          created_at?: string
          dns_provider: string
          domain_id: string
          environment: string
          expires_at: string
          id?: string
          organization_id: string
          requested_by: string
          requested_records: Json
          revoked_at?: string | null
          status?: string
          template_version: number
        }
        Update: {
          consented_at?: string | null
          created_at?: string
          dns_provider?: string
          domain_id?: string
          environment?: string
          expires_at?: string
          id?: string
          organization_id?: string
          requested_by?: string
          requested_records?: Json
          revoked_at?: string | null
          status?: string
          template_version?: number
        }
        Relationships: [
          {
            foreignKeyName: "dns_authorizations_domain_id_fkey"
            columns: ["domain_id"]
            isOneToOne: false
            referencedRelation: "domains"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dns_authorizations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      domain_acceptances: {
        Row: {
          accepted_at: string
          accepted_by: string
          auto_renew_consent: boolean
          contact_id: string
          environment: string
          fqdn: string
          id: string
          organization_id: string
          quote_id: string
          renewal_policy_version: string
          terms_version: string
        }
        Insert: {
          accepted_at?: string
          accepted_by: string
          auto_renew_consent: boolean
          contact_id: string
          environment: string
          fqdn: string
          id?: string
          organization_id: string
          quote_id: string
          renewal_policy_version: string
          terms_version: string
        }
        Update: {
          accepted_at?: string
          accepted_by?: string
          auto_renew_consent?: boolean
          contact_id?: string
          environment?: string
          fqdn?: string
          id?: string
          organization_id?: string
          quote_id?: string
          renewal_policy_version?: string
          terms_version?: string
        }
        Relationships: [
          {
            foreignKeyName: "domain_acceptances_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "domain_acceptances_quote_id_organization_id_fqdn_environme_fkey"
            columns: ["quote_id", "organization_id", "fqdn", "environment"]
            isOneToOne: false
            referencedRelation: "domain_quotes"
            referencedColumns: ["id", "organization_id", "fqdn", "environment"]
          },
        ]
      }
      domain_events: {
        Row: {
          actor_id: string | null
          correlation_id: string
          created_at: string
          event_type: string
          id: number
          order_id: string | null
          organization_id: string
          reason_code: string | null
        }
        Insert: {
          actor_id?: string | null
          correlation_id: string
          created_at?: string
          event_type: string
          id?: never
          order_id?: string | null
          organization_id: string
          reason_code?: string | null
        }
        Update: {
          actor_id?: string | null
          correlation_id?: string
          created_at?: string
          event_type?: string
          id?: never
          order_id?: string | null
          organization_id?: string
          reason_code?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "domain_events_order_id_organization_id_fkey"
            columns: ["order_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "domain_orders"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "domain_events_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      domain_lifecycle_notices: {
        Row: {
          created_at: string
          delivered_at: string | null
          id: string
          kind: string
          organization_id: string
          period_key: string
          registration_id: string
        }
        Insert: {
          created_at?: string
          delivered_at?: string | null
          id?: string
          kind: string
          organization_id: string
          period_key: string
          registration_id: string
        }
        Update: {
          created_at?: string
          delivered_at?: string | null
          id?: string
          kind?: string
          organization_id?: string
          period_key?: string
          registration_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "domain_lifecycle_notices_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "domain_lifecycle_notices_registration_id_fkey"
            columns: ["registration_id"]
            isOneToOne: false
            referencedRelation: "domain_registrations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "domain_notice_registration_tenant_fk"
            columns: ["registration_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "domain_registrations"
            referencedColumns: ["id", "organization_id"]
          },
        ]
      }
      domain_orders: {
        Row: {
          acceptance_id: string
          connection_state: string
          created_at: string
          environment: string
          fqdn: string
          id: string
          intent_key: string
          next_check_at: string | null
          operation: string
          organization_id: string
          payment_capture_before: string | null
          payment_state: string
          quote_id: string
          reason_code: string | null
          registrar: string
          registration_id: string | null
          registration_state: string
          updated_at: string
        }
        Insert: {
          acceptance_id: string
          connection_state?: string
          created_at?: string
          environment: string
          fqdn: string
          id?: string
          intent_key: string
          next_check_at?: string | null
          operation?: string
          organization_id: string
          payment_capture_before?: string | null
          payment_state?: string
          quote_id: string
          reason_code?: string | null
          registrar: string
          registration_id?: string | null
          registration_state?: string
          updated_at?: string
        }
        Update: {
          acceptance_id?: string
          connection_state?: string
          created_at?: string
          environment?: string
          fqdn?: string
          id?: string
          intent_key?: string
          next_check_at?: string | null
          operation?: string
          organization_id?: string
          payment_capture_before?: string | null
          payment_state?: string
          quote_id?: string
          reason_code?: string | null
          registrar?: string
          registration_id?: string | null
          registration_state?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "domain_orders_acceptance_id_quote_id_organization_id_fqdn__fkey"
            columns: [
              "acceptance_id",
              "quote_id",
              "organization_id",
              "fqdn",
              "environment",
            ]
            isOneToOne: false
            referencedRelation: "domain_acceptances"
            referencedColumns: [
              "id",
              "quote_id",
              "organization_id",
              "fqdn",
              "environment",
            ]
          },
          {
            foreignKeyName: "domain_orders_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "domain_orders_quote_id_organization_id_fqdn_environment_re_fkey"
            columns: [
              "quote_id",
              "organization_id",
              "fqdn",
              "environment",
              "registrar",
            ]
            isOneToOne: false
            referencedRelation: "domain_quotes"
            referencedColumns: [
              "id",
              "organization_id",
              "fqdn",
              "environment",
              "registrar",
            ]
          },
          {
            foreignKeyName: "domain_orders_registration_id_organization_id_fqdn_environ_fkey"
            columns: [
              "registration_id",
              "organization_id",
              "fqdn",
              "environment",
            ]
            isOneToOne: false
            referencedRelation: "domain_registrations"
            referencedColumns: ["id", "organization_id", "fqdn", "environment"]
          },
        ]
      }
      domain_purchase_intents: {
        Row: {
          created_at: string
          created_by: string | null
          domain_id: string | null
          handoff_at: string
          hostname: string
          id: string
          organization_id: string
          phase: string
          provider: string
          quote: Json
          quoted_at: string
          safe_error: string | null
          updated_at: string
          version: number
          website_id: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          domain_id?: string | null
          handoff_at?: string
          hostname: string
          id?: string
          organization_id: string
          phase?: string
          provider?: string
          quote: Json
          quoted_at: string
          safe_error?: string | null
          updated_at?: string
          version?: number
          website_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          domain_id?: string | null
          handoff_at?: string
          hostname?: string
          id?: string
          organization_id?: string
          phase?: string
          provider?: string
          quote?: Json
          quoted_at?: string
          safe_error?: string | null
          updated_at?: string
          version?: number
          website_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "domain_purchase_intents_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "domain_purchase_intents_domain_id_fkey"
            columns: ["domain_id"]
            isOneToOne: false
            referencedRelation: "domains"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "domain_purchase_intents_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "domain_purchase_intents_website_id_fkey"
            columns: ["website_id"]
            isOneToOne: true
            referencedRelation: "websites"
            referencedColumns: ["id"]
          },
        ]
      }
      domain_quotes: {
        Row: {
          created_at: string
          currency: string
          environment: string
          expires_at: string
          fqdn: string
          id: string
          live_policy_id: string | null
          organization_id: string
          premium: boolean
          registrar: string
          renewal_estimate_minor: number | null
          subtotal_minor: number
          tax_minor: number
          tax_status: string
          total_minor: number
          version: number
          website_id: string | null
          years: number
        }
        Insert: {
          created_at?: string
          currency: string
          environment: string
          expires_at: string
          fqdn: string
          id?: string
          live_policy_id?: string | null
          organization_id: string
          premium?: boolean
          registrar: string
          renewal_estimate_minor?: number | null
          subtotal_minor: number
          tax_minor: number
          tax_status?: string
          total_minor: number
          version?: number
          website_id?: string | null
          years: number
        }
        Update: {
          created_at?: string
          currency?: string
          environment?: string
          expires_at?: string
          fqdn?: string
          id?: string
          live_policy_id?: string | null
          organization_id?: string
          premium?: boolean
          registrar?: string
          renewal_estimate_minor?: number | null
          subtotal_minor?: number
          tax_minor?: number
          tax_status?: string
          total_minor?: number
          version?: number
          website_id?: string | null
          years?: number
        }
        Relationships: [
          {
            foreignKeyName: "domain_quotes_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "domain_quotes_website_id_fkey"
            columns: ["website_id"]
            isOneToOne: false
            referencedRelation: "websites"
            referencedColumns: ["id"]
          },
        ]
      }
      domain_registrations: {
        Row: {
          contact_verification: string
          contact_verification_deadline: string | null
          created_at: string
          environment: string
          expires_at: string | null
          fqdn: string
          id: string
          next_check_at: string | null
          organization_id: string
          provider_checked_at: string | null
          registrar: string
          registration_status: string
          renewal_mode: string
          updated_at: string
          website_id: string | null
        }
        Insert: {
          contact_verification?: string
          contact_verification_deadline?: string | null
          created_at?: string
          environment: string
          expires_at?: string | null
          fqdn: string
          id?: string
          next_check_at?: string | null
          organization_id: string
          provider_checked_at?: string | null
          registrar: string
          registration_status?: string
          renewal_mode?: string
          updated_at?: string
          website_id?: string | null
        }
        Update: {
          contact_verification?: string
          contact_verification_deadline?: string | null
          created_at?: string
          environment?: string
          expires_at?: string | null
          fqdn?: string
          id?: string
          next_check_at?: string | null
          organization_id?: string
          provider_checked_at?: string | null
          registrar?: string
          registration_status?: string
          renewal_mode?: string
          updated_at?: string
          website_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "domain_registrations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "domain_registrations_website_id_fkey"
            columns: ["website_id"]
            isOneToOne: false
            referencedRelation: "websites"
            referencedColumns: ["id"]
          },
        ]
      }
      domain_support_requests: {
        Row: {
          assigned_to: string | null
          created_at: string
          domain_id: string | null
          id: string
          kind: string
          organization_id: string
          registration_id: string | null
          requested_by: string
          resolved_at: string | null
          status: string
        }
        Insert: {
          assigned_to?: string | null
          created_at?: string
          domain_id?: string | null
          id?: string
          kind: string
          organization_id: string
          registration_id?: string | null
          requested_by: string
          resolved_at?: string | null
          status?: string
        }
        Update: {
          assigned_to?: string | null
          created_at?: string
          domain_id?: string | null
          id?: string
          kind?: string
          organization_id?: string
          registration_id?: string | null
          requested_by?: string
          resolved_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "domain_support_registration_tenant_fk"
            columns: ["registration_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "domain_registrations"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "domain_support_requests_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "domain_support_requests_domain_id_fkey"
            columns: ["domain_id"]
            isOneToOne: false
            referencedRelation: "domains"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "domain_support_requests_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "domain_support_requests_registration_id_fkey"
            columns: ["registration_id"]
            isOneToOne: false
            referencedRelation: "domain_registrations"
            referencedColumns: ["id"]
          },
        ]
      }
      domains: {
        Row: {
          auto_renew: boolean | null
          connected_at: string | null
          created_at: string
          dns_ok: boolean | null
          expires_at: string | null
          hostname: string
          id: string
          kind: Database["public"]["Enums"]["domain_kind"]
          last_checked_at: string | null
          managed_registration_id: string | null
          metadata: Json
          organization_id: string
          registrant: Json
          registrar: string | null
          source: Database["public"]["Enums"]["domain_source"]
          ssl_ok: boolean | null
          status: Database["public"]["Enums"]["domain_status"]
          status_reason: string | null
          updated_at: string
          verification: Json
          verification_token: string
          verified_at: string | null
          website_id: string | null
        }
        Insert: {
          auto_renew?: boolean | null
          connected_at?: string | null
          created_at?: string
          dns_ok?: boolean | null
          expires_at?: string | null
          hostname: string
          id?: string
          kind?: Database["public"]["Enums"]["domain_kind"]
          last_checked_at?: string | null
          managed_registration_id?: string | null
          metadata?: Json
          organization_id: string
          registrant?: Json
          registrar?: string | null
          source?: Database["public"]["Enums"]["domain_source"]
          ssl_ok?: boolean | null
          status?: Database["public"]["Enums"]["domain_status"]
          status_reason?: string | null
          updated_at?: string
          verification?: Json
          verification_token?: string
          verified_at?: string | null
          website_id?: string | null
        }
        Update: {
          auto_renew?: boolean | null
          connected_at?: string | null
          created_at?: string
          dns_ok?: boolean | null
          expires_at?: string | null
          hostname?: string
          id?: string
          kind?: Database["public"]["Enums"]["domain_kind"]
          last_checked_at?: string | null
          managed_registration_id?: string | null
          metadata?: Json
          organization_id?: string
          registrant?: Json
          registrar?: string | null
          source?: Database["public"]["Enums"]["domain_source"]
          ssl_ok?: boolean | null
          status?: Database["public"]["Enums"]["domain_status"]
          status_reason?: string | null
          updated_at?: string
          verification?: Json
          verification_token?: string
          verified_at?: string | null
          website_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "domains_managed_registration_id_fkey"
            columns: ["managed_registration_id"]
            isOneToOne: true
            referencedRelation: "domain_registrations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "domains_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "domains_website_id_fkey"
            columns: ["website_id"]
            isOneToOne: false
            referencedRelation: "websites"
            referencedColumns: ["id"]
          },
        ]
      }
      entitlement_overrides: {
        Row: {
          created_at: string
          expires_at: string | null
          feature_code: string
          granted_by: string | null
          id: string
          organization_id: string
          reason: string | null
          value: Json
        }
        Insert: {
          created_at?: string
          expires_at?: string | null
          feature_code: string
          granted_by?: string | null
          id?: string
          organization_id: string
          reason?: string | null
          value: Json
        }
        Update: {
          created_at?: string
          expires_at?: string | null
          feature_code?: string
          granted_by?: string | null
          id?: string
          organization_id?: string
          reason?: string | null
          value?: Json
        }
        Relationships: [
          {
            foreignKeyName: "entitlement_overrides_feature_code_fkey"
            columns: ["feature_code"]
            isOneToOne: false
            referencedRelation: "features"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "entitlement_overrides_granted_by_fkey"
            columns: ["granted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entitlement_overrides_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      express_variants: {
        Row: {
          archived_at: string | null
          created_at: string
          draft: Json
          id: string
          published: Json | null
          published_revision: number | null
          revision: number
          slug: string
          sort_order: number
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          archived_at?: string | null
          created_at?: string
          draft: Json
          id?: string
          published?: Json | null
          published_revision?: number | null
          revision?: number
          slug: string
          sort_order?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          draft?: Json
          id?: string
          published?: Json | null
          published_revision?: number | null
          revision?: number
          slug?: string
          sort_order?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "express_variants_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      features: {
        Row: {
          code: string
          created_at: string
          default_value: Json
          description: string | null
          name: string
          updated_at: string
          value_kind: Database["public"]["Enums"]["feature_value_kind"]
        }
        Insert: {
          code: string
          created_at?: string
          default_value: Json
          description?: string | null
          name: string
          updated_at?: string
          value_kind: Database["public"]["Enums"]["feature_value_kind"]
        }
        Update: {
          code?: string
          created_at?: string
          default_value?: Json
          description?: string | null
          name?: string
          updated_at?: string
          value_kind?: Database["public"]["Enums"]["feature_value_kind"]
        }
        Relationships: []
      }
      lead_events: {
        Row: {
          actor_user_id: string | null
          body: string
          created_at: string
          details: Json
          id: string
          kind: string
          lead_id: string
          organization_id: string
        }
        Insert: {
          actor_user_id?: string | null
          body: string
          created_at?: string
          details?: Json
          id?: string
          kind: string
          lead_id: string
          organization_id: string
        }
        Update: {
          actor_user_id?: string | null
          body?: string
          created_at?: string
          details?: Json
          id?: string
          kind?: string
          lead_id?: string
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_events_actor_user_id_fkey"
            columns: ["actor_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_events_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_events_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_notifications: {
        Row: {
          attempts: number
          first_attempt_at: string | null
          last_error: string | null
          lead_id: string
          message: Json | null
          organization_id: string
          provider_id: string | null
          recipient: string
          sent_at: string | null
          status: string
          updated_at: string
        }
        Insert: {
          attempts?: number
          first_attempt_at?: string | null
          last_error?: string | null
          lead_id: string
          message?: Json | null
          organization_id: string
          provider_id?: string | null
          recipient: string
          sent_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          attempts?: number
          first_attempt_at?: string | null
          last_error?: string | null
          lead_id?: string
          message?: Json | null
          organization_id?: string
          provider_id?: string | null
          recipient?: string
          sent_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_notifications_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: true
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_notifications_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      leads: {
        Row: {
          contact: Json
          created_at: string
          id: string
          message: string | null
          metadata: Json
          organization_id: string
          read_at: string | null
          received_at: string
          search_document: unknown
          source: string | null
          status: Database["public"]["Enums"]["lead_status"]
          submission_hash: string | null
          submission_key: string | null
          updated_at: string
          website_id: string | null
        }
        Insert: {
          contact?: Json
          created_at?: string
          id?: string
          message?: string | null
          metadata?: Json
          organization_id: string
          read_at?: string | null
          received_at?: string
          search_document?: unknown
          source?: string | null
          status?: Database["public"]["Enums"]["lead_status"]
          submission_hash?: string | null
          submission_key?: string | null
          updated_at?: string
          website_id?: string | null
        }
        Update: {
          contact?: Json
          created_at?: string
          id?: string
          message?: string | null
          metadata?: Json
          organization_id?: string
          read_at?: string | null
          received_at?: string
          search_document?: unknown
          source?: string | null
          status?: Database["public"]["Enums"]["lead_status"]
          submission_hash?: string | null
          submission_key?: string | null
          updated_at?: string
          website_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "leads_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_website_id_fkey"
            columns: ["website_id"]
            isOneToOne: false
            referencedRelation: "websites"
            referencedColumns: ["id"]
          },
        ]
      }
      legacy_clients: {
        Row: {
          company_name: string
          contact_email: string
          contact_name: string
          created_at: string
          id: string
          profile_id: string | null
        }
        Insert: {
          company_name: string
          contact_email: string
          contact_name: string
          created_at?: string
          id?: string
          profile_id?: string | null
        }
        Update: {
          company_name?: string
          contact_email?: string
          contact_name?: string
          created_at?: string
          id?: string
          profile_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "clients_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "legacy_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      legacy_onboarding_steps: {
        Row: {
          completed_at: string | null
          description: string
          id: string
          project_id: string
          status: Database["public"]["Enums"]["task_status"]
          step_order: number
          title: string
        }
        Insert: {
          completed_at?: string | null
          description: string
          id?: string
          project_id: string
          status?: Database["public"]["Enums"]["task_status"]
          step_order: number
          title: string
        }
        Update: {
          completed_at?: string | null
          description?: string
          id?: string
          project_id?: string
          status?: Database["public"]["Enums"]["task_status"]
          step_order?: number
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "onboarding_steps_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "legacy_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      legacy_profiles: {
        Row: {
          created_at: string
          email: string
          full_name: string
          id: string
          role: Database["public"]["Enums"]["user_role"]
        }
        Insert: {
          created_at?: string
          email: string
          full_name: string
          id: string
          role?: Database["public"]["Enums"]["user_role"]
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          role?: Database["public"]["Enums"]["user_role"]
        }
        Relationships: []
      }
      legacy_project_files: {
        Row: {
          category: Database["public"]["Enums"]["file_category"]
          created_at: string
          file_name: string
          file_path: string
          id: string
          project_id: string
          uploaded_by: string | null
        }
        Insert: {
          category: Database["public"]["Enums"]["file_category"]
          created_at?: string
          file_name: string
          file_path: string
          id?: string
          project_id: string
          uploaded_by?: string | null
        }
        Update: {
          category?: Database["public"]["Enums"]["file_category"]
          created_at?: string
          file_name?: string
          file_path?: string
          id?: string
          project_id?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "project_files_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "legacy_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_files_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "legacy_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      legacy_project_phase_progress: {
        Row: {
          id: string
          phase: Database["public"]["Enums"]["project_phase"]
          progress: number
          project_id: string
        }
        Insert: {
          id?: string
          phase: Database["public"]["Enums"]["project_phase"]
          progress?: number
          project_id: string
        }
        Update: {
          id?: string
          phase?: Database["public"]["Enums"]["project_phase"]
          progress?: number
          project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_phase_progress_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "legacy_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      legacy_projects: {
        Row: {
          client_id: string
          created_at: string
          current_phase: Database["public"]["Enums"]["project_phase"]
          domain: string | null
          hosting_provider: string | null
          id: string
          launch_window: string | null
          live_url: string | null
          next_step_description: string
          next_step_title: string
          package_name: string
          project_name: string
          updated_at: string
        }
        Insert: {
          client_id: string
          created_at?: string
          current_phase?: Database["public"]["Enums"]["project_phase"]
          domain?: string | null
          hosting_provider?: string | null
          id?: string
          launch_window?: string | null
          live_url?: string | null
          next_step_description?: string
          next_step_title?: string
          package_name: string
          project_name: string
          updated_at?: string
        }
        Update: {
          client_id?: string
          created_at?: string
          current_phase?: Database["public"]["Enums"]["project_phase"]
          domain?: string | null
          hosting_provider?: string | null
          id?: string
          launch_window?: string | null
          live_url?: string | null
          next_step_description?: string
          next_step_title?: string
          package_name?: string
          project_name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "legacy_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      measurement_runner_health: {
        Row: {
          finished_at: string | null
          runner: string
          started_at: string
          status: string
        }
        Insert: {
          finished_at?: string | null
          runner: string
          started_at: string
          status: string
        }
        Update: {
          finished_at?: string | null
          runner?: string
          started_at?: string
          status?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          href: string | null
          id: string
          kind: string
          organization_id: string | null
          read_at: string | null
          title: string
          user_id: string
        }
        Insert: {
          body?: string | null
          created_at?: string
          href?: string | null
          id?: string
          kind: string
          organization_id?: string | null
          read_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          href?: string | null
          id?: string
          kind?: string
          organization_id?: string | null
          read_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }

      orders: {
        Row: {
          build_amount_cents: number | null
          build_price_id: string | null
          business_name: string
          buyer_user_id: string | null
          checkout_token: string
          contact_name: string | null
          created_at: string
          created_by: string | null
          currency: string
          email: string
          error: Json | null
          expires_at: string | null
          id: string
          metadata: NonNullable<Json>
          organization_id: string | null
          paid_at: string | null
          plan_amount_cents: number | null
          plan_id: string | null
          plan_price_id: string | null
          project_id: string | null
          project_kind: Database["public"]["Enums"]["project_kind"]
          provisioned_at: string | null
          status: Database["public"]["Enums"]["order_status"]
          subscription_id: string | null
          template_slug: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          build_amount_cents?: number | null
          build_price_id?: string | null
          business_name: string
          buyer_user_id?: string | null
          checkout_token?: string
          contact_name?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          email: string
          error?: Json | null
          expires_at?: string | null
          id?: string
          metadata?: NonNullable<Json>
          organization_id?: string | null
          paid_at?: string | null
          plan_amount_cents?: number | null
          plan_id?: string | null
          plan_price_id?: string | null
          project_id?: string | null
          project_kind?: Database["public"]["Enums"]["project_kind"]
          provisioned_at?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          subscription_id?: string | null
          template_slug?: string | null
          updated_at?: string
        }
        Update: {
          build_amount_cents?: number | null
          build_price_id?: string | null
          business_name?: string
          buyer_user_id?: string | null
          checkout_token?: string
          contact_name?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          email?: string
          error?: Json | null
          expires_at?: string | null
          id?: string
          metadata?: NonNullable<Json>
          organization_id?: string | null
          paid_at?: string | null
          plan_amount_cents?: number | null
          plan_id?: string | null
          plan_price_id?: string | null
          project_id?: string | null
          project_kind?: Database["public"]["Enums"]["project_kind"]
          provisioned_at?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          subscription_id?: string | null
          template_slug?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_build_price_id_fkey"
            columns: ["build_price_id"]
            isOneToOne: false
            referencedRelation: "build_prices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_buyer_user_id_fkey"
            columns: ["buyer_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_plan_price_id_fkey"
            columns: ["plan_price_id"]
            isOneToOne: false
            referencedRelation: "plan_prices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }

      organization_invites: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          created_at: string
          declined_at: string | null
          email: string
          expires_at: string
          id: string
          invited_by: string | null
          organization_id: string
          requires_acceptance: boolean
          revoked_at: string | null
          role: Database["public"]["Enums"]["org_role"]
        }
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          created_at?: string
          declined_at?: string | null
          email: string
          expires_at?: string
          id?: string
          invited_by?: string | null
          organization_id: string
          requires_acceptance?: boolean
          revoked_at?: string | null
          role?: Database["public"]["Enums"]["org_role"]
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          created_at?: string
          declined_at?: string | null
          email?: string
          expires_at?: string
          id?: string
          invited_by?: string | null
          organization_id?: string
          requires_acceptance?: boolean
          revoked_at?: string | null
          role?: Database["public"]["Enums"]["org_role"]
        }
        Relationships: [
          {
            foreignKeyName: "organization_invites_accepted_by_fkey"
            columns: ["accepted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_invites_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_invites_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_members: {
        Row: {
          created_at: string
          invited_by: string | null
          organization_id: string
          role: Database["public"]["Enums"]["org_role"]
          status: Database["public"]["Enums"]["membership_status"]
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          invited_by?: string | null
          organization_id: string
          role?: Database["public"]["Enums"]["org_role"]
          status?: Database["public"]["Enums"]["membership_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          invited_by?: string | null
          organization_id?: string
          role?: Database["public"]["Enums"]["org_role"]
          status?: Database["public"]["Enums"]["membership_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_members_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_members_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          address: Json
          archive_snapshot: Json | null
          archived_at: string | null
          billing_email: string | null
          created_at: string
          created_by: string | null
          id: string
          legal_name: string | null
          name: string
          phone: string | null
          slug: string
          status: Database["public"]["Enums"]["organization_status"]
          timezone: string
          updated_at: string
          website_url: string | null
        }
        Insert: {
          address?: Json
          archive_snapshot?: Json | null
          archived_at?: string | null
          billing_email?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          legal_name?: string | null
          name: string
          phone?: string | null
          slug: string
          status?: Database["public"]["Enums"]["organization_status"]
          timezone?: string
          updated_at?: string
          website_url?: string | null
        }
        Update: {
          address?: Json
          archive_snapshot?: Json | null
          archived_at?: string | null
          billing_email?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          legal_name?: string | null
          name?: string
          phone?: string | null
          slug?: string
          status?: Database["public"]["Enums"]["organization_status"]
          timezone?: string
          updated_at?: string
          website_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "organizations_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      plan_features: {
        Row: {
          feature_code: string
          plan_id: string
          updated_at: string
          value: Json
        }
        Insert: {
          feature_code: string
          plan_id: string
          updated_at?: string
          value: Json
        }
        Update: {
          feature_code?: string
          plan_id?: string
          updated_at?: string
          value?: Json
        }
        Relationships: [
          {
            foreignKeyName: "plan_features_feature_code_fkey"
            columns: ["feature_code"]
            isOneToOne: false
            referencedRelation: "features"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "plan_features_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      plan_prices: {
        Row: {
          amount_cents: number | null
          created_at: string
          currency: string
          id: string
          interval: Database["public"]["Enums"]["billing_interval"]
          interval_count: number
          is_active: boolean
          plan_id: string
          updated_at: string
        }
        Insert: {
          amount_cents?: number | null
          created_at?: string
          currency?: string
          id?: string
          interval?: Database["public"]["Enums"]["billing_interval"]
          interval_count?: number
          is_active?: boolean
          plan_id: string
          updated_at?: string
        }
        Update: {
          amount_cents?: number | null
          created_at?: string
          currency?: string
          id?: string
          interval?: Database["public"]["Enums"]["billing_interval"]
          interval_count?: number
          is_active?: boolean
          plan_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "plan_prices_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      plans: {
        Row: {
          code: string
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          is_public: boolean
          name: string
          tagline: string | null
          tier_rank: number
          updated_at: string
        }
        Insert: {
          code: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          is_public?: boolean
          name: string
          tagline?: string | null
          tier_rank: number
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          is_public?: boolean
          name?: string
          tagline?: string | null
          tier_rank?: number
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string
          full_name: string | null
          id: string
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email: string
          full_name?: string | null
          id: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string
          full_name?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      project_assets: {
        Row: {
          bucket_id: string
          caption: string | null
          checksum: string | null
          content_type: string
          created_at: string
          file_name: string
          id: string
          kind: Database["public"]["Enums"]["project_asset_kind"]
          object_path: string
          organization_id: string
          project_id: string
          size_bytes: number
          uploaded_by: string | null
        }
        Insert: {
          bucket_id?: string
          caption?: string | null
          checksum?: string | null
          content_type: string
          created_at?: string
          file_name: string
          id?: string
          kind?: Database["public"]["Enums"]["project_asset_kind"]
          object_path: string
          organization_id: string
          project_id: string
          size_bytes: number
          uploaded_by?: string | null
        }
        Update: {
          bucket_id?: string
          caption?: string | null
          checksum?: string | null
          content_type?: string
          created_at?: string
          file_name?: string
          id?: string
          kind?: Database["public"]["Enums"]["project_asset_kind"]
          object_path?: string
          organization_id?: string
          project_id?: string
          size_bytes?: number
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "project_assets_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_assets_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_assets_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      project_review_attachments: {
        Row: {
          bucket_id: string
          content_type: string
          created_at: string
          file_name: string
          id: string
          object_path: string
          organization_id: string
          response_id: string
          size_bytes: number
          uploaded_by: string | null
        }
        Insert: {
          bucket_id?: string
          content_type: string
          created_at?: string
          file_name: string
          id?: string
          object_path: string
          organization_id: string
          response_id: string
          size_bytes: number
          uploaded_by?: string | null
        }
        Update: {
          bucket_id?: string
          content_type?: string
          created_at?: string
          file_name?: string
          id?: string
          object_path?: string
          organization_id?: string
          response_id?: string
          size_bytes?: number
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "project_review_attachments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_review_attachments_response_id_fkey"
            columns: ["response_id"]
            isOneToOne: false
            referencedRelation: "project_review_responses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_review_attachments_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      project_review_responses: {
        Row: {
          created_at: string
          feedback: string | null
          id: string
          kind: Database["public"]["Enums"]["review_response_kind"]
          organization_id: string
          project_id: string
          responded_at: string
          responded_by: string | null
          round_id: string
          submission_id: string
        }
        Insert: {
          created_at?: string
          feedback?: string | null
          id?: string
          kind: Database["public"]["Enums"]["review_response_kind"]
          organization_id: string
          project_id: string
          responded_at?: string
          responded_by?: string | null
          round_id: string
          submission_id: string
        }
        Update: {
          created_at?: string
          feedback?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["review_response_kind"]
          organization_id?: string
          project_id?: string
          responded_at?: string
          responded_by?: string | null
          round_id?: string
          submission_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_review_responses_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_review_responses_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_review_responses_responded_by_fkey"
            columns: ["responded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_review_responses_round_id_fkey"
            columns: ["round_id"]
            isOneToOne: false
            referencedRelation: "project_review_rounds"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_review_responses_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: true
            referencedRelation: "project_review_submissions"
            referencedColumns: ["id"]
          },
        ]
      }
      project_review_rounds: {
        Row: {
          approved_submission_id: string | null
          created_at: string
          current_submission_id: string | null
          id: string
          organization_id: string
          phase: Database["public"]["Enums"]["review_phase"]
          project_id: string
          round_number: number
          status: Database["public"]["Enums"]["review_round_status"]
          updated_at: string
        }
        Insert: {
          approved_submission_id?: string | null
          created_at?: string
          current_submission_id?: string | null
          id?: string
          organization_id: string
          phase: Database["public"]["Enums"]["review_phase"]
          project_id: string
          round_number: number
          status?: Database["public"]["Enums"]["review_round_status"]
          updated_at?: string
        }
        Update: {
          approved_submission_id?: string | null
          created_at?: string
          current_submission_id?: string | null
          id?: string
          organization_id?: string
          phase?: Database["public"]["Enums"]["review_phase"]
          project_id?: string
          round_number?: number
          status?: Database["public"]["Enums"]["review_round_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_review_rounds_approved_submission_fk"
            columns: ["approved_submission_id"]
            isOneToOne: false
            referencedRelation: "project_review_submissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_review_rounds_current_submission_fk"
            columns: ["current_submission_id"]
            isOneToOne: false
            referencedRelation: "project_review_submissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_review_rounds_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_review_rounds_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_review_submissions: {
        Row: {
          created_at: string
          id: string
          notes: string | null
          organization_id: string
          preview_url: string
          project_id: string
          published_at: string
          published_by: string | null
          round_id: string
          version: number
        }
        Insert: {
          created_at?: string
          id?: string
          notes?: string | null
          organization_id: string
          preview_url: string
          project_id: string
          published_at?: string
          published_by?: string | null
          round_id: string
          version: number
        }
        Update: {
          created_at?: string
          id?: string
          notes?: string | null
          organization_id?: string
          preview_url?: string
          project_id?: string
          published_at?: string
          published_by?: string | null
          round_id?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "project_review_submissions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_review_submissions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_review_submissions_published_by_fkey"
            columns: ["published_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_review_submissions_round_id_fkey"
            columns: ["round_id"]
            isOneToOne: false
            referencedRelation: "project_review_rounds"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          brief: Json
          closed_at: string | null
          created_at: string
          created_by: string | null
          id: string
          intake_completed_at: string | null
          kind: Database["public"]["Enums"]["project_kind"]
          launch_target: string | null
          launched_at: string | null
          name: string
          organization_id: string
          source_ref: string | null
          status: Database["public"]["Enums"]["project_status"]
          template_slug: string | null
          updated_at: string
        }
        Insert: {
          brief?: Json
          closed_at?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          intake_completed_at?: string | null
          kind: Database["public"]["Enums"]["project_kind"]
          launch_target?: string | null
          launched_at?: string | null
          name: string
          organization_id: string
          source_ref?: string | null
          status?: Database["public"]["Enums"]["project_status"]
          template_slug?: string | null
          updated_at?: string
        }
        Update: {
          brief?: Json
          closed_at?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          intake_completed_at?: string | null
          kind?: Database["public"]["Enums"]["project_kind"]
          launch_target?: string | null
          launched_at?: string | null
          name?: string
          organization_id?: string
          source_ref?: string | null
          status?: Database["public"]["Enums"]["project_status"]
          template_slug?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      provider_links: {
        Row: {
          created_at: string
          entity_id: string
          entity_type: string
          external_id: string
          id: string
          metadata: Json
          provider: Database["public"]["Enums"]["provider"]
          resource_kind: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          entity_id: string
          entity_type: string
          external_id: string
          id?: string
          metadata?: Json
          provider: Database["public"]["Enums"]["provider"]
          resource_kind: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          entity_id?: string
          entity_type?: string
          external_id?: string
          id?: string
          metadata?: Json
          provider?: Database["public"]["Enums"]["provider"]
          resource_kind?: string
          updated_at?: string
        }
        Relationships: []
      }
      provisioning_jobs: {
        Row: {
          attempts: number
          created_at: string
          created_by: string | null
          domain_id: string | null
          error: Json | null
          finished_at: string | null
          id: string
          idempotency_key: string
          kind: string
          locked_at: string | null
          locked_by: string | null
          max_attempts: number
          organization_id: string | null
          payload: Json
          result: Json | null
          scheduled_for: string
          started_at: string | null
          status: Database["public"]["Enums"]["job_status"]
          updated_at: string
          website_id: string | null
        }
        Insert: {
          attempts?: number
          created_at?: string
          created_by?: string | null
          domain_id?: string | null
          error?: Json | null
          finished_at?: string | null
          id?: string
          idempotency_key: string
          kind: string
          locked_at?: string | null
          locked_by?: string | null
          max_attempts?: number
          organization_id?: string | null
          payload?: Json
          result?: Json | null
          scheduled_for?: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["job_status"]
          updated_at?: string
          website_id?: string | null
        }
        Update: {
          attempts?: number
          created_at?: string
          created_by?: string | null
          domain_id?: string | null
          error?: Json | null
          finished_at?: string | null
          id?: string
          idempotency_key?: string
          kind?: string
          locked_at?: string | null
          locked_by?: string | null
          max_attempts?: number
          organization_id?: string | null
          payload?: Json
          result?: Json | null
          scheduled_for?: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["job_status"]
          updated_at?: string
          website_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "provisioning_jobs_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "provisioning_jobs_domain_id_fkey"
            columns: ["domain_id"]
            isOneToOne: false
            referencedRelation: "domains"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "provisioning_jobs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "provisioning_jobs_website_id_fkey"
            columns: ["website_id"]
            isOneToOne: false
            referencedRelation: "websites"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_members: {
        Row: {
          created_at: string
          granted_by: string | null
          role: Database["public"]["Enums"]["staff_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          granted_by?: string | null
          role?: Database["public"]["Enums"]["staff_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          granted_by?: string | null
          role?: Database["public"]["Enums"]["staff_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_members_granted_by_fkey"
            columns: ["granted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_notes: {
        Row: {
          body: string
          created_at: string
          created_by: string | null
          entity_id: string
          entity_type: string
          id: string
          updated_at: string
        }
        Insert: {
          body: string
          created_at?: string
          created_by?: string | null
          entity_id: string
          entity_type: string
          id?: string
          updated_at?: string
        }
        Update: {
          body?: string
          created_at?: string
          created_by?: string | null
          entity_id?: string
          entity_type?: string
          id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_notes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          cancel_at_period_end: boolean
          canceled_at: string | null
          created_at: string
          current_period_end: string | null
          current_period_start: string | null
          ended_at: string | null
          id: string
          metadata: Json
          organization_id: string
          plan_id: string
          plan_price_id: string | null
          status: Database["public"]["Enums"]["subscription_status"]
          trial_end: string | null
          updated_at: string
          website_id: string | null
        }
        Insert: {
          cancel_at_period_end?: boolean
          canceled_at?: string | null
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          ended_at?: string | null
          id?: string
          metadata?: Json
          organization_id: string
          plan_id: string
          plan_price_id?: string | null
          status?: Database["public"]["Enums"]["subscription_status"]
          trial_end?: string | null
          updated_at?: string
          website_id?: string | null
        }
        Update: {
          cancel_at_period_end?: boolean
          canceled_at?: string | null
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          ended_at?: string | null
          id?: string
          metadata?: Json
          organization_id?: string
          plan_id?: string
          plan_price_id?: string | null
          status?: Database["public"]["Enums"]["subscription_status"]
          trial_end?: string | null
          updated_at?: string
          website_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_plan_price_id_fkey"
            columns: ["plan_price_id"]
            isOneToOne: false
            referencedRelation: "plan_prices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_website_fk"
            columns: ["website_id"]
            isOneToOne: false
            referencedRelation: "websites"
            referencedColumns: ["id"]
          },
        ]
      }
      usage_records: {
        Row: {
          created_at: string
          feature_code: string
          id: string
          organization_id: string
          period_end: string
          period_start: string
          quantity: number
          reference_id: string | null
          reference_type: string | null
          source: string | null
          website_id: string | null
        }
        Insert: {
          created_at?: string
          feature_code: string
          id?: string
          organization_id: string
          period_end: string
          period_start: string
          quantity?: number
          reference_id?: string | null
          reference_type?: string | null
          source?: string | null
          website_id?: string | null
        }
        Update: {
          created_at?: string
          feature_code?: string
          id?: string
          organization_id?: string
          period_end?: string
          period_start?: string
          quantity?: number
          reference_id?: string | null
          reference_type?: string | null
          source?: string | null
          website_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "usage_records_feature_code_fkey"
            columns: ["feature_code"]
            isOneToOne: false
            referencedRelation: "features"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "usage_records_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "usage_records_website_fk"
            columns: ["website_id"]
            isOneToOne: false
            referencedRelation: "websites"
            referencedColumns: ["id"]
          },
        ]
      }
      virtue_settings: {
        Row: {
          created_at: string
          enabled: boolean
          organization_id: string
          settings: Json
          updated_at: string
        }
        Insert: {
          created_at?: string
          enabled?: boolean
          organization_id: string
          settings?: Json
          updated_at?: string
        }
        Update: {
          created_at?: string
          enabled?: boolean
          organization_id?: string
          settings?: Json
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "virtue_settings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      webhook_events: {
        Row: {
          error: Json | null
          event_id: string
          event_type: string
          id: string
          payload: Json
          processed_at: string | null
          provider: Database["public"]["Enums"]["provider"]
          received_at: string
          status: Database["public"]["Enums"]["webhook_status"]
        }
        Insert: {
          error?: Json | null
          event_id: string
          event_type: string
          id?: string
          payload: Json
          processed_at?: string | null
          provider: Database["public"]["Enums"]["provider"]
          received_at?: string
          status?: Database["public"]["Enums"]["webhook_status"]
        }
        Update: {
          error?: Json | null
          event_id?: string
          event_type?: string
          id?: string
          payload?: Json
          processed_at?: string | null
          provider?: Database["public"]["Enums"]["provider"]
          received_at?: string
          status?: Database["public"]["Enums"]["webhook_status"]
        }
        Relationships: []
      }
      website_blog_image_refs: {
        Row: {
          image_id: string
          post_id: string
        }
        Insert: {
          image_id: string
          post_id: string
        }
        Update: {
          image_id?: string
          post_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "website_blog_image_refs_image_id_fkey"
            columns: ["image_id"]
            isOneToOne: false
            referencedRelation: "website_blog_images"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "website_blog_image_refs_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "website_blog_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      website_blog_images: {
        Row: {
          height: number
          id: string
          object_path: string
          organization_id: string
          website_id: string
          width: number
        }
        Insert: {
          height: number
          id: string
          object_path: string
          organization_id: string
          website_id: string
          width: number
        }
        Update: {
          height?: number
          id?: string
          object_path?: string
          organization_id?: string
          website_id?: string
          width?: number
        }
        Relationships: [
          {
            foreignKeyName: "website_blog_images_id_fkey"
            columns: ["id"]
            isOneToOne: true
            referencedRelation: "project_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "website_blog_images_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "website_blog_images_website_id_fkey"
            columns: ["website_id"]
            isOneToOne: false
            referencedRelation: "websites"
            referencedColumns: ["id"]
          },
        ]
      }
      website_blog_posts: {
        Row: {
          body: string
          created_at: string
          created_by: string | null
          deleted_at: string | null
          excerpt: string
          id: string
          media: Json
          organization_id: string
          published_at: string | null
          published_snapshot: Json | null
          review_sample: boolean
          slug: string
          status: string
          title: string
          updated_at: string
          website_id: string
        }
        Insert: {
          body?: string
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          excerpt?: string
          id?: string
          media?: Json
          organization_id: string
          published_at?: string | null
          published_snapshot?: Json | null
          review_sample?: boolean
          slug: string
          status?: string
          title: string
          updated_at?: string
          website_id: string
        }
        Update: {
          body?: string
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          excerpt?: string
          id?: string
          media?: Json
          organization_id?: string
          published_at?: string | null
          published_snapshot?: Json | null
          review_sample?: boolean
          slug?: string
          status?: string
          title?: string
          updated_at?: string
          website_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "website_blog_posts_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "website_blog_posts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "website_blog_posts_website_id_fkey"
            columns: ["website_id"]
            isOneToOne: false
            referencedRelation: "websites"
            referencedColumns: ["id"]
          },
        ]
      }
      website_contact_automation: {
        Row: {
          automatic: boolean
          generation: number
          last_error: string | null
          organization_id: string
          status: string
          updated_at: string
          website_id: string
        }
        Insert: {
          automatic?: boolean
          generation?: number
          last_error?: string | null
          organization_id: string
          status?: string
          updated_at?: string
          website_id: string
        }
        Update: {
          automatic?: boolean
          generation?: number
          last_error?: string | null
          organization_id?: string
          status?: string
          updated_at?: string
          website_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "website_contact_automation_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "website_contact_automation_website_id_fkey"
            columns: ["website_id"]
            isOneToOne: true
            referencedRelation: "websites"
            referencedColumns: ["id"]
          },
        ]
      }
      website_contact_settings: {
        Row: {
          allowed_origins: string[]
          booking_url: string | null
          daily_limit: number
          enabled: boolean
          notification_email: string
          organization_id: string
          updated_at: string
          website_id: string
        }
        Insert: {
          allowed_origins?: string[]
          booking_url?: string | null
          daily_limit?: number
          enabled?: boolean
          notification_email: string
          organization_id: string
          updated_at?: string
          website_id: string
        }
        Update: {
          allowed_origins?: string[]
          booking_url?: string | null
          daily_limit?: number
          enabled?: boolean
          notification_email?: string
          organization_id?: string
          updated_at?: string
          website_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "website_contact_settings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "website_contact_settings_website_id_fkey"
            columns: ["website_id"]
            isOneToOne: true
            referencedRelation: "websites"
            referencedColumns: ["id"]
          },
        ]
      }
      website_content_addresses: {
        Row: {
          collection_id: string
          record_id: string
          slug: string
        }
        Insert: {
          collection_id: string
          record_id: string
          slug: string
        }
        Update: {
          collection_id?: string
          record_id?: string
          slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "website_content_addresses_collection_id_fkey"
            columns: ["collection_id"]
            isOneToOne: false
            referencedRelation: "website_content_collections"
            referencedColumns: ["id"]
          },
        ]
      }
      website_content_collections: {
        Row: {
          adapter: string
          config: Json
          draft: Json
          enabled: boolean
          field: string
          id: string
          key: string
          label: string
          module: string
          organization_id: string
          page_id: string
          published: Json
          published_revision: number | null
          revision: number
          section_id: string
          updated_at: string
          updated_by: string | null
          version: number
          website_id: string
        }
        Insert: {
          adapter: string
          config?: Json
          draft?: Json
          enabled?: boolean
          field: string
          id?: string
          key: string
          label: string
          module: string
          organization_id: string
          page_id: string
          published?: Json
          published_revision?: number | null
          revision?: number
          section_id: string
          updated_at?: string
          updated_by?: string | null
          version?: number
          website_id: string
        }
        Update: {
          adapter?: string
          config?: Json
          draft?: Json
          enabled?: boolean
          field?: string
          id?: string
          key?: string
          label?: string
          module?: string
          organization_id?: string
          page_id?: string
          published?: Json
          published_revision?: number | null
          revision?: number
          section_id?: string
          updated_at?: string
          updated_by?: string | null
          version?: number
          website_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "website_content_collections_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "website_content_collections_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "website_content_collections_website_id_fkey"
            columns: ["website_id"]
            isOneToOne: false
            referencedRelation: "websites"
            referencedColumns: ["id"]
          },
        ]
      }
      website_content_history: {
        Row: {
          actor_id: string | null
          collection_id: string
          created_at: string
          id: string
          intent: string
          organization_id: string
          records: Json
          revision: number
          website_id: string
        }
        Insert: {
          actor_id?: string | null
          collection_id: string
          created_at?: string
          id?: string
          intent: string
          organization_id: string
          records: Json
          revision: number
          website_id: string
        }
        Update: {
          actor_id?: string | null
          collection_id?: string
          created_at?: string
          id?: string
          intent?: string
          organization_id?: string
          records?: Json
          revision?: number
          website_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "website_content_history_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "website_content_history_collection_id_fkey"
            columns: ["collection_id"]
            isOneToOne: false
            referencedRelation: "website_content_collections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "website_content_history_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "website_content_history_website_id_fkey"
            columns: ["website_id"]
            isOneToOne: false
            referencedRelation: "websites"
            referencedColumns: ["id"]
          },
        ]
      }
      website_content_media: {
        Row: {
          created_at: string
          id: string
          organization_id: string
          ready: boolean
          type: string
          website_id: string
        }
        Insert: {
          created_at?: string
          id: string
          organization_id: string
          ready?: boolean
          type: string
          website_id: string
        }
        Update: {
          created_at?: string
          id?: string
          organization_id?: string
          ready?: boolean
          type?: string
          website_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "website_content_media_id_fkey"
            columns: ["id"]
            isOneToOne: true
            referencedRelation: "project_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "website_content_media_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "website_content_media_website_id_fkey"
            columns: ["website_id"]
            isOneToOne: false
            referencedRelation: "websites"
            referencedColumns: ["id"]
          },
        ]
      }
      website_content_media_refs: {
        Row: {
          collection_id: string
          media_id: string
        }
        Insert: {
          collection_id: string
          media_id: string
        }
        Update: {
          collection_id?: string
          media_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "website_content_media_refs_collection_id_fkey"
            columns: ["collection_id"]
            isOneToOne: false
            referencedRelation: "website_content_collections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "website_content_media_refs_media_id_fkey"
            columns: ["media_id"]
            isOneToOne: false
            referencedRelation: "website_content_media"
            referencedColumns: ["id"]
          },
        ]
      }
      website_content_runtimes: {
        Row: {
          binding_keys: string[]
          created_at: string
          created_by: string | null
          engine_version: string
          id: string
          organization_id: string
          site_definition: Json
          website_id: string
        }
        Insert: {
          binding_keys: string[]
          created_at?: string
          created_by?: string | null
          engine_version: string
          id: string
          organization_id: string
          site_definition: Json
          website_id: string
        }
        Update: {
          binding_keys?: string[]
          created_at?: string
          created_by?: string | null
          engine_version?: string
          id?: string
          organization_id?: string
          site_definition?: Json
          website_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "website_content_runtimes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "website_content_runtimes_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "website_content_runtimes_website_id_fkey"
            columns: ["website_id"]
            isOneToOne: false
            referencedRelation: "websites"
            referencedColumns: ["id"]
          },
        ]
      }
      website_measurement_connections: {
        Row: {
          created_at: string
          enabled: boolean
          id: string
          kind: string
          last_attempt_at: string | null
          last_error_code: string | null
          last_success_at: string | null
          lease_expires_at: string | null
          lease_token: string | null
          next_run_at: string
          organization_id: string
          revision: number
          updated_at: string
          website_id: string
        }
        Insert: {
          created_at?: string
          enabled?: boolean
          id?: string
          kind: string
          last_attempt_at?: string | null
          last_error_code?: string | null
          last_success_at?: string | null
          lease_expires_at?: string | null
          lease_token?: string | null
          next_run_at?: string
          organization_id: string
          revision?: number
          updated_at?: string
          website_id: string
        }
        Update: {
          created_at?: string
          enabled?: boolean
          id?: string
          kind?: string
          last_attempt_at?: string | null
          last_error_code?: string | null
          last_success_at?: string | null
          lease_expires_at?: string | null
          lease_token?: string | null
          next_run_at?: string
          organization_id?: string
          revision?: number
          updated_at?: string
          website_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "website_measurement_connections_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "website_measurement_connections_website_id_fkey"
            columns: ["website_id"]
            isOneToOne: false
            referencedRelation: "websites"
            referencedColumns: ["id"]
          },
        ]
      }
      website_measurement_snapshots: {
        Row: {
          connection_id: string
          connection_revision: number
          coverage: string
          created_at: string
          expires_at: string
          id: string
          observed_at: string
          organization_id: string
          payload: Json
          schema_version: number
          target_origin: string
          website_id: string
        }
        Insert: {
          connection_id: string
          connection_revision: number
          coverage: string
          created_at?: string
          expires_at: string
          id?: string
          observed_at: string
          organization_id: string
          payload: Json
          schema_version?: number
          target_origin: string
          website_id: string
        }
        Update: {
          connection_id?: string
          connection_revision?: number
          coverage?: string
          created_at?: string
          expires_at?: string
          id?: string
          observed_at?: string
          organization_id?: string
          payload?: Json
          schema_version?: number
          target_origin?: string
          website_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "website_measurement_snapshots_connection_id_organization_i_fkey"
            columns: ["connection_id", "organization_id", "website_id"]
            isOneToOne: false
            referencedRelation: "website_measurement_connections"
            referencedColumns: ["id", "organization_id", "website_id"]
          },
          {
            foreignKeyName: "website_measurement_snapshots_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "website_measurement_snapshots_website_id_fkey"
            columns: ["website_id"]
            isOneToOne: false
            referencedRelation: "websites"
            referencedColumns: ["id"]
          },
        ]
      }
      websites: {
        Row: {
          code_ownership: Database["public"]["Enums"]["code_ownership"]
          created_at: string
          export_eligible: boolean
          health_ok: boolean | null
          hosting_mode: string | null
          id: string
          last_deployed_at: string | null
          last_health_at: string | null
          live_url: string | null
          metadata: Json
          name: string
          organization_id: string
          preview_url: string | null
          primary_domain_id: string | null
          project_id: string | null
          repository_ref: string | null
          status: Database["public"]["Enums"]["website_status"]
          status_reason: string | null
          template_slug: string | null
          updated_at: string
        }
        Insert: {
          code_ownership?: Database["public"]["Enums"]["code_ownership"]
          created_at?: string
          export_eligible?: boolean
          health_ok?: boolean | null
          hosting_mode?: string | null
          id?: string
          last_deployed_at?: string | null
          last_health_at?: string | null
          live_url?: string | null
          metadata?: Json
          name: string
          organization_id: string
          preview_url?: string | null
          primary_domain_id?: string | null
          project_id?: string | null
          repository_ref?: string | null
          status?: Database["public"]["Enums"]["website_status"]
          status_reason?: string | null
          template_slug?: string | null
          updated_at?: string
        }
        Update: {
          code_ownership?: Database["public"]["Enums"]["code_ownership"]
          created_at?: string
          export_eligible?: boolean
          health_ok?: boolean | null
          hosting_mode?: string | null
          id?: string
          last_deployed_at?: string | null
          last_health_at?: string | null
          live_url?: string | null
          metadata?: Json
          name?: string
          organization_id?: string
          preview_url?: string | null
          primary_domain_id?: string | null
          project_id?: string | null
          repository_ref?: string | null
          status?: Database["public"]["Enums"]["website_status"]
          status_reason?: string | null
          template_slug?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "websites_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "websites_primary_domain_fk"
            columns: ["primary_domain_id"]
            isOneToOne: false
            referencedRelation: "domains"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "websites_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      my_purchase_orders: {
        Row: {
          build_amount_cents: number | null
          business_name: string | null
          created_at: string | null
          currency: string | null
          id: string | null
          organization_id: string | null
          paid_at: string | null
          plan_amount_cents: number | null
          plan_name: string | null
          project_id: string | null
          project_kind: Database["public"]["Enums"]["project_kind"] | null
          provisioned_at: string | null
          status: Database["public"]["Enums"]["order_status"] | null
          template_slug: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "orders_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }

      published_express_variants: {
        Row: {
          published: Json | null
          slug: string | null
          sort_order: number | null
        }
        Insert: {
          published?: Json | null
          slug?: string | null
          sort_order?: number | null
        }
        Update: {
          published?: Json | null
          slug?: string | null
          sort_order?: number | null
        }
        Relationships: []
      }
    }
    Functions: {
      booking_resource_availability: {
        Args: { p_day: string; p_resource: string; p_website: string }
        Returns: {
          service_id: string
          service_name: string
          starts_at: string
        }[]
      }
      record_shopify_uninstall: {
        Args: { p_at: string; p_event: string; p_shop: string }
        Returns: undefined
      }
      reserve_shopify_connection: {
        Args: {
          p_lease: string
          p_org: string
          p_shop: string
          p_website: string
        }
        Returns: boolean
      }
      link_product_booking_resource: {
        Args: { p_collection: string; p_product: string; p_resource?: string }
        Returns: undefined
      }
      product_inquiry_counts: {
        Args: { p_org: string; p_products?: Json; p_since?: string }
        Returns: {
          collection_id: string
          inquiries: number
          last_received: string
          product_id: string
        }[]
      }
      capture_product_website_lead: {
        Args: {
          p_contact: Json
          p_hash: string
          p_key: string
          p_message: string
          p_origin: string
          p_page: string
          p_products: Json
          p_runtime?: string
          p_source: string
          p_website: string
        }
        Returns: string
      }
      publish_workspace_products: {
        Args: {
          p_actor: string
          p_collection: string
          p_draft: Json
          p_expected: number
          p_published: Json
          p_runtime: string
          p_selected: Json
        }
        Returns: number
      }
      prepare_product_test_order: {
        Args: {
          p_actor: string
          p_order: string
          p_organization: string
          p_product: string
          p_website: string
        }
        Returns: Json
      }
      settle_product_test_order: {
        Args: {
          p_account: string
          p_order: string
          p_session: string
          p_shipping: number
          p_subtotal: number
          p_total: number
        }
        Returns: boolean
      }
      save_product_checkout_shipping: {
        Args: {
          p_amount_cents: number
          p_organization: string
          p_revision: number
          p_website: string
        }
        Returns: number
      }
      save_workspace_product: {
        Args: {
          p_actor: string
          p_archived: boolean
          p_category: string
          p_description: string
          p_id: string
          p_organization: string
          p_photo_bytes?: number
          p_photo_path?: string
          p_price_label: string
          p_revision: number
          p_title: string
        }
        Returns: number
      }
      website_product_access: { Args: { p_website: string }; Returns: Json }
      workspace_product_access: {
        Args: { p_organization: string }
        Returns: Json
      }
      list_customer_accounts: {
        Args: { p_filter?: string; p_page?: number; p_search?: string }
        Returns: Json
      }

      claim_checkout_order: {
        Args: { p_buyer: string; p_order: string; p_token: string }
        Returns: undefined
      }

      block_booking_dining_days: {
        Args: {
          p_from: string
          p_reason: string
          p_through: string
          p_website: string
        }
        Returns: number
      }

      save_booking_dining_hours: {
        Args: { p_hours: Json; p_website: string }
        Returns: undefined
      }

      save_booking_table: {
        Args: { p_table: Json; p_website: string }
        Returns: string
      }

      save_booking_experience: {
        Args: { p_experience: Json; p_website: string }
        Returns: undefined
      }

      booking_calendar_status: {
        Args: {
          p_site: string
          p_user: string
        }
        Returns: Json
      }
      booking_calendar_target: {
        Args: {
          p_site: string
          p_user: string
        }
        Returns: Json
      }
      save_booking_calendar: {
        Args: {
          p_calendar: string
          p_email: string
          p_refresh_token: string
          p_site: string
          p_user: string
        }
        Returns: string
      }
      claim_booking_calendar: {
        Args: {
          p_connection?: string
        }
        Returns: Json
      }
      finish_booking_calendar: {
        Args: {
          p_connection: string
          p_entity: string
          p_error?: string
          p_event?: string
          p_kind: string
          p_lease: string
          p_retry_after?: number
          p_version: number
        }
        Returns: boolean
      }
      remove_booking_calendar: {
        Args: {
          p_site: string
          p_user: string
        }
        Returns: boolean
      }
      booking_calendar_lease_valid: {
        Args: {
          p_connection: string
          p_entity: string
          p_kind: string
          p_lease: string
          p_version: number
        }
        Returns: boolean
      }

      booking_eligible: { Args: { p_website: string }; Returns: boolean }
      block_booking_days: {
        Args: {
          p_from: string
          p_reason: string
          p_resource: string
          p_through: string
        }
        Returns: string
      }
      configure_bookings: {
        Args: {
          p_component_ready?: boolean
          p_settings: Json
          p_website: string
        }
        Returns: undefined
      }
      save_booking_resource: {
        Args: { p_resource: Json; p_website: string }
        Returns: string
      }
      save_booking_service: {
        Args: { p_service: Json; p_website: string }
        Returns: string
      }
      save_booking_block: {
        Args: {
          p_end: string
          p_reason: string
          p_remove?: string
          p_resource: string
          p_start: string
        }
        Returns: string
      }
      booking_public_config: {
        Args: { p_origin: string; p_website: string }
        Returns: Json
      }

      booking_public_slots: {
        Args: {
          p_day: string
          p_origin: string
          p_party?: number
          p_service: string
          p_website: string
        }
        Returns: Json
      }

      create_public_booking: {
        Args: {
          p_contact: Json
          p_guest_hash: string
          p_hash: string
          p_key: string
          p_notes: string
          p_origin: string
          p_page?: string
          p_party?: number
          p_service: string
          p_start: string
          p_website: string
        }
        Returns: Json
      }

      manage_booking: {
        Args: {
          p_action: string
          p_id: string
          p_revision: number
          p_start?: string
        }
        Returns: Json
      }
      manage_guest_booking: {
        Args: {
          p_action: string
          p_hash: string
          p_id: string
          p_origin: string
          p_start?: string
          p_website: string
        }
        Returns: Json
      }
      expire_booking_requests: { Args: never; Returns: number }

      accept_invitation: { Args: { p_invite: string }; Returns: string }
      accept_pending_invites: { Args: never; Returns: number }
      acknowledge_lead_notification: {
        Args: { p_lead: string; p_org: string; p_provider: string }
        Returns: undefined
      }
      add_lead_note: {
        Args: { p_lead: string; p_note: string }
        Returns: undefined
      }

      allocate_order_project: {
        Args: {
          p_customer_ref?: string
          p_order_id: string
          p_provider: Database["public"]["Enums"]["provider"]
          p_slug: string
        }
        Returns: Json
      }

      apply_provider_subscription: {
        Args: {
          p_customer_ref: string
          p_external_id: string
          p_price_ref: string
          p_provider: Database["public"]["Enums"]["provider"]
          p_snapshot: Json
        }
        Returns: Json
      }
      archive_customer: {
        Args: { p_actor_id: string; p_organization_id: string }
        Returns: undefined
      }
      assert_domain_purge_allowed: {
        Args: { p_organization_id: string }
        Returns: undefined
      }
      assert_domain_retirement_allowed: {
        Args: { p_organization_id: string }
        Returns: undefined
      }
      attach_content_library_media: {
        Args: { p_asset: string; p_collection: string }
        Returns: undefined
      }
      authorize_external_dns_write: {
        Args: { p_claim: string; p_id: string; p_organization_id: string }
        Returns: undefined
      }
      authorize_live_domain_action: {
        Args: {
          p_action: string
          p_order_id: string
          p_registrar_scope: string
          p_stripe_account: string
        }
        Returns: Json
      }
      authorize_live_domain_dns: {
        Args: {
          p_account_scope: string
          p_plan: Json
          p_registration_id: string
        }
        Returns: undefined
      }
      authorize_managed_domain_launch: {
        Args: {
          p_actor_id: string
          p_order_id: string
          p_organization_id: string
        }
        Returns: undefined
      }
      bind_live_managed_domain: {
        Args: {
          p_actor_id: string
          p_registration_id: string
          p_website_id: string
        }
        Returns: string
      }
      bind_managed_domain: {
        Args: {
          p_actor_id: string
          p_registration_id: string
          p_website_id: string
        }
        Returns: string
      }
      capture_website_lead: {
        Args: {
          p_contact: Json
          p_hash: string
          p_key: string
          p_message: string
          p_origin: string
          p_page: string
          p_source: string
          p_website: string
        }
        Returns: string
      }
      claim_contact_setup: {
        Args: { p_generation: number; p_token: string; p_website: string }
        Returns: Json
      }
      claim_design_sync: {
        Args: { p_project_id: string; p_token: string }
        Returns: boolean
      }
      claim_domain_registration: {
        Args: { p_order_id: string }
        Returns: boolean
      }
      claim_domain_sandbox_contact: {
        Args: { p_acceptance_id: string; p_account_scope: string }
        Returns: Json
      }
      claim_domain_tax_submission: {
        Args: {
          p_quote_id: string
          p_reversal?: boolean
          p_stripe_account: string
        }
        Returns: boolean
      }
      claim_external_dns_plan: {
        Args: { p_actor_id: string; p_id: string; p_organization_id: string }
        Returns: Json
      }
      claim_jobs: {
        Args: { p_lease_seconds?: number; p_limit?: number; p_worker: string }
        Returns: {
          attempts: number
          created_at: string
          created_by: string | null
          domain_id: string | null
          error: Json | null
          finished_at: string | null
          id: string
          idempotency_key: string
          kind: string
          locked_at: string | null
          locked_by: string | null
          max_attempts: number
          organization_id: string | null
          payload: Json
          result: Json | null
          scheduled_for: string
          started_at: string | null
          status: Database["public"]["Enums"]["job_status"]
          updated_at: string
          website_id: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "provisioning_jobs"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      claim_managed_dns_plan: {
        Args: {
          p_actor_id: string
          p_organization_id: string
          p_plan_id: string
        }
        Returns: Json
      }
      claim_managed_dns_plan_environment: {
        Args: {
          p_actor_id: string
          p_environment: string
          p_organization_id: string
          p_plan_id: string
        }
        Returns: Json
      }
      claim_website_measurement: {
        Args: { p_connection?: string }
        Returns: {
          created_at: string
          enabled: boolean
          id: string
          kind: string
          last_attempt_at: string | null
          last_error_code: string | null
          last_success_at: string | null
          lease_expires_at: string | null
          lease_token: string | null
          next_run_at: string
          organization_id: string
          revision: number
          updated_at: string
          website_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "website_measurement_connections"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      configure_website_contact: {
        Args: {
          p_booking?: string
          p_enabled?: boolean
          p_origins?: string[]
          p_recipient: string
          p_website: string
        }
        Returns: undefined
      }
      configure_website_measurement: {
        Args: {
          p_enabled: boolean
          p_kind: string
          p_search_property?: string
          p_website: string
        }
        Returns: string
      }
      consume_domain_dns_callback: {
        Args: {
          p_approved: boolean
          p_authorization_id: string
          p_nonce_digest: string
          p_organization_id: string
        }
        Returns: string
      }
      contact_setup_failed: {
        Args: {
          p_error: string
          p_generation: number
          p_status: string
          p_token: string
          p_website: string
        }
        Returns: undefined
      }
      contact_widget_credentials: { Args: { p_website: string }; Returns: Json }
      create_domain_purchase: {
        Args: {
          p_actor_id: string
          p_auto_renew: boolean
          p_contact_digest: string
          p_contact_encrypted: string
          p_contact_id: string
          p_currency: string
          p_intent_key: string
          p_organization_id: string
          p_quote_id: string
          p_renewal_policy_version: string
          p_terms_version: string
          p_total_minor: number
        }
        Returns: string
      }
      create_domain_quote: {
        Args: {
          p_organization_id: string
          p_quote?: Json
          p_registrar_cost?: number
          p_website_id?: string
        }
        Returns: string
      }
      create_external_dns_plan: {
        Args: {
          p_actor_id: string
          p_domain_id: string
          p_id: string
          p_plan: Json
          p_token: string
        }
        Returns: string
      }
      create_live_domain_quote: {
        Args: {
          p_cost_minor: number
          p_expires_at: string
          p_fqdn: string
          p_organization_id: string
          p_renewal_minor: number
          p_website_id: string
        }
        Returns: string
      }
      create_live_managed_dns_plan: {
        Args: { p_actor_id: string; p_plan: Json; p_registration_id: string }
        Returns: Json
      }
      create_managed_dns_plan: {
        Args: { p_actor_id: string; p_plan: Json; p_registration_id: string }
        Returns: Json
      }
      create_managed_launch_dns_plan: {
        Args: {
          p_actor_id: string
          p_order_id: string
          p_plan: Json
          p_registration_id: string
        }
        Returns: Json
      }
      create_taxed_domain_quote: {
        Args: {
          p_actor_id: string
          p_address_digest: string
          p_breakdown: Json
          p_calculation_id: string
          p_organization_id: string
          p_provider_expires_at: string
          p_quote_id: string
          p_region?: string
          p_stripe_account: string
          p_tax_minor: number
          p_total_minor: number
        }
        Returns: string
      }
      decline_invitation: { Args: { p_invite: string }; Returns: undefined }
      domain_engine_order_context: {
        Args: { p_order_id: string }
        Returns: Json
      }
      domain_financial_summary: { Args: never; Returns: Json }
      domain_launch_profile: { Args: never; Returns: Json }
      domain_live_policy: {
        Args: {
          p_active?: boolean
          p_fqdn?: string
          p_organization_id: string
          p_policy_id?: string
          p_website_id?: string
        }
        Returns: Json
      }
      domain_operations_health: { Args: never; Returns: Json }
      domain_record_review_queue: { Args: { p_limit?: number }; Returns: Json }
      domain_tax_quote: {
        Args: { p_organization_id: string; p_quote_id: string }
        Returns: Json
      }
      domain_tax_reconciliation: { Args: { p_limit?: number }; Returns: Json }
      ensure_domain_website_policy: {
        Args: {
          p_actor_id: string
          p_organization_id: string
          p_profile_id: string
          p_website_id: string
        }
        Returns: Json
      }
      expire_external_dns_tokens: { Args: never; Returns: number }
      external_dns_plan: {
        Args: { p_actor_id: string; p_domain_id: string }
        Returns: Json
      }
      external_dns_release: {
        Args: { p_actor_id: string; p_domain_id: string }
        Returns: Json
      }
      finish_contact_setup: {
        Args: {
          p_account: string
          p_generation: number
          p_origins: string[]
          p_secret: string
          p_sitekey: string
          p_token: string
          p_website: string
        }
        Returns: boolean
      }
      finish_domain_sandbox_contact: {
        Args: {
          p_acceptance_id: string
          p_account_scope: string
          p_handle: string
        }
        Returns: undefined
      }
      finish_external_dns_plan: {
        Args: { p_applied: boolean; p_claim: string; p_id: string }
        Returns: undefined
      }
      finish_gmail_draft: {
        Args: {
          p_connected_at: string
          p_draft: string
          p_lead: string
          p_thread: string
          p_token: string
          p_user: string
        }
        Returns: boolean
      }
      finish_managed_dns_plan: {
        Args: { p_applied: boolean; p_claim_token: string; p_plan_id: string }
        Returns: undefined
      }
      finish_website_measurement: {
        Args: {
          p_connection: string
          p_coverage?: string
          p_error?: string
          p_lease: string
          p_observed?: string
          p_origin: string
          p_payload?: Json
          p_revision: number
        }
        Returns: boolean
      }
      gmail_connection: {
        Args: { p_credentials?: boolean; p_user: string }
        Returns: Json
      }
      gmail_draft_lock: {
        Args: {
          p_lead: string
          p_release?: boolean
          p_token: string
          p_user: string
        }
        Returns: boolean
      }
      invalidate_unsubmitted_managed_dns_plan: {
        Args: { p_claim_token: string; p_plan_id: string }
        Returns: undefined
      }
      list_my_invitations: {
        Args: never
        Returns: {
          created_at: string
          expires_at: string
          id: string
          invited_by_name: string
          organization_id: string
          organization_name: string
          role: Database["public"]["Enums"]["org_role"]
        }[]
      }
      log_audit_event: {
        Args: {
          p_action: string
          p_actor_user_id?: string
          p_after?: Json
          p_before?: Json
          p_entity_id?: string
          p_entity_type: string
          p_metadata?: Json
          p_org?: string
        }
        Returns: number
      }
      managed_dns_plan_status: {
        Args: {
          p_actor_id: string
          p_organization_id: string
          p_registration_id: string
        }
        Returns: Json
      }
      managed_domain_handoff_status: {
        Args: { p_order_id: string; p_organization_id: string }
        Returns: Json
      }
      managed_domain_launch_context: {
        Args: {
          p_organization_id: string
          p_registration_id: string
          p_website_id: string
        }
        Returns: Json
      }
      managed_website_launch_requests: {
        Args: { p_website_id: string }
        Returns: Json
      }
      mark_contact_widget_creation: {
        Args: { p_token: string; p_website: string }
        Returns: undefined
      }
      notify_review_staff: {
        Args: {
          p_body?: string
          p_href?: string
          p_round: string
          p_title: string
        }
        Returns: undefined
      }
      prune_website_measurements: { Args: never; Returns: undefined }
      purge_customer: {
        Args: {
          p_cleanup: Json
          p_deleted_by: string
          p_organization_id: string
          p_snapshot: Json
        }
        Returns: undefined
      }
      rate_limit: {
        Args: { p_key: string; p_limit: number; p_window_seconds: number }
        Returns: boolean
      }
      reconcile_contact_setup: { Args: { p_limit?: number }; Returns: number }
      record_domain_lifecycle_notice: {
        Args: {
          p_kind: string
          p_period_key: string
          p_registration_id: string
        }
        Returns: boolean
      }
      record_domain_registration: {
        Args: {
          p_account_scope: string
          p_domain: Json
          p_external_id: string
          p_order_id: string
        }
        Returns: string
      }
      record_domain_tax_result: {
        Args: {
          p_failure_code?: string
          p_quote_id: string
          p_reversal_id?: string
          p_stripe_account: string
          p_transaction_id?: string
        }
        Returns: undefined
      }
      record_live_domain_registration: {
        Args: {
          p_account_scope: string
          p_domain: Json
          p_external_id: string
          p_order_id: string
        }
        Returns: string
      }
      record_managed_domain_signal: {
        Args: { p_account_scope: string; p_payload_digest: string }
        Returns: boolean
      }
      refresh_website_measurement: {
        Args: { p_connection: string }
        Returns: undefined
      }
      remove_gmail_connection: { Args: { p_user: string }; Returns: undefined }
      request_domain_assistance: {
        Args: { p_domain_id: string }
        Returns: string
      }
      request_domain_release: {
        Args: { p_registration_id: string }
        Returns: string
      }
      request_managed_domain_support: {
        Args: { p_actor_id: string; p_kind: string; p_registration_id: string }
        Returns: string
      }
      reserve_content_media: {
        Args: {
          p_collection: string
          p_id: string
          p_name: string
          p_size: number
          p_type: string
        }
        Returns: string
      }
      reset_domain_setup: {
        Args: {
          p_actor: string
          p_domains: Json
          p_expected_version: number
          p_organization: string
          p_website: string
        }
        Returns: undefined
      }
      resolve_entitlements: {
        Args: { p_org: string }
        Returns: {
          feature_code: string
          plan_code: string
          source: string
          value: Json
        }[]
      }
      resolve_website_entitlements: {
        Args: { p_website: string }
        Returns: {
          feature_code: string
          plan_code: string
          source: string
          value: Json
        }[]
      }
      restore_customer: {
        Args: { p_actor_id: string; p_organization_id: string }
        Returns: undefined
      }
      save_content_design_workspace: {
        Args: {
          p_actor: string
          p_collections: Json
          p_engine: string
          p_expected: number
          p_project: string
          p_site: Json
        }
        Returns: number
      }
      save_domain_handoff: {
        Args: {
          p_action: string
          p_actor: string
          p_expected_version: number
          p_hostname: string
          p_organization: string
          p_quote: Json
          p_quoted_at: string
          p_website: string
        }
        Returns: {
          created_at: string
          created_by: string | null
          domain_id: string | null
          handoff_at: string
          hostname: string
          id: string
          organization_id: string
          phase: string
          provider: string
          quote: Json
          quoted_at: string
          safe_error: string | null
          updated_at: string
          version: number
          website_id: string
        }
        SetofOptions: {
          from: "*"
          to: "domain_purchase_intents"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      save_gmail_connection: {
        Args: { p_email: string; p_refresh_token: string; p_user: string }
        Returns: undefined
      }
      save_website_blog_post: {
        Args: {
          p_body: string
          p_excerpt: string
          p_expected?: string
          p_media?: Json
          p_post?: string
          p_publish: boolean
          p_slug: string
          p_title: string
          p_website: string
        }
        Returns: string
      }
      save_website_content: {
        Args: {
          p_actor: string
          p_collection: string
          p_expected: number
          p_intent: string
          p_records: Json
        }
        Returns: number
      }
      set_website_blog_post_deleted: {
        Args: {
          p_deleted: boolean
          p_expected: string
          p_post: string
          p_website: string
        }
        Returns: string
      }
      set_website_blog_requested: {
        Args: { p_requested: boolean; p_website: string }
        Returns: undefined
      }
      set_website_contact_automation: {
        Args: { p_automatic: boolean; p_website: string }
        Returns: undefined
      }
      sync_managed_domain_state: {
        Args: {
          p_account_scope: string
          p_external_id: string
          p_observed_at: string
          p_registration_id: string
          p_snapshot: Json
        }
        Returns: boolean
      }
      transition_domain_order: {
        Args: { p_order_id: string; p_patch: Json }
        Returns: undefined
      }
      unpublish_website_blog_post: {
        Args: { p_expected: string; p_post: string; p_website: string }
        Returns: string
      }
      website_blog_available: { Args: { p_website: string }; Returns: boolean }
      website_blog_delivery: {
        Args: { p_review?: boolean; p_website: string }
        Returns: boolean
      }
      website_content_access: { Args: { p_website: string }; Returns: boolean }
      website_content_delivery: {
        Args: { p_review?: boolean; p_website: string }
        Returns: boolean
      }
      website_content_eligibility: {
        Args: { p_website: string }
        Returns: boolean
      }
    }
    Enums: {
      actor_kind: "user" | "staff" | "system" | "provider"
      billing_interval: "month" | "year"
      change_request_priority: "low" | "normal" | "high"
      change_request_status:
        | "draft"
        | "submitted"
        | "triaged"
        | "in_progress"
        | "delivered"
        | "closed"
        | "declined"
      code_ownership: "customer_owned" | "vigil_owned"
      deployment_environment: "production" | "preview"
      deployment_status: "queued" | "building" | "ready" | "error" | "canceled"
      domain_kind: "apex" | "subdomain"
      domain_source: "purchased_via_vigil" | "customer_owned" | "vigil_managed"
      domain_status:
        "pending" | "verifying" | "connected" | "error" | "expired" | "released"
      feature_value_kind: "boolean" | "limit" | "text"
      file_category: "brand_asset" | "document" | "content" | "deliverable"
      job_status: "queued" | "running" | "succeeded" | "failed" | "canceled"
      lead_status:
        "new" | "contacted" | "qualified" | "won" | "lost" | "spam" | "booked"
      membership_status: "active" | "suspended"
      order_status:
        "pending" | "paid" | "provisioned" | "failed" | "refunded" | "expired"
      org_role: "owner" | "manager" | "member"
      organization_status: "active" | "suspended" | "offboarding" | "closed"
      project_asset_kind: "logo" | "photo" | "document" | "other" | "video"
      project_kind: "express" | "professional" | "custom"
      project_phase:
        | "onboarding"
        | "design"
        | "development"
        | "review"
        | "launch"
        | "maintenance"
      project_status:
        | "draft"
        | "intake"
        | "in_progress"
        | "review"
        | "approved"
        | "launched"
        | "closed"
        | "cancelled"
      provider: "stripe" | "vercel" | "cloudflare" | "resend" | "other"
      review_phase: "design_direction" | "full_site"
      review_response_kind: "changes_requested" | "approved"
      review_round_status:
        | "pending"
        | "awaiting_feedback"
        | "changes_requested"
        | "revision_in_progress"
        | "approved"
      staff_role: "staff" | "admin"
      subscription_status:
        | "incomplete"
        | "trialing"
        | "active"
        | "past_due"
        | "unpaid"
        | "paused"
        | "canceled"
      task_status: "not_started" | "in_progress" | "completed"
      user_role: "admin" | "client"
      webhook_status: "received" | "processed" | "failed" | "ignored"
      website_status:
        | "provisioning"
        | "building"
        | "live"
        | "paused"
        | "suspended"
        | "archived"
        | "error"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  vigil: {
    Tables: {
      legacy_product_access: {
        Row: {
          website_id: string
          organization_id: string
          reason: string
          recorded_at: string
        }
        ComputedFields: never
        Insert: {
          website_id: string
          organization_id: string
          reason: string
          recorded_at?: string
        }
        Update: {
          website_id?: string
          organization_id?: string
          reason?: string
          recorded_at?: string
        }
        Relationships: []
      }
      contact_secret_refs: {
        Row: {
          creation_started_at: string | null
          lease_token: string | null
          lease_until: string | null
          vault_secret_id: string | null
          website_id: string
        }
        Insert: {
          creation_started_at?: string | null
          lease_token?: string | null
          lease_until?: string | null
          vault_secret_id?: string | null
          website_id: string
        }
        Update: {
          creation_started_at?: string | null
          lease_token?: string | null
          lease_until?: string | null
          vault_secret_id?: string | null
          website_id?: string
        }
        Relationships: []
      }
      domain_authorization_secrets: {
        Row: {
          authorization_id: string
          callback_nonce_digest: string
          consumed_at: string | null
          encrypted_token: string | null
          organization_id: string
        }
        Insert: {
          authorization_id: string
          callback_nonce_digest: string
          consumed_at?: string | null
          encrypted_token?: string | null
          organization_id: string
        }
        Update: {
          authorization_id?: string
          callback_nonce_digest?: string
          consumed_at?: string | null
          encrypted_token?: string | null
          organization_id?: string
        }
        Relationships: []
      }
      domain_contact_submissions: {
        Row: {
          account_scope: string
          contact_id: string
          created_at: string
          organization_id: string
          state: string
          updated_at: string
        }
        Insert: {
          account_scope: string
          contact_id: string
          created_at?: string
          organization_id: string
          state?: string
          updated_at?: string
        }
        Update: {
          account_scope?: string
          contact_id?: string
          created_at?: string
          organization_id?: string
          state?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "domain_contact_submissions_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: true
            referencedRelation: "domain_contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      domain_contacts: {
        Row: {
          contact_digest: string
          created_at: string
          encrypted_payload: string
          id: string
          organization_id: string
        }
        Insert: {
          contact_digest: string
          created_at?: string
          encrypted_payload: string
          id?: string
          organization_id: string
        }
        Update: {
          contact_digest?: string
          created_at?: string
          encrypted_payload?: string
          id?: string
          organization_id?: string
        }
        Relationships: []
      }
      domain_dns_releases: {
        Row: {
          approval_reference: string
          approved_by: string
          created_at: string
          domain_id: string
          hostname: string
          organization_id: string
          revoked_at: string | null
          valid_until: string
          website_id: string
        }
        Insert: {
          approval_reference: string
          approved_by: string
          created_at?: string
          domain_id: string
          hostname: string
          organization_id: string
          revoked_at?: string | null
          valid_until: string
          website_id: string
        }
        Update: {
          approval_reference?: string
          approved_by?: string
          created_at?: string
          domain_id?: string
          hostname?: string
          organization_id?: string
          revoked_at?: string | null
          valid_until?: string
          website_id?: string
        }
        Relationships: []
      }
      domain_external_dns_plans: {
        Row: {
          claim_token: string | null
          consented_at: string | null
          created_at: string
          domain_id: string
          encrypted_token: string | null
          expires_at: string
          id: string
          organization_id: string
          plan: Json
          requested_by: string
          status: string
          website_id: string
        }
        Insert: {
          claim_token?: string | null
          consented_at?: string | null
          created_at?: string
          domain_id: string
          encrypted_token?: string | null
          expires_at?: string
          id: string
          organization_id: string
          plan: Json
          requested_by: string
          status?: string
          website_id: string
        }
        Update: {
          claim_token?: string | null
          consented_at?: string | null
          created_at?: string
          domain_id?: string
          encrypted_token?: string | null
          expires_at?: string
          id?: string
          organization_id?: string
          plan?: Json
          requested_by?: string
          status?: string
          website_id?: string
        }
        Relationships: []
      }
      domain_launch_profiles: {
        Row: {
          allowed_country: string
          allowed_regions: string[] | null
          approval_reference: string
          approved_by: string
          created_at: string
          dns_approved: boolean
          fee_tax_code: string | null
          id: string
          max_client_minor: number
          max_registrar_minor: number
          purchasing_enabled: boolean
          registrar_scope: string
          registration_agreement_url: string
          renewal_policy_version: string
          reserve_service_fee: boolean
          retention_days: number
          revoked_at: string | null
          service_fee_minor: number
          stripe_account: string
          supplier_tax_allowance_minor: number
          supplier_tax_reference: string | null
          tax_code: string | null
          tax_review_reference: string | null
          terms_url: string
          terms_version: string
          valid_until: string
        }
        Insert: {
          allowed_country: string
          allowed_regions?: string[] | null
          approval_reference: string
          approved_by: string
          created_at?: string
          dns_approved?: boolean
          fee_tax_code?: string | null
          id?: string
          max_client_minor: number
          max_registrar_minor: number
          purchasing_enabled?: boolean
          registrar_scope: string
          registration_agreement_url: string
          renewal_policy_version: string
          reserve_service_fee?: boolean
          retention_days: number
          revoked_at?: string | null
          service_fee_minor: number
          stripe_account: string
          supplier_tax_allowance_minor?: number
          supplier_tax_reference?: string | null
          tax_code?: string | null
          tax_review_reference?: string | null
          terms_url: string
          terms_version: string
          valid_until: string
        }
        Update: {
          allowed_country?: string
          allowed_regions?: string[] | null
          approval_reference?: string
          approved_by?: string
          created_at?: string
          dns_approved?: boolean
          fee_tax_code?: string | null
          id?: string
          max_client_minor?: number
          max_registrar_minor?: number
          purchasing_enabled?: boolean
          registrar_scope?: string
          registration_agreement_url?: string
          renewal_policy_version?: string
          reserve_service_fee?: boolean
          retention_days?: number
          revoked_at?: string | null
          service_fee_minor?: number
          stripe_account?: string
          supplier_tax_allowance_minor?: number
          supplier_tax_reference?: string | null
          tax_code?: string | null
          tax_review_reference?: string | null
          terms_url?: string
          terms_version?: string
          valid_until?: string
        }
        Relationships: []
      }
      domain_live_policies: {
        Row: {
          allowed_regions: string[] | null
          approval_reference: string
          approved_by: string
          created_at: string
          dns_approved: boolean
          fee_tax_code: string | null
          fqdn: string | null
          id: string
          launch_profile_id: string | null
          max_client_minor: number
          max_registrar_minor: number
          organization_id: string
          registrant_country: string
          registrant_postal_code: string | null
          registrant_region: string | null
          registrar_scope: string
          registrar_tax_confirmation: string
          registration_agreement_url: string
          renewal_model: string
          renewal_policy_version: string
          reserve_service_fee: boolean
          retention_days: number
          revoked_at: string | null
          service_fee_minor: number
          stripe_account: string
          supplier_tax_allowance_minor: number
          tax_code: string | null
          tax_description: string
          tax_mode: string
          tax_rate_bps: number | null
          terms_url: string
          terms_version: string
          valid_until: string
          website_id: string
        }
        Insert: {
          allowed_regions?: string[] | null
          approval_reference: string
          approved_by: string
          created_at?: string
          dns_approved?: boolean
          fee_tax_code?: string | null
          fqdn?: string | null
          id?: string
          launch_profile_id?: string | null
          max_client_minor: number
          max_registrar_minor: number
          organization_id: string
          registrant_country: string
          registrant_postal_code?: string | null
          registrant_region?: string | null
          registrar_scope: string
          registrar_tax_confirmation: string
          registration_agreement_url: string
          renewal_model: string
          renewal_policy_version: string
          reserve_service_fee?: boolean
          retention_days: number
          revoked_at?: string | null
          service_fee_minor: number
          stripe_account: string
          supplier_tax_allowance_minor?: number
          tax_code?: string | null
          tax_description: string
          tax_mode?: string
          tax_rate_bps?: number | null
          terms_url: string
          terms_version: string
          valid_until: string
          website_id: string
        }
        Update: {
          allowed_regions?: string[] | null
          approval_reference?: string
          approved_by?: string
          created_at?: string
          dns_approved?: boolean
          fee_tax_code?: string | null
          fqdn?: string | null
          id?: string
          launch_profile_id?: string | null
          max_client_minor?: number
          max_registrar_minor?: number
          organization_id?: string
          registrant_country?: string
          registrant_postal_code?: string | null
          registrant_region?: string | null
          registrar_scope?: string
          registrar_tax_confirmation?: string
          registration_agreement_url?: string
          renewal_model?: string
          renewal_policy_version?: string
          reserve_service_fee?: boolean
          retention_days?: number
          revoked_at?: string | null
          service_fee_minor?: number
          stripe_account?: string
          supplier_tax_allowance_minor?: number
          tax_code?: string | null
          tax_description?: string
          tax_mode?: string
          tax_rate_bps?: number | null
          terms_url?: string
          terms_version?: string
          valid_until?: string
          website_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "domain_live_policies_launch_profile_id_fkey"
            columns: ["launch_profile_id"]
            isOneToOne: false
            referencedRelation: "domain_launch_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      domain_live_reservations: {
        Row: {
          created_at: string
          order_id: string
          policy_id: string
        }
        Insert: {
          created_at?: string
          order_id: string
          policy_id: string
        }
        Update: {
          created_at?: string
          order_id?: string
          policy_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "domain_live_reservations_policy_id_fkey"
            columns: ["policy_id"]
            isOneToOne: true
            referencedRelation: "domain_live_policies"
            referencedColumns: ["id"]
          },
        ]
      }
      domain_order_financials: {
        Row: {
          created_at: string
          currency: string
          order_id: string
          organization_id: string
          quoted_registrar_minor: number
          reserve_minor: number
          reserve_state: string
          service_fee_minor: number
          supplier_tax_minor: number
          supplier_total_minor: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          currency: string
          order_id: string
          organization_id: string
          quoted_registrar_minor: number
          reserve_minor: number
          reserve_state: string
          service_fee_minor: number
          supplier_tax_minor: number
          supplier_total_minor: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          currency?: string
          order_id?: string
          organization_id?: string
          quoted_registrar_minor?: number
          reserve_minor?: number
          reserve_state?: string
          service_fee_minor?: number
          supplier_tax_minor?: number
          supplier_total_minor?: number
          updated_at?: string
        }
        Relationships: []
      }
      domain_quote_costs: {
        Row: {
          created_at: string
          quote_id: string
          registrar_amount_minor: number
        }
        Insert: {
          created_at?: string
          quote_id: string
          registrar_amount_minor: number
        }
        Update: {
          created_at?: string
          quote_id?: string
          registrar_amount_minor?: number
        }
        Relationships: []
      }
      domain_record_holds: {
        Row: {
          contact_id: string
          id: string
          placed_at: string
          placed_by: string
          reason: string
          reference: string
          released_at: string | null
          released_by: string | null
        }
        Insert: {
          contact_id: string
          id?: string
          placed_at?: string
          placed_by: string
          reason: string
          reference: string
          released_at?: string | null
          released_by?: string | null
        }
        Update: {
          contact_id?: string
          id?: string
          placed_at?: string
          placed_by?: string
          reason?: string
          reference?: string
          released_at?: string | null
          released_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "domain_record_holds_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "domain_contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      domain_retention_reviews: {
        Row: {
          contact_id: string
          created_at: string
          filing_anchor_date: string
          id: string
          review_reference: string
          reviewed_by: string
          statutory_retain_until: string
        }
        Insert: {
          contact_id: string
          created_at?: string
          filing_anchor_date: string
          id?: string
          review_reference: string
          reviewed_by: string
          statutory_retain_until: string
        }
        Update: {
          contact_id?: string
          created_at?: string
          filing_anchor_date?: string
          id?: string
          review_reference?: string
          reviewed_by?: string
          statutory_retain_until?: string
        }
        Relationships: [
          {
            foreignKeyName: "domain_retention_reviews_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "domain_contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      domain_tax_quotes: {
        Row: {
          address_digest: string
          breakdown: Json
          calculation_link_id: string
          created_at: string
          failure_code: string | null
          first_submission_at: string | null
          next_check_at: string
          provider_expires_at: string
          quote_id: string
          reversal_link_id: string | null
          reversal_submission_at: string | null
          state: string
          stripe_account: string
          tax_minor: number
          tax_region: string | null
          total_minor: number
          transaction_link_id: string | null
        }
        Insert: {
          address_digest: string
          breakdown: Json
          calculation_link_id: string
          created_at?: string
          failure_code?: string | null
          first_submission_at?: string | null
          next_check_at?: string
          provider_expires_at: string
          quote_id: string
          reversal_link_id?: string | null
          reversal_submission_at?: string | null
          state?: string
          stripe_account: string
          tax_minor: number
          tax_region?: string | null
          total_minor: number
          transaction_link_id?: string | null
        }
        Update: {
          address_digest?: string
          breakdown?: Json
          calculation_link_id?: string
          created_at?: string
          failure_code?: string | null
          first_submission_at?: string | null
          next_check_at?: string
          provider_expires_at?: string
          quote_id?: string
          reversal_link_id?: string | null
          reversal_submission_at?: string | null
          state?: string
          stripe_account?: string
          tax_minor?: number
          tax_region?: string | null
          total_minor?: number
          transaction_link_id?: string | null
        }
        Relationships: []
      }
      gmail_connections: {
        Row: {
          account_email: string
          connected_at: string
          user_id: string
          vault_secret_id: string
        }
        Insert: {
          account_email: string
          connected_at?: string
          user_id: string
          vault_secret_id: string
        }
        Update: {
          account_email?: string
          connected_at?: string
          user_id?: string
          vault_secret_id?: string
        }
        Relationships: []
      }
      gmail_draft_leases: {
        Row: {
          lead_id: string
          lease_token: string
          lease_until: string
          user_id: string
        }
        Insert: {
          lead_id: string
          lease_token: string
          lease_until: string
          user_id: string
        }
        Update: {
          lead_id?: string
          lease_token?: string
          lease_until?: string
          user_id?: string
        }
        Relationships: []
      }
      managed_domain_dns_plans: {
        Row: {
          claim_token: string | null
          consented_at: string | null
          created_at: string
          domain_id: string
          expires_at: string
          finished_at: string | null
          id: string
          launch_authorization_order_id: string | null
          organization_id: string
          plan: Json
          registration_id: string
          requested_by: string
          status: string
          website_id: string
        }
        Insert: {
          claim_token?: string | null
          consented_at?: string | null
          created_at?: string
          domain_id: string
          expires_at?: string
          finished_at?: string | null
          id?: string
          launch_authorization_order_id?: string | null
          organization_id: string
          plan: Json
          registration_id: string
          requested_by: string
          status?: string
          website_id: string
        }
        Update: {
          claim_token?: string | null
          consented_at?: string | null
          created_at?: string
          domain_id?: string
          expires_at?: string
          finished_at?: string | null
          id?: string
          launch_authorization_order_id?: string | null
          organization_id?: string
          plan?: Json
          registration_id?: string
          requested_by?: string
          status?: string
          website_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "managed_domain_dns_plans_launch_authorization_order_id_fkey"
            columns: ["launch_authorization_order_id"]
            isOneToOne: false
            referencedRelation: "managed_domain_launch_authorizations"
            referencedColumns: ["order_id"]
          },
        ]
      }
      managed_domain_launch_authorizations: {
        Row: {
          authorized_by: string
          consent_version: string
          consented_at: string
          fqdn: string
          order_id: string
          organization_id: string
          registrar_scope: string
          revoked_at: string | null
          website_id: string
        }
        Insert: {
          authorized_by: string
          consent_version?: string
          consented_at?: string
          fqdn: string
          order_id: string
          organization_id: string
          registrar_scope: string
          revoked_at?: string | null
          website_id: string
        }
        Update: {
          authorized_by?: string
          consent_version?: string
          consented_at?: string
          fqdn?: string
          order_id?: string
          organization_id?: string
          registrar_scope?: string
          revoked_at?: string | null
          website_id?: string
        }
        Relationships: []
      }
      managed_domain_signals: {
        Row: {
          account_scope: string
          payload_digest: string
          received_at: string
        }
        Insert: {
          account_scope: string
          payload_digest: string
          received_at?: string
        }
        Update: {
          account_scope?: string
          payload_digest?: string
          received_at?: string
        }
        Relationships: []
      }
      rate_limits: {
        Row: {
          hits: number
          key: string
          window_start: string
        }
        Insert: {
          hits: number
          key: string
          window_start: string
        }
        Update: {
          hits?: number
          key?: string
          window_start?: string
        }
        Relationships: []
      }
      booking_calendar_connections: {
        Row: {
          account_email: string
          connected_at: string
          enabled: boolean
          error_code: string | null
          id: string
          last_attempted_at: string | null
          last_synced_at: string | null
          lease_token: string | null
          lease_until: string | null
          leased_entity: string | null
          leased_kind: string | null
          leased_version: number | null
          organization_id: string
          status: string
          user_id: string
          vault_secret_id: string | null
          website_id: string
        }
        ComputedFields: never
        Insert: {
          account_email: string
          connected_at?: string
          enabled?: boolean
          error_code?: string | null
          id?: string
          last_attempted_at?: string | null
          last_synced_at?: string | null
          lease_token?: string | null
          lease_until?: string | null
          leased_entity?: string | null
          leased_kind?: string | null
          leased_version?: number | null
          organization_id: string
          status?: string
          user_id: string
          vault_secret_id?: string | null
          website_id: string
        }
        Update: {
          account_email?: string
          connected_at?: string
          enabled?: boolean
          error_code?: string | null
          id?: string
          last_attempted_at?: string | null
          last_synced_at?: string | null
          lease_token?: string | null
          lease_until?: string | null
          leased_entity?: string | null
          leased_kind?: string | null
          leased_version?: number | null
          organization_id?: string
          status?: string
          user_id?: string
          vault_secret_id?: string | null
          website_id?: string
        }
        Relationships: []
      }
      booking_calendar_queue: {
        Row: {
          attempts: number
          connection_id: string
          entity_id: string
          kind: string
          next_attempt_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          connection_id: string
          entity_id: string
          kind: string
          next_attempt_at?: string
          version?: number
        }
        Update: {
          attempts?: number
          connection_id?: string
          entity_id?: string
          kind?: string
          next_attempt_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "booking_calendar_queue_connection_id_fkey"
            columns: ["connection_id"]
            isOneToOne: false
            referencedRelation: "booking_calendar_connections"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      collection_authoring_access: {
        Args: { p_actor: string; p_module: string; p_website: string }
        Returns: boolean
      }
      product_booking_access: {
        Args: { p_org: string; p_website: string }
        Returns: boolean
      }
      product_authoring_access: {
        Args: { p_actor: string; p_website: string }
        Returns: boolean
      }
      product_access: { Args: { p_website: string }; Returns: Json }
      booking_choose_resource: {
        Args: {
          p_after: number
          p_before: number
          p_duration: number
          p_fixed: string
          p_party: number
          p_skip?: string
          p_start: string
          p_website: string
        }
        Returns: string
      }

      booking_experience_valid: { Args: { v: Json }; Returns: boolean }

      booking_audit: {
        Args: {
          p_action: string
          p_after?: Json
          p_entity_id: string
          p_entity_type: string
          p_metadata?: Json
          p_org: string
        }
        Returns: undefined
      }
      booking_entitled: { Args: { p_website: string }; Returns: boolean }
      booking_hours_valid: { Args: { p_hours: Json }; Returns: boolean }
      booking_manage: { Args: { p_website: string }; Returns: string }
      booking_public_site: {
        Args: { p_new?: boolean; p_origin: string; p_website: string }
        Returns: Database["public"]["Tables"]["booking_settings"]["Row"]
        SetofOptions: {
          from: "*"
          to: "booking_settings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      booking_receipt: {
        Args: { a: Database["public"]["Tables"]["appointments"]["Row"] }
        Returns: Json
      }
      booking_transition: {
        Args: {
          p_action: string
          p_guest?: boolean
          p_id: string
          p_revision: number
          p_start?: string
        }
        Returns: Json
      }
      booking_window_free: {
        Args: {
          p_after: number
          p_before: number
          p_duration: number
          p_now?: string
          p_resource: string
          p_skip?: string
          p_start: string
        }
        Returns: boolean
      }

      accept_invitation: { Args: { p_invite: string }; Returns: string }
      accept_invites_for_current_user: { Args: never; Returns: number }
      archive_organization: {
        Args: { p_actor_id: string; p_organization_id: string }
        Returns: undefined
      }
      claim_jobs: {
        Args: { p_lease_seconds?: number; p_limit?: number; p_worker: string }
        Returns: Database["public"]["Tables"]["provisioning_jobs"]["Row"][]
        SetofOptions: {
          from: "*"
          to: "provisioning_jobs"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      contact_service_only: { Args: never; Returns: undefined }
      contact_verified_origins: {
        Args: { p_website: string }
        Returns: string[]
      }
      content_access: { Args: { p_website: string }; Returns: boolean }
      content_authoring_access: {
        Args: { p_actor: string; p_website: string }
        Returns: boolean
      }
      content_eligible: { Args: { p_website: string }; Returns: boolean }
      content_feature_config: { Args: { p_config: Json }; Returns: Json }
      content_viewable: { Args: { p_website: string }; Returns: boolean }
      current_email: { Args: never; Returns: string }
      decline_invitation: { Args: { p_invite: string }; Returns: undefined }
      ensure_contact_recipient: {
        Args: { p_website: string }
        Returns: boolean
      }
      gmail_service_only: { Args: never; Returns: undefined }
      has_org_role: {
        Args: {
          p_org: string
          p_roles: Database["public"]["Enums"]["org_role"][]
        }
        Returns: boolean
      }
      is_admin: { Args: never; Returns: boolean }
      is_org_member: { Args: { p_org: string }; Returns: boolean }
      is_staff: { Args: never; Returns: boolean }
      list_my_invitations: {
        Args: never
        Returns: {
          created_at: string
          expires_at: string
          id: string
          invited_by_name: string
          organization_id: string
          organization_name: string
          role: Database["public"]["Enums"]["org_role"]
        }[]
      }
      log_audit_event: {
        Args: {
          p_action: string
          p_actor_kind?: Database["public"]["Enums"]["actor_kind"]
          p_actor_user_id?: string
          p_after?: Json
          p_before?: Json
          p_entity_id: string
          p_entity_type: string
          p_metadata?: Json
          p_org?: string
        }
        Returns: number
      }
      measurement_origin: { Args: { p_website: string }; Returns: string }
      notify_review_staff: {
        Args: {
          p_body: string
          p_href: string
          p_round: string
          p_title: string
        }
        Returns: undefined
      }
      org_role: {
        Args: { p_org: string }
        Returns: Database["public"]["Enums"]["org_role"]
      }
      path_organization: { Args: { p_name: string }; Returns: string }
      purge_organization: {
        Args: {
          p_cleanup: Json
          p_deleted_by: string
          p_organization_id: string
          p_snapshot: Json
        }
        Returns: undefined
      }
      queue_contact_setup: { Args: { p_website: string }; Returns: undefined }
      queue_domain_readiness_alert: {
        Args: { p_domain: string }
        Returns: undefined
      }
      queue_registered_domain_ready: {
        Args: { p_registration_id: string }
        Returns: undefined
      }
      rate_limit: {
        Args: { p_key: string; p_limit: number; p_window_seconds: number }
        Returns: boolean
      }
      record_live_domain_registration_base: {
        Args: {
          p_account_scope: string
          p_domain: Json
          p_external_id: string
          p_order_id: string
        }
        Returns: string
      }
      resolve_entitlements: {
        Args: { p_org: string }
        Returns: {
          feature_code: string
          plan_code: string
          source: string
          value: Json
        }[]
      }
      restore_organization: {
        Args: { p_actor_id: string; p_organization_id: string }
        Returns: undefined
      }
      safe_external_dns_plan: { Args: { p: Json }; Returns: Json }
      shares_org_with: { Args: { p_user: string }; Returns: boolean }
      validate_content_records: {
        Args: {
          p_module: string
          p_publish: boolean
          p_rows: Json
          p_website: string
        }
        Returns: undefined
      }
      website_blog_enabled: { Args: { p_website: string }; Returns: boolean }
      workspace_product_access: {
        Args: { p_organization: string }
        Returns: Json
      }
      website_features: {
        Args: { p_website: string }
        Returns: {
          feature_code: string
          plan_code: string
          source: string
          value: Json
        }[]
      }
      booking_calendar_member: {
        Args: {
          p_site: string
          p_user: string
        }
        Returns: boolean
      }
      booking_calendar_service: {
        Args: Record<PropertyKey, never>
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
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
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
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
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
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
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
      actor_kind: ["user", "staff", "system", "provider"],
      billing_interval: ["month", "year"],
      change_request_priority: ["low", "normal", "high"],
      change_request_status: [
        "draft",
        "submitted",
        "triaged",
        "in_progress",
        "delivered",
        "closed",
        "declined",
      ],
      code_ownership: ["customer_owned", "vigil_owned"],
      deployment_environment: ["production", "preview"],
      deployment_status: ["queued", "building", "ready", "error", "canceled"],
      domain_kind: ["apex", "subdomain"],
      domain_source: ["purchased_via_vigil", "customer_owned", "vigil_managed"],
      domain_status: [
        "pending",
        "verifying",
        "connected",
        "error",
        "expired",
        "released",
      ],
      feature_value_kind: ["boolean", "limit", "text"],
      file_category: ["brand_asset", "document", "content", "deliverable"],
      job_status: ["queued", "running", "succeeded", "failed", "canceled"],
      lead_status: [
        "new",
        "contacted",
        "qualified",
        "won",
        "lost",
        "spam",
        "booked",
      ],
      membership_status: ["active", "suspended"],
      order_status: [
        "pending",
        "paid",
        "provisioned",
        "failed",
        "refunded",
        "expired",
      ],
      org_role: ["owner", "manager", "member"],
      organization_status: ["active", "suspended", "offboarding", "closed"],
      project_asset_kind: ["logo", "photo", "document", "other", "video"],
      project_kind: ["express", "professional", "custom"],
      project_phase: [
        "onboarding",
        "design",
        "development",
        "review",
        "launch",
        "maintenance",
      ],
      project_status: [
        "draft",
        "intake",
        "in_progress",
        "review",
        "approved",
        "launched",
        "closed",
        "cancelled",
      ],
      provider: ["stripe", "vercel", "cloudflare", "resend", "other"],
      review_phase: ["design_direction", "full_site"],
      review_response_kind: ["changes_requested", "approved"],
      review_round_status: [
        "pending",
        "awaiting_feedback",
        "changes_requested",
        "revision_in_progress",
        "approved",
      ],
      staff_role: ["staff", "admin"],
      subscription_status: [
        "incomplete",
        "trialing",
        "active",
        "past_due",
        "unpaid",
        "paused",
        "canceled",
      ],
      task_status: ["not_started", "in_progress", "completed"],
      user_role: ["admin", "client"],
      webhook_status: ["received", "processed", "failed", "ignored"],
      website_status: [
        "provisioning",
        "building",
        "live",
        "paused",
        "suspended",
        "archived",
        "error",
      ],
    },
  },
  vigil: {
    Enums: {},
  },
} as const
