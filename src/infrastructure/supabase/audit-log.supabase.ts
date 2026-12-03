import type { AuditLogsRepository, CreateAuditLogInput } from '@/domain'
import { getSupabaseClient } from './client'
import type { Json } from './database.types'
import { mapSupabaseError } from './error-mapper'

/** Implementación Supabase de `AuditLogsRepository` (≈ `AuditLogRemoteDataSourceImpl` en Flutter). */
export const supabaseAuditLogsRepository: AuditLogsRepository = {
  async log({ action, entity, entityId, userEmail, detail }: CreateAuditLogInput): Promise<void> {
    const client = getSupabaseClient()
    const { error } = await client.from('audit_logs').insert({
      action,
      entity,
      entity_id: entityId,
      user_email: userEmail,
      // `detail` es un objeto JSON plano enviado al registro de auditoría.
      detail: detail as Json,
    })

    if (error) {
      throw mapSupabaseError(error, 'No se pudo registrar el evento en auditoría.')
    }
  },
}
