import { hasRole, type UserRole } from './roles'

// Roles cuyos permisos de módulos puede personalizar `megadmin` por empresa.
// `megadmin` conserva siempre acceso total para evitar quedar bloqueado fuera del panel.
export const CONFIGURABLE_ROLES = ['vendedor', 'supervisor', 'admin'] as const

export type ConfigurableRole = (typeof CONFIGURABLE_ROLES)[number]

/** Claves estables de módulos configurables (coinciden con el CHECK de `rol_modulo_permisos`). */
export const APP_MODULES = [
  'dashboard',
  'search_patient',
  'sell',
  'sales_history',
  'expenses',
  'appearance',
  'resins',
  'mounts',
  'payments_report',
  'sales_by_seller',
  'features',
  'sellers',
  'branches',
  'audit_logs',
] as const

export type AppModuleKey = (typeof APP_MODULES)[number]

export type AppModuleSection = 'Menú' | 'Inventario' | 'Reportes' | 'Administración'

export interface AppModuleMeta {
  readonly key: AppModuleKey
  readonly label: string
  readonly description: string
  readonly section: AppModuleSection
  readonly defaultMinRole: ConfigurableRole
}

export const APP_MODULE_CATALOG: readonly AppModuleMeta[] = [
  {
    key: 'dashboard',
    label: 'Dashboard',
    description: 'Resumen de ventas, cobranza e indicadores de la sucursal.',
    section: 'Menú',
    defaultMinRole: 'vendedor',
  },
  {
    key: 'search_patient',
    label: 'Buscar paciente',
    description: 'Búsqueda de pacientes, ficha clínica, recetas y pagos.',
    section: 'Menú',
    defaultMinRole: 'vendedor',
  },
  {
    key: 'sell',
    label: 'Nueva venta',
    description: 'Asistente de 3 pasos para registrar ventas y recibos PDF.',
    section: 'Menú',
    defaultMinRole: 'vendedor',
  },
  {
    key: 'sales_history',
    label: 'Historial de ventas',
    description: 'Listado de ventas, detalle, abonos y seguimiento de saldos.',
    section: 'Menú',
    defaultMinRole: 'vendedor',
  },
  {
    key: 'expenses',
    label: 'Egresos',
    description: 'Registro y administración de gastos y categorías.',
    section: 'Menú',
    defaultMinRole: 'vendedor',
  },
  {
    key: 'appearance',
    label: 'Apariencia',
    description: 'Preferencia de tema claro, oscuro o del sistema.',
    section: 'Menú',
    defaultMinRole: 'vendedor',
  },
  {
    key: 'resins',
    label: 'Resinas',
    description: 'Inventario de lentes/resinas y lista de precios.',
    section: 'Inventario',
    defaultMinRole: 'admin',
  },
  {
    key: 'mounts',
    label: 'Armazones',
    description: 'Inventario de armazones, stock y bajas.',
    section: 'Inventario',
    defaultMinRole: 'admin',
  },
  {
    key: 'payments_report',
    label: 'Ingresos y egresos',
    description: 'Reporte consolidado de pagos recibidos y egresos por periodo.',
    section: 'Reportes',
    defaultMinRole: 'supervisor',
  },
  {
    key: 'sales_by_seller',
    label: 'Ventas por vendedor',
    description: 'Resumen de ventas por vendedor, detalle y comisiones.',
    section: 'Reportes',
    defaultMinRole: 'admin',
  },
  {
    key: 'features',
    label: 'Funcionalidades',
    description: 'Interruptores de funciones, descuentos y permisos de vendedores.',
    section: 'Administración',
    defaultMinRole: 'supervisor',
  },
  {
    key: 'sellers',
    label: 'Vendedores',
    description: 'Catálogo de vendedores activos e inactivos para ventas e historial.',
    section: 'Administración',
    defaultMinRole: 'admin',
  },
  {
    key: 'branches',
    label: 'Sucursales',
    description: 'Creación, edición y cierre de sucursales de la empresa.',
    section: 'Administración',
    defaultMinRole: 'admin',
  },
  {
    key: 'audit_logs',
    label: 'Auditoría',
    description: 'Registro histórico de cambios en ventas, pagos y catálogo.',
    section: 'Administración',
    defaultMinRole: 'admin',
  },
] as const

const MODULE_META_MAP = new Map<AppModuleKey, AppModuleMeta>(
  APP_MODULE_CATALOG.map((item) => [item.key, item]),
)

export interface OrganizationSummary {
  readonly id: string
  readonly name: string
}

export interface ModulePermissionOverride {
  readonly organizationId: string
  readonly role: ConfigurableRole
  readonly module: AppModuleKey
  readonly enabled: boolean
}

export interface SetRoleModulePermissionInput {
  readonly organizationId: string
  readonly role: ConfigurableRole
  readonly module: AppModuleKey
  readonly enabled: boolean
}

export type RoleModuleMatrix = Readonly<
  Record<ConfigurableRole, Readonly<Record<AppModuleKey, boolean>>>
>

export function isConfigurableRole(value: unknown): value is ConfigurableRole {
  return typeof value === 'string' && CONFIGURABLE_ROLES.some((role) => role === value)
}

export function isAppModuleKey(value: unknown): value is AppModuleKey {
  return typeof value === 'string' && APP_MODULES.some((key) => key === value)
}

/** Permiso por defecto de un rol antes de aplicar personalizaciones de empresa. */
export function getDefaultModuleAccess(role: UserRole, module: AppModuleKey): boolean {
  if (role === 'megadmin') {
    return true
  }
  const meta = MODULE_META_MAP.get(module)
  return meta ? hasRole(role, meta.defaultMinRole) : false
}

function buildRoleAccessRecord(
  role: ConfigurableRole,
  overrideMap: ReadonlyMap<string, boolean>,
): Readonly<Record<AppModuleKey, boolean>> {
  const resolve = (moduleKey: AppModuleKey): boolean =>
    overrideMap.get(`${role}:${moduleKey}`) ?? getDefaultModuleAccess(role, moduleKey)

  return {
    dashboard: resolve('dashboard'),
    search_patient: resolve('search_patient'),
    sell: resolve('sell'),
    sales_history: resolve('sales_history'),
    expenses: resolve('expenses'),
    appearance: resolve('appearance'),
    resins: resolve('resins'),
    mounts: resolve('mounts'),
    payments_report: resolve('payments_report'),
    sales_by_seller: resolve('sales_by_seller'),
    features: resolve('features'),
    sellers: resolve('sellers'),
    branches: resolve('branches'),
    audit_logs: resolve('audit_logs'),
  }
}

/** Construye la matriz efectiva completa combinando defaults + overrides de la empresa. */
export function buildRoleModuleMatrix(
  overrides: readonly ModulePermissionOverride[] = [],
): RoleModuleMatrix {
  const overrideMap = new Map<string, boolean>()
  for (const item of overrides) {
    overrideMap.set(`${item.role}:${item.module}`, item.enabled)
  }

  return {
    vendedor: buildRoleAccessRecord('vendedor', overrideMap),
    supervisor: buildRoleAccessRecord('supervisor', overrideMap),
    admin: buildRoleAccessRecord('admin', overrideMap),
  }
}

/** Evalúa si el rol actual tiene acceso al módulo considerando los overrides de su empresa. */
export function hasModuleAccess(
  role: UserRole | null | undefined,
  module: AppModuleKey,
  overrides: readonly ModulePermissionOverride[] = [],
): boolean {
  if (!role) {
    return false
  }
  if (role === 'megadmin') {
    return true
  }
  const match = overrides.find((item) => item.role === role && item.module === module)
  if (match !== undefined) {
    return match.enabled
  }
  return getDefaultModuleAccess(role, module)
}

/** Cuenta cuántas celdas efectivas difieren de la configuración por defecto. */
export function countCustomizedPermissions(overrides: readonly ModulePermissionOverride[]): number {
  const matrix = buildRoleModuleMatrix(overrides)
  let count = 0
  for (const role of CONFIGURABLE_ROLES) {
    for (const moduleKey of APP_MODULES) {
      if (matrix[role][moduleKey] !== getDefaultModuleAccess(role, moduleKey)) {
        count += 1
      }
    }
  }
  return count
}

export interface ModulePermissionsRepository {
  /** Empresas visibles (todas para `megadmin`; solo la propia para el resto). */
  listOrganizations(): Promise<OrganizationSummary[]>
  /** Overrides configurados para la organización del usuario o para una organización elegida. */
  listOverrides(organizationId?: string): Promise<ModulePermissionOverride[]>
  /** Guarda el permiso de un módulo para un rol dentro de una empresa (solo `megadmin`). */
  setPermission(input: SetRoleModulePermissionInput): Promise<void>
  /** Restablece todos los permisos de una empresa a los valores por defecto (solo `megadmin`). */
  resetOrganization(organizationId: string): Promise<void>
}
