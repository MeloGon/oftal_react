import type {
  ActivityEntry,
  DashboardRepository,
  DashboardSummary,
  DashboardSummaryParams,
} from '@/domain'
import { getSupabaseClient } from './client'
import { mapSupabaseError } from './error-mapper'
import {
  mapDashboardActivityToDomain,
  mapDashboardSummaryToDomain,
} from './mappers/dashboard.mapper'

// Zona horaria de la empresa (≈ `CompanyConfig.timeZone` en `oftal_web`).
const COMPANY_TIMEZONE = 'America/Lima'

/**
 * Implementación Supabase de `DashboardRepository` (≈ `DashboardRemoteDataSourceImpl`).
 * Llama a las RPC `dashboard_summary` y `dashboard_activity`; el rol y la sucursal
 * los resuelve el servidor a partir de la sesión autenticada.
 */
export const supabaseDashboardRepository: DashboardRepository = {
  async getSummary({ branch, period }: DashboardSummaryParams): Promise<DashboardSummary> {
    const client = getSupabaseClient()
    const { data, error } = await client.rpc('dashboard_summary', {
      p_branch: branch,
      p_tz: COMPANY_TIMEZONE,
      p_period: period,
    })

    if (error) {
      throw mapSupabaseError(error, 'No se pudo cargar el resumen del dashboard.')
    }

    return mapDashboardSummaryToDomain(data)
  },

  async getActivity(limit = 8): Promise<ActivityEntry[]> {
    const client = getSupabaseClient()
    const { data, error } = await client.rpc('dashboard_activity', {
      p_limit: limit,
    })

    if (error) {
      throw mapSupabaseError(error, 'No se pudo cargar la actividad reciente.')
    }

    return mapDashboardActivityToDomain(data)
  },
}
