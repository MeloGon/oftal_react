import { z } from 'zod'
import type {
  CreateSellerInput,
  ManagedSeller,
  SellersRepository,
  UpdateSellerInput,
} from '@/domain'
import { getSupabaseClient } from './client'
import { mapSupabaseError } from './error-mapper'

const organizationRefSchema = z.object({
  nombre: z.string(),
})

const managedSellerRowSchema = z.object({
  id: z.coerce.number().int(),
  nombre: z.string().nullable().optional(),
  activo: z.boolean().nullable().optional(),
  organizacion_id: z.string().nullable().optional(),
  organizaciones: z
    .union([organizationRefSchema, z.array(organizationRefSchema)])
    .nullable()
    .optional(),
})

function extractCompanyName(
  organizaciones: z.infer<typeof managedSellerRowSchema>['organizaciones'],
): string {
  if (!organizaciones) return ''
  if (Array.isArray(organizaciones)) {
    return organizaciones[0]?.nombre ?? ''
  }
  return organizaciones.nombre
}

/**
 * Implementación Supabase de `SellersRepository`.
 * - Lectura sobre `public.vendedores` protegida por RLS de organización.
 * - Escritura por RPCs `crear_vendedor` y `editar_vendedor` que validan permiso `sellers` y auditan.
 */
export const supabaseSellersRepository: SellersRepository = {
  async list(): Promise<ManagedSeller[]> {
    const client = getSupabaseClient()
    const { data, error } = await client
      .from('vendedores')
      .select('id, nombre, activo, organizacion_id, organizaciones(nombre)')
      .order('nombre', { ascending: true })

    if (error) {
      throw mapSupabaseError(error, 'No se pudieron cargar los vendedores.')
    }

    const parsed = z.array(managedSellerRowSchema).safeParse(data ?? [])
    if (!parsed.success) {
      throw mapSupabaseError(parsed.error, 'La lista de vendedores no tiene el formato esperado.')
    }

    return parsed.data.map((row) => ({
      id: row.id,
      name: row.nombre ?? '',
      active: row.activo ?? true,
      companyId: row.organizacion_id ?? '',
      companyName: extractCompanyName(row.organizaciones),
    }))
  },

  async create(input: CreateSellerInput): Promise<void> {
    const client = getSupabaseClient()
    const { error } = await client.rpc('crear_vendedor', {
      p_nombre: input.name,
      p_organizacion: input.companyId ?? null,
    })

    if (error) {
      throw mapSupabaseError(error, 'No se pudo crear el vendedor.')
    }
  },

  async update(input: UpdateSellerInput): Promise<void> {
    const client = getSupabaseClient()
    const { error } = await client.rpc('editar_vendedor', {
      p_id: input.id,
      p_nombre: input.name ?? null,
      p_activo: input.active ?? null,
    })

    if (error) {
      throw mapSupabaseError(error, 'No se pudo actualizar el vendedor.')
    }
  },
}
