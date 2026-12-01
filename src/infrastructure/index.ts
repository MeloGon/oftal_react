import type {
  AuthRepository,
  BranchesRepository,
  DashboardRepository,
  MountsRepository,
  PatientsRepository,
  ResinsRepository,
  ReviewsRepository,
  SalesRepository,
} from '@/domain'
import { supabaseAuthRepository } from './supabase/auth.supabase'
import { supabaseBranchesRepository } from './supabase/branches.supabase'
import { supabaseDashboardRepository } from './supabase/dashboard.supabase'
import { supabaseMountsRepository, supabaseResinsRepository } from './supabase/inventory.supabase'
import { supabasePatientsRepository } from './supabase/patients.supabase'
import { supabaseReviewsRepository } from './supabase/reviews.supabase'
import { supabaseSalesRepository } from './supabase/sales.supabase'

export interface Repositories {
  readonly auth: AuthRepository
  readonly branches: BranchesRepository
  readonly dashboard: DashboardRepository
  readonly patients: PatientsRepository
  readonly reviews: ReviewsRepository
  readonly sales: SalesRepository
  readonly mounts: MountsRepository
  readonly resins: ResinsRepository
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
  sales: supabaseSalesRepository,
  mounts: supabaseMountsRepository,
  resins: supabaseResinsRepository,
}
