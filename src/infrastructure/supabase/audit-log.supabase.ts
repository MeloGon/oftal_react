import { z } from 'zod'
import type {
  AuditLog,
  AuditLogSearchFilters,
  AuditLogsRepository,
  AuditLogStats,
  CreateAuditLogInput,
  PaginatedResult,
} from '@/domain'
import { escapeLikeInOr } from '@/lib/escape-like'
import { getSupabaseClient } from './client'
import type { Json } from './database.types'
import { mapSupabaseError } from './error-mapper'

const auditLogRowSchema = z.object({
  id: z.union([z.string(), z.number()]).transform((v) => String(v)),
  action: z.string().nullable().optional(),
  entity: z.string().nullable().optional(),
  entity_id: z.union([z.string(), z.number(), z.null()]).optional(),
  user_email: z.string().nullable().optional(),
  detail: z.unknown().optional(),
  created_at: z.string().nullable().optional(),
})

const auditStatsRowSchema = z.object({
  total: z.coerce.number().catch(0),
  oldest: z.string().nullable().optional(),
  pending_cleanup: z.coerce.number().catch(0),
})

function normalizeDetail(raw: unknown): Record<string, unknown> {
  if (typeof raw === 'object' && raw !== null && !Array.isArray(raw)) {
    return raw as Record<string, unknown>
  }
  return {}
}

function parseDateSafe(raw: string | null | undefined): Date | null {
  if (!raw) return null
  const date = new Date(raw)
  return Number.isNaN(date.getTime()) ? null : date
}

/** Implementación Supabase de `AuditLogsRepository` (≈ `AuditLogRemoteDataSourceImpl` + `SettingsRemoteDataSource`). */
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

  async search({
    query = '',
    page,
    pageSize,
  }: AuditLogSearchFilters): Promise<PaginatedResult<AuditLog>> {
    const client = getSupabaseClient()
    let q = client
      .from('audit_logs')
      .select('id, action, entity, entity_id, user_email, detail, created_at', { count: 'exact' })

    const text = query.trim()
    if (text.length > 0) {
      const escaped = escapeLikeInOr(text)
      q = q.or(
        `action.ilike.%${escaped}%,entity.ilike.%${escaped}%,entity_id.ilike.%${escaped}%,user_email.ilike.%${escaped}%`,
      )
    }

    const from = Math.max(0, (page - 1) * pageSize)
    const { data, count, error } = await q
      .order('created_at', { ascending: false })
      .range(from, from + pageSize - 1)

    if (error) {
      throw mapSupabaseError(error, 'No se pudieron cargar los registros de auditoría.')
    }

    const parsed = z.array(auditLogRowSchema).safeParse(data ?? [])
    if (!parsed.success) {
      throw mapSupabaseError(
        parsed.error,
        'Los registros de auditoría no tienen el formato esperado.',
      )
    }

    const items: AuditLog[] = parsed.data.map((row) => ({
      id: row.id,
      action: row.action ?? '',
      entity: row.entity ?? '',
      entityId: row.entity_id === null || row.entity_id === undefined ? '' : String(row.entity_id),
      userEmail: row.user_email ?? '',
      detail: normalizeDetail(row.detail),
      createdAt: parseDateSafe(row.created_at) ?? new Date(0),
    }))

    return {
      items,
      total: count ?? 0,
    }
  },

  async getStats(): Promise<AuditLogStats> {
    const client = getSupabaseClient()
    const { data, error } = await client.rpc('audit_logs_stats')

    if (error) {
      throw mapSupabaseError(error, 'No se pudieron cargar las estadísticas de auditoría.')
    }

    const rawRow = Array.isArray(data) ? data[0] : data
    if (!rawRow || typeof rawRow !== 'object') {
      return { total: 0, oldest: null, pendingCleanup: 0 }
    }

    const parsed = auditStatsRowSchema.safeParse(rawRow)
    if (!parsed.success) {
      return { total: 0, oldest: null, pendingCleanup: 0 }
    }

    return {
      total: Math.trunc(parsed.data.total),
      oldest: parseDateSafe(parsed.data.oldest),
      pendingCleanup: Math.trunc(parsed.data.pending_cleanup),
    }
  },
}
