import { z } from 'zod'
import {
  AppException,
  type AdminSettingsRepository,
  type AppFeature,
  type TeamVendor,
} from '@/domain'
import { getSupabaseClient } from './client'
import { mapSupabaseError } from './error-mapper'

const appFeatureRowSchema = z.object({
  key: z.string(),
  value: z.unknown(),
  description: z.string().nullable().optional(),
})

const teamVendorRowSchema = z.object({
  id: z.union([z.string(), z.number()]).transform((v) => String(v)),
  nombre: z.string().nullable().optional(),
  sucursal: z.string().nullable().optional(),
  puedeCambiarFecha: z.boolean().nullable().optional(),
  puede_cambiar_fecha: z.boolean().nullable().optional(),
})

const branchDiscountRowSchema = z.object({
  sucursal: z.string(),
  descuento_requiere_autorizacion: z.boolean().nullable().optional(),
})

function parseConfigBoolean(value: unknown): boolean {
  if (typeof value === 'boolean') return value
  if (typeof value === 'string') return value.toLowerCase() === 'true'
  return false
}

/**
 * Implementación Supabase de `AdminSettingsRepository` (≈ `SettingsRemoteDataSource` en Flutter).
 * El servidor impone el alcance de cada rol (un supervisor solo ve y modifica su sucursal).
 */
export const supabaseAdminSettingsRepository: AdminSettingsRepository = {
  async listFeatures(): Promise<AppFeature[]> {
    const client = getSupabaseClient()
    const { data, error } = await client
      .from('app_config')
      .select('key, value, description')
      .order('key', { ascending: true })

    if (error) {
      throw mapSupabaseError(error, 'No se pudieron cargar las funciones generales.')
    }

    const parsed = z.array(appFeatureRowSchema).safeParse(data ?? [])
    if (!parsed.success) {
      throw mapSupabaseError(
        parsed.error,
        'La configuración recibida no tiene el formato esperado.',
      )
    }

    return parsed.data.map((row) => ({
      key: row.key,
      value: parseConfigBoolean(row.value),
      description: row.description ?? '',
    }))
  },

  async setFeature(key: string, value: boolean): Promise<void> {
    const client = getSupabaseClient()
    const { data, error } = await client
      .from('app_config')
      .update({ value: String(value) })
      .eq('key', key)
      .select('key')

    if (error) {
      throw mapSupabaseError(error, 'No se pudo guardar el interruptor.')
    }

    if (!data || data.length === 0) {
      throw new AppException({
        kind: 'unauthorized',
        message: 'No tienes permiso para cambiar esta función.',
      })
    }
  },

  async listTeamVendors(): Promise<TeamVendor[]> {
    const client = getSupabaseClient()
    const { data, error } = await client.rpc('list_team_vendors')

    if (error) {
      throw mapSupabaseError(error, 'No se pudieron cargar los vendedores del equipo.')
    }

    const parsed = z.array(teamVendorRowSchema).safeParse(data ?? [])
    if (!parsed.success) {
      throw mapSupabaseError(parsed.error, 'La lista de vendedores no tiene el formato esperado.')
    }

    return parsed.data.map((row) => ({
      id: row.id,
      name: row.nombre ?? '',
      branchName: row.sucursal ?? '',
      canChangeDate: row.puedeCambiarFecha ?? row.puede_cambiar_fecha ?? false,
    }))
  },

  async setVendorChangeDate(vendorId: string, value: boolean): Promise<void> {
    const client = getSupabaseClient()
    const { error } = await client.rpc('set_vendor_change_date_permission', {
      p_vendor_id: vendorId,
      p_value: value,
    })

    if (error) {
      throw mapSupabaseError(error, 'No se pudo actualizar el permiso del vendedor.')
    }
  },

  async listBranchesRequiringDiscountAuth(): Promise<string[]> {
    const client = getSupabaseClient()
    const { data, error } = await client
      .from('sucursal_config')
      .select('sucursal, descuento_requiere_autorizacion')

    if (error) {
      throw mapSupabaseError(error, 'No se pudo cargar la configuración de descuentos.')
    }

    const parsed = z.array(branchDiscountRowSchema).safeParse(data ?? [])
    if (!parsed.success) {
      throw mapSupabaseError(
        parsed.error,
        'La configuración de descuentos no tiene el formato esperado.',
      )
    }

    return parsed.data
      .filter((row) => row.descuento_requiere_autorizacion === true)
      .map((row) => row.sucursal)
  },

  async setBranchDiscountAuth(branchName: string, value: boolean): Promise<void> {
    const client = getSupabaseClient()
    const { error } = await client.rpc('set_branch_discount_auth', {
      p_sucursal: branchName,
      p_value: value,
    })

    if (error) {
      throw mapSupabaseError(error, 'No se pudo actualizar la política de descuentos.')
    }
  },
}
