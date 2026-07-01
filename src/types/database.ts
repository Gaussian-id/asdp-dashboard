export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      dock_availability: {
        Row: {
          dock_type: string
          id: string
          occupied_slots: number
          port_id: string | null
          total_slots: number
        }
        Insert: {
          dock_type: string
          id?: string
          occupied_slots: number
          port_id?: string | null
          total_slots: number
        }
        Update: {
          dock_type?: string
          id?: string
          occupied_slots?: number
          port_id?: string | null
          total_slots?: number
        }
        Relationships: [
          {
            foreignKeyName: "dock_availability_port_id_fkey"
            columns: ["port_id"]
            isOneToOne: false
            referencedRelation: "m_port"
            referencedColumns: ["port_id"]
          },
        ]
      }
      m_branch: {
        Row: {
          branch_code: string
          branch_id: string
          branch_name: string
          created_by: string | null
          created_date: string | null
          region_id: string | null
          updated_by: string | null
          updated_date: string | null
        }
        Insert: {
          branch_code: string
          branch_id?: string
          branch_name: string
          created_by?: string | null
          created_date?: string | null
          region_id?: string | null
          updated_by?: string | null
          updated_date?: string | null
        }
        Update: {
          branch_code?: string
          branch_id?: string
          branch_name?: string
          created_by?: string | null
          created_date?: string | null
          region_id?: string | null
          updated_by?: string | null
          updated_date?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "m_branch_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "m_region"
            referencedColumns: ["region_id"]
          },
        ]
      }
      m_dock: {
        Row: {
          created_by: string | null
          created_date: string | null
          dock_code: string
          dock_id: string
          dock_name: string
          dock_type: string
          is_active: boolean | null
          port_id: string | null
          updated_by: string | null
          updated_date: string | null
        }
        Insert: {
          created_by?: string | null
          created_date?: string | null
          dock_code: string
          dock_id?: string
          dock_name: string
          dock_type: string
          is_active?: boolean | null
          port_id?: string | null
          updated_by?: string | null
          updated_date?: string | null
        }
        Update: {
          created_by?: string | null
          created_date?: string | null
          dock_code?: string
          dock_id?: string
          dock_name?: string
          dock_type?: string
          is_active?: boolean | null
          port_id?: string | null
          updated_by?: string | null
          updated_date?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "m_dock_port_id_fkey"
            columns: ["port_id"]
            isOneToOne: false
            referencedRelation: "m_port"
            referencedColumns: ["port_id"]
          },
        ]
      }
      m_port: {
        Row: {
          branch_id: string | null
          created_by: string | null
          created_date: string | null
          port_code: string
          port_id: string
          port_location: string | null
          port_name: string
          timezone: string | null
          updated_by: string | null
          updated_date: string | null
        }
        Insert: {
          branch_id?: string | null
          created_by?: string | null
          created_date?: string | null
          port_code: string
          port_id?: string
          port_location?: string | null
          port_name: string
          timezone?: string | null
          updated_by?: string | null
          updated_date?: string | null
        }
        Update: {
          branch_id?: string | null
          created_by?: string | null
          created_date?: string | null
          port_code?: string
          port_id?: string
          port_location?: string | null
          port_name?: string
          timezone?: string | null
          updated_by?: string | null
          updated_date?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "m_port_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "m_branch"
            referencedColumns: ["branch_id"]
          },
        ]
      }
      m_region: {
        Row: {
          created_by: string | null
          created_date: string | null
          region_code: string
          region_id: string
          region_name: string
          updated_by: string | null
          updated_date: string | null
        }
        Insert: {
          created_by?: string | null
          created_date?: string | null
          region_code: string
          region_id?: string
          region_name: string
          updated_by?: string | null
          updated_date?: string | null
        }
        Update: {
          created_by?: string | null
          created_date?: string | null
          region_code?: string
          region_id?: string
          region_name?: string
          updated_by?: string | null
          updated_date?: string | null
        }
        Relationships: []
      }
      m_service_type: {
        Row: {
          created_by: string | null
          created_date: string | null
          default_unit_of_measure: string
          is_active: boolean | null
          service_code: string
          service_name: string
          service_type_id: string
          updated_by: string | null
          updated_date: string | null
        }
        Insert: {
          created_by?: string | null
          created_date?: string | null
          default_unit_of_measure: string
          is_active?: boolean | null
          service_code: string
          service_name: string
          service_type_id?: string
          updated_by?: string | null
          updated_date?: string | null
        }
        Update: {
          created_by?: string | null
          created_date?: string | null
          default_unit_of_measure?: string
          is_active?: boolean | null
          service_code?: string
          service_name?: string
          service_type_id?: string
          updated_by?: string | null
          updated_date?: string | null
        }
        Relationships: []
      }
      m_ship: {
        Row: {
          created_by: string | null
          created_date: string | null
          grt: number | null
          is_active: boolean | null
          owner_name: string | null
          ship_agent_id: string | null
          ship_code: string
          ship_id: string
          ship_name: string
          ship_type: string | null
          updated_by: string | null
          updated_date: string | null
        }
        Insert: {
          created_by?: string | null
          created_date?: string | null
          grt?: number | null
          is_active?: boolean | null
          owner_name?: string | null
          ship_agent_id?: string | null
          ship_code: string
          ship_id?: string
          ship_name: string
          ship_type?: string | null
          updated_by?: string | null
          updated_date?: string | null
        }
        Update: {
          created_by?: string | null
          created_date?: string | null
          grt?: number | null
          is_active?: boolean | null
          owner_name?: string | null
          ship_agent_id?: string | null
          ship_code?: string
          ship_id?: string
          ship_name?: string
          ship_type?: string | null
          updated_by?: string | null
          updated_date?: string | null
        }
        Relationships: []
      }
      t_berthing_event: {
        Row: {
          berthing_id: string
          calculated_calls: number | null
          created_date: string | null
          dock_id: string | null
          end_time: string | null
          service_order_id: string | null
          start_time: string | null
        }
        Insert: {
          berthing_id?: string
          calculated_calls?: number | null
          created_date?: string | null
          dock_id?: string | null
          end_time?: string | null
          service_order_id?: string | null
          start_time?: string | null
        }
        Update: {
          berthing_id?: string
          calculated_calls?: number | null
          created_date?: string | null
          dock_id?: string | null
          end_time?: string | null
          service_order_id?: string | null
          start_time?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "t_berthing_event_dock_id_fkey"
            columns: ["dock_id"]
            isOneToOne: false
            referencedRelation: "m_dock"
            referencedColumns: ["dock_id"]
          },
          {
            foreignKeyName: "t_berthing_event_service_order_id_fkey"
            columns: ["service_order_id"]
            isOneToOne: false
            referencedRelation: "t_service_order"
            referencedColumns: ["service_order_id"]
          },
        ]
      }
      t_invoice: {
        Row: {
          created_date: string | null
          invoice_date: string
          invoice_id: string
          invoice_status: string | null
          port_id: string | null
          service_order_id: string | null
          total_amount: number | null
        }
        Insert: {
          created_date?: string | null
          invoice_date: string
          invoice_id?: string
          invoice_status?: string | null
          port_id?: string | null
          service_order_id?: string | null
          total_amount?: number | null
        }
        Update: {
          created_date?: string | null
          invoice_date?: string
          invoice_id?: string
          invoice_status?: string | null
          port_id?: string | null
          service_order_id?: string | null
          total_amount?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "t_invoice_port_id_fkey"
            columns: ["port_id"]
            isOneToOne: false
            referencedRelation: "m_port"
            referencedColumns: ["port_id"]
          },
          {
            foreignKeyName: "t_invoice_service_order_id_fkey"
            columns: ["service_order_id"]
            isOneToOne: false
            referencedRelation: "t_service_order"
            referencedColumns: ["service_order_id"]
          },
        ]
      }
      t_invoice_detail: {
        Row: {
          created_date: string | null
          invoice_detail_id: string
          invoice_id: string | null
          line_total: number | null
          quantity: number | null
          service_type_id: string | null
        }
        Insert: {
          created_date?: string | null
          invoice_detail_id?: string
          invoice_id?: string | null
          line_total?: number | null
          quantity?: number | null
          service_type_id?: string | null
        }
        Update: {
          created_date?: string | null
          invoice_detail_id?: string
          invoice_id?: string | null
          line_total?: number | null
          quantity?: number | null
          service_type_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "t_invoice_detail_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "t_invoice"
            referencedColumns: ["invoice_id"]
          },
          {
            foreignKeyName: "t_invoice_detail_service_type_id_fkey"
            columns: ["service_type_id"]
            isOneToOne: false
            referencedRelation: "m_service_type"
            referencedColumns: ["service_type_id"]
          },
        ]
      }
      t_service_execution: {
        Row: {
          created_date: string | null
          execution_id: string
          execution_status: string | null
          order_item_id: string | null
          quantity_actual: number | null
          unit_of_measurement: string | null
        }
        Insert: {
          created_date?: string | null
          execution_id?: string
          execution_status?: string | null
          order_item_id?: string | null
          quantity_actual?: number | null
          unit_of_measurement?: string | null
        }
        Update: {
          created_date?: string | null
          execution_id?: string
          execution_status?: string | null
          order_item_id?: string | null
          quantity_actual?: number | null
          unit_of_measurement?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "t_service_execution_order_item_id_fkey"
            columns: ["order_item_id"]
            isOneToOne: false
            referencedRelation: "t_service_order_item"
            referencedColumns: ["order_item_id"]
          },
        ]
      }
      t_service_order: {
        Row: {
          created_by: string | null
          created_date: string | null
          dock_id: string | null
          order_status: string
          port_id: string | null
          service_order_id: string
          service_order_no: string
          ship_agent_id: string | null
          ship_id: string | null
        }
        Insert: {
          created_by?: string | null
          created_date?: string | null
          dock_id?: string | null
          order_status: string
          port_id?: string | null
          service_order_id?: string
          service_order_no: string
          ship_agent_id?: string | null
          ship_id?: string | null
        }
        Update: {
          created_by?: string | null
          created_date?: string | null
          dock_id?: string | null
          order_status?: string
          port_id?: string | null
          service_order_id?: string
          service_order_no?: string
          ship_agent_id?: string | null
          ship_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "t_service_order_dock_id_fkey"
            columns: ["dock_id"]
            isOneToOne: false
            referencedRelation: "m_dock"
            referencedColumns: ["dock_id"]
          },
          {
            foreignKeyName: "t_service_order_port_id_fkey"
            columns: ["port_id"]
            isOneToOne: false
            referencedRelation: "m_port"
            referencedColumns: ["port_id"]
          },
          {
            foreignKeyName: "t_service_order_ship_id_fkey"
            columns: ["ship_id"]
            isOneToOne: false
            referencedRelation: "m_ship"
            referencedColumns: ["ship_id"]
          },
        ]
      }
      t_service_order_item: {
        Row: {
          created_date: string | null
          item_status: string | null
          order_item_id: string
          quantity_ordered: number | null
          service_order_id: string | null
          service_type_id: string | null
          unit_of_measure: string | null
        }
        Insert: {
          created_date?: string | null
          item_status?: string | null
          order_item_id?: string
          quantity_ordered?: number | null
          service_order_id?: string | null
          service_type_id?: string | null
          unit_of_measure?: string | null
        }
        Update: {
          created_date?: string | null
          item_status?: string | null
          order_item_id?: string
          quantity_ordered?: number | null
          service_order_id?: string | null
          service_type_id?: string | null
          unit_of_measure?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "t_service_order_item_service_order_id_fkey"
            columns: ["service_order_id"]
            isOneToOne: false
            referencedRelation: "t_service_order"
            referencedColumns: ["service_order_id"]
          },
          {
            foreignKeyName: "t_service_order_item_service_type_id_fkey"
            columns: ["service_type_id"]
            isOneToOne: false
            referencedRelation: "m_service_type"
            referencedColumns: ["service_type_id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
