// Constantes de rutas (≈ `RouterName` en `oftal_web/lib/router/router_name.dart`).
// Se conservan exactamente las mismas URLs que la app Flutter.
export const ROUTES = {
  splash: '/',
  login: '/auth/login',
  dashboard: '/dashboard',
  searchPatient: '/dashboard/search-patient',
  patientDetail: (id: string) => `/dashboard/search-patient/${encodeURIComponent(id)}`,
  sell: '/dashboard/sell',
  salesHistory: '/dashboard/sales-history',
  expenses: '/dashboard/expenses',
  settings: '/dashboard/settings',
  appearance: '/dashboard/settings/appearance',
  resins: '/dashboard/settings/resins',
  mounts: '/dashboard/settings/mounts',
  paymentsReport: '/dashboard/settings/payments-report',
  salesBySeller: '/dashboard/settings/sales-by-seller',
  sellerSales: (name: string) => `/dashboard/settings/sales-by-seller/${encodeURIComponent(name)}`,
  features: '/dashboard/settings/features',
  sellers: '/dashboard/settings/sellers',
  branches: '/dashboard/settings/branches',
  auditLogs: '/dashboard/settings/audit-logs',
  organizations: '/dashboard/settings/organizations',
  organizationDetail: (orgId: string) =>
    `/dashboard/settings/organizations/${encodeURIComponent(orgId)}`,
  usersManagement: '/dashboard/settings/users-management',
  rolePermissions: '/dashboard/settings/role-permissions',
} as const
