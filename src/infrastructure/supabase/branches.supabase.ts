import { FunctionsHttpError } from '@supabase/supabase-js'
import {
  AppException,
  type Branch,
  type BranchesRepository,
  type CreateBranchInput,
  type CreateCompanyInput,
  type UpdateBranchInput,
} from '@/domain'
import { getSupabaseClient } from './client'
import { mapSupabaseError } from './error-mapper'
import { mapBranchRowToDomain } from './mappers/branch.mapper'

async function extractFunctionError(error: unknown, fallback: string): Promise<string> {
  if (error instanceof FunctionsHttpError) {
    try {
      const response = error.context as Response | undefined
      if (response && typeof response.json === 'function') {
        const body: unknown = await response.json()
        if (
          typeof body === 'object' &&
          body !== null &&
          'error' in body &&
          typeof (body as { error: unknown }).error === 'string'
        ) {
          return (body as { error: string }).error
        }
      }
    } catch {
      // Fallback si el body no es JSON.
    }
  }
  return mapSupabaseError(error, fallback).message
}

/**
 * Implementación Supabase de `BranchesRepository` (≈ `BranchesRemoteDataSource` en Flutter).
 * RLS en Postgres limita la lista a la organización del usuario; megadmin ve todas.
 */
export const supabaseBranchesRepository: BranchesRepository = {
  async list(): Promise<Branch[]> {
    const client = getSupabaseClient()
    const { data, error } = await client
      .from('sucursales')
      .select('id, nombre, activa, organizacion_id, organizaciones(nombre)')
      .order('nombre', { ascending: true })

    if (error) {
      throw mapSupabaseError(error, 'No se pudieron cargar las sucursales.')
    }

    return (data ?? []).map((row) => mapBranchRowToDomain(row))
  },

  async create(input: CreateBranchInput): Promise<void> {
    const client = getSupabaseClient()
    const { error } = await client.rpc('crear_sucursal', {
      p_nombre: input.name,
      p_organizacion: input.companyId ?? null,
    })

    if (error) {
      throw mapSupabaseError(error, 'No se pudo crear la sucursal.')
    }
  },

  async update(input: UpdateBranchInput): Promise<void> {
    const client = getSupabaseClient()
    const { error } = await client.rpc('editar_sucursal', {
      p_id: input.id,
      p_nombre: input.name ?? null,
      p_activa: input.active ?? null,
    })

    if (error) {
      throw mapSupabaseError(error, 'No se pudo actualizar la sucursal.')
    }
  },

  async createCompany(input: CreateCompanyInput): Promise<void> {
    const client = getSupabaseClient()
    const { data, error } = await client.functions.invoke('megadmin-users', {
      body: {
        action: 'create_organization',
        nombre: input.name,
        sucursal: input.branch,
        adminNombre: input.adminName,
        adminEmail: input.adminEmail,
        adminPassword: input.adminPassword,
      },
    })

    if (error) {
      const message = await extractFunctionError(error, 'No se pudo crear la empresa.')
      throw new AppException({ kind: 'server', message, cause: error })
    }

    if (
      typeof data === 'object' &&
      data !== null &&
      'error' in data &&
      typeof data.error === 'string'
    ) {
      throw new AppException({ kind: 'server', message: data.error })
    }
  },
}
