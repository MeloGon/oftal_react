import type {
  AdminSettingsRepository,
  AppConfigRepository,
  AuditLogsRepository,
  AuthRepository,
  BranchesRepository,
  DashboardRepository,
  ExpensesRepository,
  ModulePermissionsRepository,
  MountsRepository,
  PatientsRepository,
  PaymentsRepository,
  ReportsRepository,
  ResinsRepository,
  ReviewsRepository,
  SalesRepository,
  SellersRepository,
  UsersAdminRepository,
} from '@/domain'
import { supabaseAdminSettingsRepository } from './supabase/admin-settings.supabase'
import { supabaseAppConfigRepository } from './supabase/app-config.supabase'
import { supabaseAuditLogsRepository } from './supabase/audit-log.supabase'
import { supabaseAuthRepository } from './supabase/auth.supabase'
import { supabaseBranchesRepository } from './supabase/branches.supabase'
import { supabaseDashboardRepository } from './supabase/dashboard.supabase'
import { supabaseExpensesRepository } from './supabase/expenses.supabase'
import { supabaseMountsRepository, supabaseResinsRepository } from './supabase/inventory.supabase'
import { supabaseModulePermissionsRepository } from './supabase/module-permissions.supabase'
import { supabasePatientsRepository } from './supabase/patients.supabase'
import { supabasePaymentsRepository } from './supabase/payments.supabase'
import { supabaseReportsRepository } from './supabase/reports.supabase'
import { supabaseReviewsRepository } from './supabase/reviews.supabase'
import { supabaseSalesRepository } from './supabase/sales.supabase'
import { supabaseSellersRepository } from './supabase/sellers.supabase'
import { supabaseUsersAdminRepository } from './supabase/users-admin.supabase'

export interface Repositories {
  readonly adminSettings: AdminSettingsRepository
  readonly appConfig: AppConfigRepository
  readonly auditLogs: AuditLogsRepository
  readonly auth: AuthRepository
  readonly branches: BranchesRepository
  readonly dashboard: DashboardRepository
  readonly expenses: ExpensesRepository
  readonly modulePermissions: ModulePermissionsRepository
  readonly patients: PatientsRepository
  readonly payments: PaymentsRepository
  readonly reports: ReportsRepository
  readonly reviews: ReviewsRepository
  readonly sales: SalesRepository
  readonly sellers: SellersRepository
  readonly mounts: MountsRepository
  readonly resins: ResinsRepository
  readonly usersAdmin: UsersAdminRepository
}

/**
 * Punto único de composición de implementaciones (≈ `infrastructure_providers.dart` en Flutter).
 * El día que reemplacemos Supabase por un backend propio, cambiamos las implementaciones aquí
 * y ninguna feature, store ni componente necesita enterarse.
 */
export const repositories: Repositories = {
  adminSettings: supabaseAdminSettingsRepository,
  appConfig: supabaseAppConfigRepository,
  auditLogs: supabaseAuditLogsRepository,
  auth: supabaseAuthRepository,
  branches: supabaseBranchesRepository,
  dashboard: supabaseDashboardRepository,
  expenses: supabaseExpensesRepository,
  modulePermissions: supabaseModulePermissionsRepository,
  patients: supabasePatientsRepository,
  payments: supabasePaymentsRepository,
  reports: supabaseReportsRepository,
  reviews: supabaseReviewsRepository,
  sales: supabaseSalesRepository,
  sellers: supabaseSellersRepository,
  mounts: supabaseMountsRepository,
  resins: supabaseResinsRepository,
  usersAdmin: supabaseUsersAdminRepository,
}
