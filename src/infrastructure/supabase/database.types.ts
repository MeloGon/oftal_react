/**
 * Tipos de la base de datos Supabase (proyecto dev `optinova-db`, id `dqofpmpyxumkzlsqcjri`).
 *
 * IMPORTANTE: este archivo NO se edita a mano una vez conectado el CLI de Supabase.
 * Para regenerarlo directamente desde el esquema vivo (solo lectura):
 *   1. `pnpm dlx supabase login` (una sola vez por máquina, con la cuenta dueña de `optinova-db`)
 *   2. `pnpm db:types`
 *
 * Versión inicial generada a partir de `oftal_web/docs/paridad-angular/01-mapeo-esquema.md`
 * y las consultas reales de `oftal_web` para tipar `createClient<Database>()` desde la Fase 2.
 */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export interface Database {
  public: {
    Tables: {
      organizaciones: {
        Row: {
          id: string
          nombre: string
          creado_el: string | null
        }
        Insert: {
          id?: string
          nombre: string
          creado_el?: string | null
        }
        Update: {
          id?: string
          nombre?: string
          creado_el?: string | null
        }
        Relationships: []
      }
      sucursales: {
        Row: {
          id: number
          nombre: string
          activa: boolean | null
          organizacion_id: string | null
        }
        Insert: {
          id?: number
          nombre: string
          activa?: boolean | null
          organizacion_id?: string | null
        }
        Update: {
          id?: number
          nombre?: string
          activa?: boolean | null
          organizacion_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'sucursales_organizacion_id_fkey'
            columns: ['organizacion_id']
            isOneToOne: false
            referencedRelation: 'organizaciones'
            referencedColumns: ['id']
          },
        ]
      }
      perfiles: {
        Row: {
          id: string
          nombre: string | null
          sucursal: string | null
          sucursal_id: number | null
          organizacion_id: string | null
          rol: string | null
          puede_cambiar_fecha: boolean | null
        }
        Insert: {
          id: string
          nombre?: string | null
          sucursal?: string | null
          sucursal_id?: number | null
          organizacion_id?: string | null
          rol?: string | null
          puede_cambiar_fecha?: boolean | null
        }
        Update: {
          id?: string
          nombre?: string | null
          sucursal?: string | null
          sucursal_id?: number | null
          organizacion_id?: string | null
          rol?: string | null
          puede_cambiar_fecha?: boolean | null
        }
        Relationships: []
      }
      pacientes: {
        Row: {
          id: string | number
          nombre: string
          sucursal: string | null
          sucursal_id: number | null
          organizacion_id: string | null
          telefono: string | null
          telefono_secundario: string | null
          genero: string | null
          observaciones: string | null
          fecha_registro: string | null
          fecha_nacimiento: string | null
          archivado_en: string | null
          archivado_por: string | null
        }
        Insert: {
          nombre: string
          sucursal?: string | null
          telefono?: string | null
          telefono_secundario?: string | null
          genero?: string | null
          observaciones?: string | null
          fecha_nacimiento?: string | null
        }
        Update: {
          nombre?: string
          sucursal?: string | null
          telefono?: string | null
          telefono_secundario?: string | null
          genero?: string | null
          observaciones?: string | null
          fecha_nacimiento?: string | null
        }
        Relationships: []
      }
      revisiones: {
        Row: {
          id: string | number
          paciente_id: string | number | null
          paciente_nombre: string | null
          sucursal: string | null
          fecha: string | null
          motivo_consulta: string | null
          historia_clinica: string | null
          tipo_graduacion: string | null
          diagnostico_optometrico: string | null
          od_esf: string | null
          od_cil: string | null
          od_eje: string | null
          od_av: string | null
          oi_esf: string | null
          oi_cil: string | null
          oi_eje: string | null
          oi_av: string | null
          adicion: string | null
          dip: string | null
          od_cb_lc: string | null
          od_diam_lc: string | null
          oi_cb_lc: string | null
          oi_diam_lc: string | null
          av_sin_rx_od_lejos: string | null
          av_sin_rx_oi_lejos: string | null
          cv_od_lejos: string | null
          cv_oi_lejos: string | null
          av_sin_rx_od_cerca: string | null
          av_sin_rx_oi_cerca: string | null
          av_con_rx_od_cerca: string | null
          av_con_rx_oi_cerca: string | null
          observaciones: string | null
        }
        Insert: {
          paciente_id?: string | number | null
          paciente_nombre?: string | null
          sucursal?: string | null
          fecha?: string | null
          motivo_consulta?: string | null
          historia_clinica?: string | null
          tipo_graduacion?: string | null
          diagnostico_optometrico?: string | null
          od_esf?: string | null
          od_cil?: string | null
          od_eje?: string | null
          od_av?: string | null
          oi_esf?: string | null
          oi_cil?: string | null
          oi_eje?: string | null
          oi_av?: string | null
          adicion?: string | null
          dip?: string | null
          od_cb_lc?: string | null
          od_diam_lc?: string | null
          oi_cb_lc?: string | null
          oi_diam_lc?: string | null
          av_sin_rx_od_lejos?: string | null
          av_sin_rx_oi_lejos?: string | null
          cv_od_lejos?: string | null
          cv_oi_lejos?: string | null
          av_sin_rx_od_cerca?: string | null
          av_sin_rx_oi_cerca?: string | null
          av_con_rx_od_cerca?: string | null
          av_con_rx_oi_cerca?: string | null
          observaciones?: string | null
        }
        Update: {
          paciente_id?: string | number | null
          paciente_nombre?: string | null
          sucursal?: string | null
          fecha?: string | null
          motivo_consulta?: string | null
          historia_clinica?: string | null
          tipo_graduacion?: string | null
          diagnostico_optometrico?: string | null
          od_esf?: string | null
          od_cil?: string | null
          od_eje?: string | null
          od_av?: string | null
          oi_esf?: string | null
          oi_cil?: string | null
          oi_eje?: string | null
          oi_av?: string | null
          adicion?: string | null
          dip?: string | null
          od_cb_lc?: string | null
          od_diam_lc?: string | null
          oi_cb_lc?: string | null
          oi_diam_lc?: string | null
          av_sin_rx_od_lejos?: string | null
          av_sin_rx_oi_lejos?: string | null
          cv_od_lejos?: string | null
          cv_oi_lejos?: string | null
          av_sin_rx_od_cerca?: string | null
          av_sin_rx_oi_cerca?: string | null
          av_con_rx_od_cerca?: string | null
          av_con_rx_oi_cerca?: string | null
          observaciones?: string | null
        }
        Relationships: []
      }
      ventas: {
        Row: {
          id: string
          folio: string | null
          sucursal: string | null
          fecha_actualizada: string | null
          fecha_venta_iso: string | null
          paciente_nombre: string | null
          paciente_id: string | number | null
          autor_nombre: string | null
          total: number | null
          descuento: number | null
          total_con_descuento: number | null
          a_cuenta: number | null
          resta: number | null
        }
        Insert: {
          sucursal?: string | null
          paciente_nombre?: string | null
          paciente_id?: number | null
          autor_nombre?: string | null
          total?: number | null
          descuento?: number | null
          total_con_descuento?: number | null
          a_cuenta?: number | null
          resta?: number | null
        }
        Update: {
          fecha_actualizada?: string | null
          fecha_venta_iso?: string | null
        }
        Relationships: []
      }
      venta_items: {
        Row: {
          id: string | number
          venta_id: string
          folio_venta: string | null
          fecha_ventas_actualizada: string | null
          paciente_nombre: string | null
          id_oftalmico: string | number | null
          descripcion: string | null
          diseno: string | null
          linea: string | null
          material: string | null
          tecnologia: string | null
          serie: string | null
          texto: string | null
          cantidad: string | null
          precio: number | null
          id_montura: string | number | null
          montura: string | null
          montura_marca: string | null
          montura_modelo: string | null
          montura_color: string | null
          montura_cantidad: string | null
          montura_precio: number | null
          montura_texto: string | null
        }
        Insert: {
          venta_id: string
        }
        Update: {
          venta_id?: string
        }
        Relationships: []
      }
      armazones: {
        Row: {
          id: string | number
          marca: string | null
          modelo: string | null
          color: string | null
          descripcion: string | null
          precio: number | null
          sucursal: string | null
          codigo_barras: string | null
          existencias: number | null
          archivado_en: string | null
        }
        Insert: {
          marca?: string | null
          modelo?: string | null
          color?: string | null
          descripcion?: string | null
          precio?: number | null
          sucursal?: string | null
          codigo_barras?: string | null
          existencias?: number | null
        }
        Update: {
          marca?: string | null
          modelo?: string | null
          color?: string | null
          descripcion?: string | null
          precio?: number | null
          sucursal?: string | null
          codigo_barras?: string | null
          existencias?: number | null
        }
        Relationships: []
      }
      resinas: {
        Row: {
          id_oftalmico: string | number
          descripcion: string | null
          diseno: string | null
          linea: string | null
          material: string | null
          tecnologia: string | null
          texto: string | null
          cantidad: number | null
          precio: number | null
          precio_interno: number | null
          archivado_en: string | null
        }
        Insert: {
          descripcion?: string | null
          diseno?: string | null
          linea?: string | null
          material?: string | null
          tecnologia?: string | null
          texto?: string | null
          cantidad?: number | null
          precio?: number | null
          precio_interno?: number | null
        }
        Update: {
          descripcion?: string | null
          diseno?: string | null
          linea?: string | null
          material?: string | null
          tecnologia?: string | null
          texto?: string | null
          cantidad?: number | null
          precio?: number | null
          precio_interno?: number | null
        }
        Relationships: []
      }
      pagos: {
        Row: {
          id: number
          id_remision: string
          monto: number
          fecha_pago: string | null
          metodo_pago: string | null
          registrado_por: string | null
          notas: string | null
          creado_el: string | null
          tipo_pago: string | null
        }
        Insert: {
          id_remision: string
          monto: number
          fecha_pago?: string | null
          metodo_pago?: string | null
          registrado_por?: string | null
          notas?: string | null
          tipo_pago?: string | null
        }
        Update: {
          notas?: string | null
        }
        Relationships: []
      }
      egresos: {
        Row: {
          id: string
          fecha: string
          categoria_id: number | null
          descripcion: string
          monto: number
          metodo_pago: string
          comprobante: string | null
          sucursal: string | null
          registrado_por: string | null
          notas: string | null
          created_at: string | null
        }
        Insert: {
          fecha: string
          categoria_id?: number | null
          descripcion: string
          monto: number
          metodo_pago: string
          comprobante?: string | null
          sucursal?: string | null
          registrado_por?: string | null
          notas?: string | null
        }
        Update: {
          fecha?: string
          categoria_id?: number | null
          descripcion?: string
          monto?: number
          metodo_pago?: string
          comprobante?: string | null
          sucursal?: string | null
          registrado_por?: string | null
          notas?: string | null
        }
        Relationships: []
      }
      categorias_egresos: {
        Row: {
          id: number
          nombre: string
          color: string
        }
        Insert: {
          nombre: string
          color: string
        }
        Update: {
          nombre?: string
          color?: string
        }
        Relationships: []
      }
      vendedores: {
        Row: {
          id: number
          nombre: string | null
          activo: boolean
          organizacion_id: string | null
        }
        Insert: {
          nombre: string
          activo?: boolean
          organizacion_id?: string | null
        }
        Update: {
          nombre?: string
          activo?: boolean
        }
        Relationships: [
          {
            foreignKeyName: 'vendedores_organizacion_id_fkey'
            columns: ['organizacion_id']
            isOneToOne: false
            referencedRelation: 'organizaciones'
            referencedColumns: ['id']
          },
        ]
      }
      audit_logs: {
        Row: {
          id: string
          action: string
          entity: string
          entity_id: string | null
          user_email: string | null
          detail: Json | null
          created_at: string
        }
        Insert: {
          action: string
          entity: string
          entity_id?: string | null
          user_email?: string | null
          detail?: Json | null
        }
        Update: never
        Relationships: []
      }
      app_config: {
        Row: {
          key: string
          value: Json
          description: string | null
          organizacion_id: string
        }
        Insert: {
          key: string
          value: Json
          description?: string | null
          organizacion_id?: string
        }
        Update: {
          value?: Json
          description?: string | null
        }
        Relationships: []
      }
      sucursal_config: {
        Row: {
          sucursal: string
          descuento_requiere_autorizacion: boolean | null
          organizacion_id: string | null
        }
        Insert: {
          sucursal: string
          descuento_requiere_autorizacion?: boolean | null
        }
        Update: {
          descuento_requiere_autorizacion?: boolean | null
        }
        Relationships: []
      }
      rol_modulo_permisos: {
        Row: {
          organizacion_id: string
          rol: string
          modulo: string
          habilitado: boolean
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          organizacion_id: string
          rol: string
          modulo: string
          habilitado: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          habilitado?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: {
      crear_sucursal: {
        Args: {
          p_nombre: string
          p_organizacion?: string | null
        }
        Returns: undefined
      }
      editar_sucursal: {
        Args: {
          p_id: number
          p_nombre?: string | null
          p_activa?: boolean | null
        }
        Returns: undefined
      }
      dashboard_summary: {
        Args: {
          p_branch: string | null
          p_tz: string
          p_period: string
        }
        Returns: Json
      }
      dashboard_activity: {
        Args: {
          p_limit: number
        }
        Returns: Json
      }
      create_sale: {
        Args: {
          p_sale: Json
          p_items: Json
          p_payment: Json | null
        }
        Returns: Json
      }
      sale_sellers: {
        Args: Record<string, never>
        Returns: {
          name: string
          sales_count: number
        }[]
      }
      register_payment: {
        Args: {
          p_sale_id: string
          p_amount: number
          p_date: string
          p_method: string
          p_notes: string | null
        }
        Returns: undefined
      }
      remove_mount: {
        Args: {
          p_id: string
        }
        Returns: string
      }
      remove_resin: {
        Args: {
          p_id: string
        }
        Returns: string
      }
      payments_report: {
        Args: {
          p_from: string
          p_to: string
          p_branch: string | null
        }
        Returns: Json
      }
      sales_by_seller_summary: {
        Args: {
          p_from: string
          p_to: string
          p_branch: string | null
        }
        Returns: Json
      }
      sales_by_seller_detail: {
        Args: {
          p_from: string
          p_to: string
          p_seller_name: string
          p_branch: string | null
          p_page: number
          p_page_size: number
        }
        Returns: Json
      }
      list_team_vendors: {
        Args: Record<string, never>
        Returns: Json
      }
      set_vendor_change_date_permission: {
        Args: {
          p_vendor_id: string
          p_value: boolean
        }
        Returns: undefined
      }
      set_branch_discount_auth: {
        Args: {
          p_sucursal: string
          p_value: boolean
        }
        Returns: undefined
      }
      audit_logs_stats: {
        Args: Record<string, never>
        Returns: Json
      }
      set_role_module_permission: {
        Args: {
          p_organizacion_id: string
          p_rol: string
          p_modulo: string
          p_habilitado: boolean
        }
        Returns: undefined
      }
      reset_role_module_permissions: {
        Args: {
          p_organizacion_id: string
        }
        Returns: undefined
      }
      crear_vendedor: {
        Args: {
          p_nombre: string
          p_organizacion?: string | null
        }
        Returns: number
      }
      editar_vendedor: {
        Args: {
          p_id: number
          p_nombre?: string | null
          p_activo?: boolean | null
        }
        Returns: undefined
      }
    }
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
