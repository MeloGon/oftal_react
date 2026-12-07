import { z } from 'zod'
import {
  APP_MODULES,
  CONFIGURABLE_ROLES,
  type ModulePermissionOverride,
  type ModulePermissionsRepository,
  type OrganizationSummary,
  type SetRoleModulePermissionInput,
} from '@/domain'
import { getSupabaseClient } from './client'
import { mapSupabaseError } from './error-mapper'

const organizationRowSchema = z.object({
  id: z.string().min(1),
  nombre: z.string(),
})

const modulePermissionRowSchema = z.object({
  organizacion_id: z.string().min(1),
  rol: z.enum(CONFIGURABLE_ROLES),
  modulo: z.enum(APP_MODULES),
  habilitado: z.boolean(),
})

/**
 * Implementación Supabase de `ModulePermissionsRepository`.
 * - Lectura directa sobre `organizaciones` y `rol_modulo_permisos` protegidas por RLS.
 * - Escritura exclusivamente por RPCs `SECURITY DEFINER` que exigen `megadmin` y auditan cambios.
 */
export const supabaseModulePermissionsRepository: ModulePermissionsRepository = {
  async listOrganizations(): Promise<OrganizationSummary[]> {
    const client = getSupabaseClient()
    const { data, error } = await client
      .from('organizaciones')
      .select('id, nombre')
      .order('nombre', { ascending: true })

    if (error) {
      throw mapSupabaseError(error, 'No se pudieron cargar las empresas.')
    }

    const parsed = z.array(organizationRowSchema).safeParse(data ?? [])
    if (!parsed.success) {
      throw mapSupabaseError(parsed.error, 'La lista de empresas no tiene el formato esperado.')
    }

    return parsed.data.map((row) => ({
      id: row.id,
      name: row.nombre,
    }))
  },

  async listOverrides(organizationId?: string): Promise<ModulePermissionOverride[]> {
    const client = getSupabaseClient()
    let query = client
      .from('rol_modulo_permisos')
      .select('organizacion_id, rol, modulo, habilitado')

    if (organizationId) {
      query = query.eq('organizacion_id', organizationId)
    }

    const { data, error } = await query

    if (error) {
      throw mapSupabaseError(error, 'No se pudieron cargar los permisos de módulos.')
    }

    // Filtramos con zod por fila para que un módulo futuro en BD no rompa versiones anteriores del front.
    const rawRows = Array.isArray(data) ? data : []
    const overrides: ModulePermissionOverride[] = []
    for (const rawRow of rawRows) {
      const parsed = modulePermissionRowSchema.safeParse(rawRow)
      if (parsed.success) {
        overrides.push({
          organizationId: parsed.data.organizacion_id,
          role: parsed.data.rol,
          module: parsed.data.modulo,
          enabled: parsed.data.habilitado,
        })
      }
    }

    return overrides
  },

  async setPermission(input: SetRoleModulePermissionInput): Promise<void> {
    const client = getSupabaseClient()
    const { error } = await client.rpc('set_role_module_permission', {
      p_organizacion_id: input.organizationId,
      p_rol: input.role,
      p_modulo: input.module,
      p_habilitado: input.enabled,
    })

    if (error) {
      throw mapSupabaseError(error, 'No se pudo actualizar el permiso del módulo.')
    }
  },

  async resetOrganization(organizationId: string): Promise<void> {
    const client = getSupabaseClient()
    const { error } = await client.rpc('reset_role_module_permissions', {
      p_organizacion_id: organizationId,
    })

    if (error) {
      throw mapSupabaseError(error, 'No se pudieron restablecer los permisos por defecto.')
    }
  },
}
