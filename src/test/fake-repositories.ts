import type {
  AdminSettingsRepository,
  AppConfigRepository,
  AuditLogsRepository,
  AuthRepository,
  BranchesRepository,
  DashboardRepository,
  DashboardSummary,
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
import type { Repositories } from '@/infrastructure'

export const emptyDashboardSummary: DashboardSummary = {
  scope: 'mine',
  branch: 'Sucursal Matriz',
  today: '2026-11-30',
  period: 'today',
  mySales: { total: 0, previousTotal: 0, series: [], count: 0 },
  income: null,
  receivable: 0,
  patients: 0,
  collectionsTotal: 0,
  collectionsCount: 0,
  buckets: [],
  topDebts: [],
  lowStockCount: 0,
  outOfStockCount: 0,
  lowStock: [],
  topBrands: [],
  topModels: [],
  sellerRanking: null,
  salesByDay: [],
  paymentMethods: null,
  expensesMonth: null,
  recentSales: [],
}

const defaultAuthRepo: AuthRepository = {
  async signIn() {
    throw new Error('No implementado en test')
  },
  async signOut() {
    return undefined
  },
  async getCurrentSession() {
    return null
  },
  onSessionChange() {
    return () => undefined
  },
  async getProfile() {
    throw new Error('No implementado en test')
  },
  async verifyCredentials() {
    return false
  },
}

const defaultBranchesRepo: BranchesRepository = {
  async list() {
    return []
  },
  async create() {
    return undefined
  },
  async update() {
    return undefined
  },
  async createCompany() {
    return undefined
  },
}

const defaultExpensesRepo: ExpensesRepository = {
  async searchTable() {
    return { items: [], total: 0 }
  },
  async create() {
    return undefined
  },
  async update() {
    return undefined
  },
  async delete() {
    return undefined
  },
  async listCategories() {
    return []
  },
  async createCategory() {
    return undefined
  },
  async deleteCategory() {
    return undefined
  },
}

const defaultModulePermissionsRepo: ModulePermissionsRepository = {
  async listOrganizations() {
    return []
  },
  async listOverrides() {
    return []
  },
  async setPermission() {
    return undefined
  },
  async resetOrganization() {
    return undefined
  },
}

const defaultDashboardRepo: DashboardRepository = {
  async getSummary() {
    return emptyDashboardSummary
  },
  async getActivity() {
    return []
  },
}

const defaultPatientsRepo: PatientsRepository = {
  async searchTable() {
    return { items: [], total: 0 }
  },
  async getById() {
    return null
  },
  async create() {
    return undefined
  },
  async update() {
    return undefined
  },
  async resolveLifecycle() {
    return { tier: 'none', reviewCount: 0, saleCount: 0 }
  },
  async applyLifecycle() {
    return 'deleted'
  },
  async restore() {
    return undefined
  },
  async getSales() {
    return { items: [], total: 0 }
  },
  async getPayments() {
    return []
  },
}

const defaultReviewsRepo: ReviewsRepository = {
  async listByPatient() {
    return []
  },
  async create() {
    return undefined
  },
  async update() {
    return undefined
  },
  async delete() {
    return undefined
  },
}

const defaultAdminSettingsRepo: AdminSettingsRepository = {
  async listFeatures() {
    return []
  },
  async setFeature() {
    return undefined
  },
  async listTeamVendors() {
    return []
  },
  async setVendorChangeDate() {
    return undefined
  },
  async listBranchesRequiringDiscountAuth() {
    return []
  },
  async setBranchDiscountAuth() {
    return undefined
  },
}

const defaultUsersAdminRepo: UsersAdminRepository = {
  async list() {
    return []
  },
  async create() {
    return undefined
  },
  async update() {
    return undefined
  },
  async setActive() {
    return undefined
  },
  async resetPassword() {
    return undefined
  },
}

const defaultAuditLogsRepo: AuditLogsRepository = {
  async log() {
    return undefined
  },
  async search() {
    return { items: [], total: 0 }
  },
  async getStats() {
    return { total: 0, oldest: null, pendingCleanup: 0 }
  },
}

const defaultAppConfigRepo: AppConfigRepository = {
  async getAll() {
    return {}
  },
}

const defaultReportsRepo: ReportsRepository = {
  async getPaymentsReport() {
    return { payments: [], expenses: [] }
  },
  async getSalesBySellerSummary() {
    return []
  },
  async getSalesBySellerDetail() {
    return { sales: [], totalCount: 0, total: 0, paidAmount: 0, balanceDue: 0 }
  },
}

const defaultPaymentsRepo: PaymentsRepository = {
  async listBySale() {
    return []
  },
  async registerPayment() {
    return undefined
  },
}

const defaultSalesRepo: SalesRepository = {
  async create() {
    throw new Error('No implementado en test')
  },
  async listSellers() {
    return []
  },
  async getBranchesRequiringDiscountAuth() {
    return []
  },
  async authorizeDiscount() {
    return undefined
  },
  async searchTable() {
    return { items: [], total: 0 }
  },
  async countByStatus() {
    return { all: 0, balance: 0, paid: 0 }
  },
  async listSaleSellers() {
    return []
  },
  async getDetails() {
    return []
  },
  async updateDate() {
    return undefined
  },
  async delete() {
    return undefined
  },
}

const defaultMountsRepo: MountsRepository = {
  async searchForSale() {
    return { items: [], total: 0 }
  },
  async listInventory() {
    return { items: [], total: 0 }
  },
  async countByStock() {
    return { all: 0, low: 0, out: 0 }
  },
  async create(input) {
    return { id: 'mount-new', ...input }
  },
  async update() {
    return undefined
  },
  async remove() {
    return 'deleted'
  },
}

const defaultResinsRepo: ResinsRepository = {
  async searchForSale() {
    return { items: [], total: 0 }
  },
  async listInventory() {
    return { items: [], total: 0 }
  },
  async countByStock() {
    return { all: 0, low: 0, out: 0 }
  },
  async create(input) {
    return { id: 'resin-new', ...input }
  },
  async update() {
    return undefined
  },
  async remove() {
    return 'deleted'
  },
}

const defaultSellersRepo: SellersRepository = {
  async list() {
    return []
  },
  async create() {
    return undefined
  },
  async update() {
    return undefined
  },
}

/** Fábrica de repositorios falsos para tests: permite sobrescribir solo los relevantes al caso. */
export function createFakeRepositories(overrides: Partial<Repositories> = {}): Repositories {
  return {
    adminSettings: overrides.adminSettings ?? defaultAdminSettingsRepo,
    appConfig: overrides.appConfig ?? defaultAppConfigRepo,
    auditLogs: overrides.auditLogs ?? defaultAuditLogsRepo,
    auth: overrides.auth ?? defaultAuthRepo,
    branches: overrides.branches ?? defaultBranchesRepo,
    dashboard: overrides.dashboard ?? defaultDashboardRepo,
    expenses: overrides.expenses ?? defaultExpensesRepo,
    modulePermissions: overrides.modulePermissions ?? defaultModulePermissionsRepo,
    patients: overrides.patients ?? defaultPatientsRepo,
    payments: overrides.payments ?? defaultPaymentsRepo,
    reports: overrides.reports ?? defaultReportsRepo,
    reviews: overrides.reviews ?? defaultReviewsRepo,
    sales: overrides.sales ?? defaultSalesRepo,
    sellers: overrides.sellers ?? defaultSellersRepo,
    mounts: overrides.mounts ?? defaultMountsRepo,
    resins: overrides.resins ?? defaultResinsRepo,
    usersAdmin: overrides.usersAdmin ?? defaultUsersAdminRepo,
  }
}
