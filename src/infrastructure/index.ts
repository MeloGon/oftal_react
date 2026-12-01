import type {
  AuthRepository,
  BranchesRepository,
  DashboardRepository,
  PatientsRepository,
  ReviewsRepository,
} from '@/domain'
import { supabaseAuthRepository } from './supabase/auth.supabase'
import { supabaseBranchesRepository } from './supabase/branches.supabase'
import { supabaseDashboardRepository } from './supabase/dashboard.supabase'
import { supabasePatientsRepository } from './supabase/patients.supabase'
import { supabaseReviewsRepository } from './supabase/reviews.supabase'

export interface Repositories {
  readonly auth: AuthRepository
  readonly branches: BranchesRepository
  readonly dashboard: DashboardRepository
  readonly patients: PatientsRepository
  readonly reviews: ReviewsRepository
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
  patients: supabasePatientsRepository,
  reviews: supabaseReviewsRepository,
}
