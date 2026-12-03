import { FunctionsHttpError } from '@supabase/supabase-js'
import { z } from 'zod'
import {
  AppException,
  isUserRole,
  type CreateManagedUserInput,
  type ManagedUser,
  type UpdateManagedUserInput,
  type UsersAdminRepository,
} from '@/domain'
import { getSupabaseClient } from './client'
import { mapSupabaseError } from './error-mapper'

const managedUserRowSchema = z.object({
  id: z.string().min(1),
  nombre: z.string().nullable().optional(),
  email: z.string().nullable().optional(),
  sucursal: z.string().nullable().optional(),
  rol: z.string().nullable().optional(),
  last_sign_in_at: z.string().nullable().optional(),
  active: z.boolean().nullable().optional(),
})

const listUsersResponseSchema = z.object({
  users: z.array(managedUserRowSchema).optional().default([]),
})

async function extractFunctionErrorMessage(error: unknown, fallback: string): Promise<string> {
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

async function invokeMegadminUsers(
  body: Record<string, unknown>,
  fallbackMessage: string,
): Promise<unknown> {
  const client = getSupabaseClient()
  const { data, error } = await client.functions.invoke('megadmin-users', { body })

  if (error) {
    const message = await extractFunctionErrorMessage(error, fallbackMessage)
    throw new AppException({ kind: 'server', message, cause: error })
  }

  if (
    typeof data === 'object' &&
    data !== null &&
    'error' in data &&
    typeof (data as { error: unknown }).error === 'string'
  ) {
    throw new AppException({ kind: 'server', message: (data as { error: string }).error })
  }

  return data
}

/**
 * Implementación Supabase de `UsersAdminRepository` (≈ `UsersRemoteDataSource` en Flutter).
 * Todas las operaciones pasan por la Edge Function `megadmin-users` (con service_role en el servidor).
 */
export const supabaseUsersAdminRepository: UsersAdminRepository = {
  async list(): Promise<ManagedUser[]> {
    const data = await invokeMegadminUsers(
      { action: 'list' },
      'No se pudieron cargar los usuarios.',
    )
    const parsed = listUsersResponseSchema.safeParse(data)
    if (!parsed.success) {
      throw mapSupabaseError(parsed.error, 'La lista de usuarios no tiene el formato esperado.')
    }

    return parsed.data.users.map((row) => {
      const rawRole = row.rol ?? 'vendedor'
      const lastSignIn = row.last_sign_in_at ? new Date(row.last_sign_in_at) : null
      return {
        id: row.id,
        name: row.nombre ?? '',
        email: row.email ?? '',
        branchName: row.sucursal ?? '',
        role: isUserRole(rawRole) ? rawRole : 'vendedor',
        lastSignInAt: lastSignIn && !Number.isNaN(lastSignIn.getTime()) ? lastSignIn : null,
        active: row.active ?? true,
      }
    })
  },

  async create(input: CreateManagedUserInput): Promise<void> {
    await invokeMegadminUsers(
      {
        action: 'create',
        nombre: input.name,
        email: input.email,
        password: input.password,
        sucursal: input.branchName,
        rol: input.role,
      },
      'No se pudo crear el usuario.',
    )
  },

  async update(input: UpdateManagedUserInput): Promise<void> {
    await invokeMegadminUsers(
      {
        action: 'update',
        userId: input.userId,
        nombre: input.name,
        sucursal: input.branchName,
        rol: input.role,
      },
      'No se pudo actualizar el usuario.',
    )
  },

  async setActive(userId: string, active: boolean): Promise<void> {
    await invokeMegadminUsers(
      { action: 'set_active', userId, active },
      'No se pudo cambiar el estado del usuario.',
    )
  },

  async resetPassword(userId: string, newPassword: string): Promise<void> {
    await invokeMegadminUsers(
      { action: 'reset_password', userId, newPassword },
      'No se pudo restablecer la contraseña.',
    )
  },
}
