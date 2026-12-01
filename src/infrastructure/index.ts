import type { AuthRepository, BranchesRepository, DashboardRepository } from '@/domain'
import { supabaseAuthRepository } from './supabase/auth.supabase'
import { supabaseBranchesRepository } from './supabase/branches.supabase'
import { supabaseDashboardRepository } from './supabase/dashboard.supabase'

export interface Repositories {
  readonly auth: AuthRepository
  readonly branches: BranchesRepository
  readonly dashboard: DashboardRepository
}

/**
 * Punto único de composición de implementaciones (≈ `infrastructure_providers.dart` en Flutter).
 * El día que reemplacemos Supabase por un backend propio, cambiamos las implementaciones aquí
 * y ninguna feature, store ni componente necesita enterarse.
 */
export const repositories: Repositories = {
  auth: supabaseAuthRepository,
  branches: supabaseBranchesRepository,
  dashboard: supabaseDashboardRepository,
}
