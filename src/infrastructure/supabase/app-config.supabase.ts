import { z } from 'zod'
import type { AppConfigRepository } from '@/domain'
import { getSupabaseClient } from './client'
import { mapSupabaseError } from './error-mapper'

const appConfigRowSchema = z.object({
  key: z.string(),
  value: z.unknown(),
})

/**
 * Implementación Supabase de `AppConfigRepository` (≈ `AppConfigRemoteDataSourceImpl` en Flutter).
 */
export const supabaseAppConfigRepository: AppConfigRepository = {
  async getAll(): Promise<Record<string, string>> {
    const client = getSupabaseClient()
    const { data, error } = await client.from('app_config').select('key, value')

    if (error) {
      throw mapSupabaseError(error, 'No se pudo cargar la configuración de funcionalidades.')
    }

    const parsed = z.array(appConfigRowSchema).safeParse(data ?? [])
    if (!parsed.success) {
      throw mapSupabaseError(
        parsed.error,
        'La configuración recibida no tiene el formato esperado.',
      )
    }

    const result: Record<string, string> = {}
    for (const row of parsed.data) {
      if (typeof row.value === 'string') {
        result[row.key] = row.value
      } else if (typeof row.value === 'boolean' || typeof row.value === 'number') {
        result[row.key] = String(row.value)
      }
    }
    return result
  },
}
