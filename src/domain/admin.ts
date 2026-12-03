import type { UserRole } from './roles'

export interface AppFeature {
  readonly key: string
  readonly value: boolean
  readonly description: string
}

export interface TeamVendor {
  readonly id: string
  readonly name: string
  readonly branchName: string
  readonly canChangeDate: boolean
}

export interface AuditLogStats {
  readonly total: number
  readonly oldest: Date | null
  readonly pendingCleanup: number
}

export interface AuditLogSearchFilters {
  readonly query?: string
  readonly page: number
  readonly pageSize: number
}

export interface ManagedUser {
  readonly id: string
  readonly name: string
  readonly email: string
  readonly branchName: string
  readonly role: UserRole
  readonly lastSignInAt: Date | null
  readonly active: boolean
}

export interface CreateManagedUserInput {
  readonly name: string
  readonly email: string
  readonly password: string
  readonly branchName: string
  readonly role: UserRole
}

export interface UpdateManagedUserInput {
  readonly userId: string
  readonly name: string
  readonly branchName: string
  readonly role: UserRole
}

/** Contrato de funcionalidades, descuentos por sucursal y permisos de vendedores. */
export interface AdminSettingsRepository {
  listFeatures(): Promise<AppFeature[]>
  setFeature(key: string, value: boolean): Promise<void>
  listTeamVendors(): Promise<TeamVendor[]>
  setVendorChangeDate(vendorId: string, value: boolean): Promise<void>
  listBranchesRequiringDiscountAuth(): Promise<string[]>
  setBranchDiscountAuth(branchName: string, value: boolean): Promise<void>
}

/** Contrato de gestión de usuarios (megadmin, respaldado por Edge Function `megadmin-users`). */
export interface UsersAdminRepository {
  list(): Promise<ManagedUser[]>
  create(input: CreateManagedUserInput): Promise<void>
  update(input: UpdateManagedUserInput): Promise<void>
  setActive(userId: string, active: boolean): Promise<void>
  resetPassword(userId: string, newPassword: string): Promise<void>
}
