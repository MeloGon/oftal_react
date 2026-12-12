import {
  Building2,
  ChartColumn,
  Glasses,
  HandCoins,
  LayoutDashboard,
  Palette,
  Receipt,
  ScanEye,
  Search,
  ShieldCheck,
  ShoppingCart,
  SlidersHorizontal,
  Store,
  UserCheck,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import { ROUTES } from '@/app/routes'
import {
  hasModuleAccess,
  hasRole,
  type AppModuleKey,
  type ModulePermissionOverride,
  type UserRole,
} from '@/domain'

// Configuración del menú lateral y metadatos de página
// (≈ `oftal_web/lib/shared/layouts/dashboard/dashboard_nav.dart`).
export interface NavItem {
  readonly label: string
  readonly icon: LucideIcon
  readonly path: string
  readonly minRole: UserRole
  /** Clave configurable en `rol_modulo_permisos`. Si se omite, el acceso se rige solo por `minRole`. */
  readonly moduleKey?: AppModuleKey
  /** Activo solo si la ruta coincide exactamente (`/dashboard` es prefijo de todas). */
  readonly exact?: boolean
}

export interface NavSection {
  readonly title: string
  readonly items: readonly NavItem[]
}

export interface PageMeta {
  readonly title: string
  readonly description: string
}

export const DASHBOARD_NAV: readonly NavSection[] = [
  {
    title: 'Menú',
    items: [
      {
        label: 'Dashboard',
        icon: LayoutDashboard,
        path: ROUTES.dashboard,
        minRole: 'vendedor',
        moduleKey: 'dashboard',
        exact: true,
      },
      {
        label: 'Buscar paciente',
        icon: Search,
        path: ROUTES.searchPatient,
        minRole: 'vendedor',
        moduleKey: 'search_patient',
      },
      {
        label: 'Nueva venta',
        icon: ShoppingCart,
        path: ROUTES.sell,
        minRole: 'vendedor',
        moduleKey: 'sell',
      },
      {
        label: 'Historial de ventas',
        icon: Receipt,
        path: ROUTES.salesHistory,
        minRole: 'vendedor',
        moduleKey: 'sales_history',
      },
      {
        label: 'Egresos',
        icon: Wallet,
        path: ROUTES.expenses,
        minRole: 'vendedor',
        moduleKey: 'expenses',
      },
      {
        label: 'Apariencia',
        icon: Palette,
        path: ROUTES.appearance,
        minRole: 'vendedor',
        moduleKey: 'appearance',
      },
    ],
  },
  {
    title: 'Inventario',
    items: [
      {
        label: 'Resinas',
        icon: Glasses,
        path: ROUTES.resins,
        minRole: 'admin',
        moduleKey: 'resins',
      },
      {
        label: 'Armazones',
        icon: ScanEye,
        path: ROUTES.mounts,
        minRole: 'admin',
        moduleKey: 'mounts',
      },
    ],
  },
  {
    title: 'Reportes',
    items: [
      {
        label: 'Ingresos y egresos',
        icon: HandCoins,
        path: ROUTES.paymentsReport,
        minRole: 'supervisor',
        moduleKey: 'payments_report',
      },
      {
        label: 'Ventas por vendedor',
        icon: ChartColumn,
        path: ROUTES.salesBySeller,
        minRole: 'admin',
        moduleKey: 'sales_by_seller',
      },
    ],
  },
  {
    title: 'Administración',
    items: [
      {
        label: 'Funcionalidades',
        icon: SlidersHorizontal,
        path: ROUTES.features,
        minRole: 'supervisor',
        moduleKey: 'features',
      },
      {
        label: 'Vendedores',
        icon: UserCheck,
        path: ROUTES.sellers,
        minRole: 'admin',
        moduleKey: 'sellers',
      },
      {
        label: 'Sucursales',
        icon: Store,
        path: ROUTES.branches,
        minRole: 'admin',
        moduleKey: 'branches',
      },
      {
        label: 'Auditoría',
        icon: ShieldCheck,
        path: ROUTES.auditLogs,
        minRole: 'admin',
        moduleKey: 'audit_logs',
      },
    ],
  },
  {
    title: 'Súper administración',
    items: [
      {
        label: 'Empresas',
        icon: Building2,
        path: ROUTES.organizations,
        minRole: 'megadmin',
      },
      {
        label: 'Usuarios',
        icon: Users,
        path: ROUTES.usersManagement,
        minRole: 'megadmin',
      },
    ],
  },
]

/** ¿El ítem corresponde a la ruta actual? Equivale a `NavItem.isActive` en Flutter. */
export function isNavItemActive(item: NavItem, pathname: string): boolean {
  if (item.exact) {
    return pathname === item.path
  }
  return pathname === item.path || pathname.startsWith(`${item.path}/`)
}

/** Filtra secciones e ítems visibles según el rol y los permisos de módulo de su empresa. */
export function getVisibleNavSections(
  role: UserRole | null | undefined,
  overrides: readonly ModulePermissionOverride[] = [],
): readonly NavSection[] {
  return DASHBOARD_NAV.map((section) => ({
    title: section.title,
    items: section.items.filter((item) =>
      item.moduleKey
        ? hasModuleAccess(role, item.moduleKey, overrides)
        : hasRole(role, item.minRole),
    ),
  })).filter((section) => section.items.length > 0)
}

/** Primera ruta accesible para un rol (evita bucles de redirección si `dashboard` está desactivado). */
export function getFirstAllowedPath(
  role: UserRole | null | undefined,
  overrides: readonly ModulePermissionOverride[] = [],
): string | null {
  const sections = getVisibleNavSections(role, overrides)
  return sections[0]?.items[0]?.path ?? null
}

const STATIC_PAGE_META: Readonly<Record<string, PageMeta>> = {
  [ROUTES.dashboard]: {
    title: 'Dashboard',
    description: 'Resumen de tu sucursal.',
  },
  [ROUTES.searchPatient]: {
    title: 'Buscar paciente',
    description: 'Busca y gestiona los registros de pacientes.',
  },
  [ROUTES.expenses]: {
    title: 'Egresos',
    description: 'Registra y consulta los gastos de la sucursal.',
  },
  [ROUTES.salesHistory]: {
    title: 'Historial de ventas',
    description: 'Consulta y filtra las ventas registradas.',
  },
  [ROUTES.sell]: {
    title: 'Nueva venta',
    description: 'Registra una venta en 3 pasos.',
  },
  [ROUTES.resins]: {
    title: 'Resinas',
    description: 'Inventario de resinas y sus precios.',
  },
  [ROUTES.mounts]: {
    title: 'Armazones',
    description: 'Inventario de armazones.',
  },
  [ROUTES.paymentsReport]: {
    title: 'Ingresos y egresos',
    description: 'Reporte de pagos y gastos por periodo.',
  },
  [ROUTES.salesBySeller]: {
    title: 'Ventas por vendedor',
    description: 'Ventas agrupadas por vendedor.',
  },
  [ROUTES.features]: {
    title: 'Funcionalidades',
    description: 'Permisos de vendedores y funciones de la app.',
  },
  [ROUTES.sellers]: {
    title: 'Vendedores',
    description: 'Activa, desactiva o agrega vendedores disponibles para ventas e historial.',
  },
  [ROUTES.auditLogs]: {
    title: 'Auditoría',
    description: 'Historial de cambios en ventas, pagos y catálogo.',
  },
  [ROUTES.appearance]: {
    title: 'Apariencia',
    description: 'Modo claro, oscuro o según el sistema.',
  },
  [ROUTES.branches]: {
    title: 'Sucursales',
    description: 'Crea, renombra y cierra las sucursales de tu empresa.',
  },
  [ROUTES.organizations]: {
    title: 'Empresas',
    description: 'Administra organizaciones, sus sucursales, vendedores y permisos por rol.',
  },
  [ROUTES.usersManagement]: {
    title: 'Usuarios',
    description: 'Crea, edita y desactiva usuarios; restablece su contraseña.',
  },
  [ROUTES.rolePermissions]: {
    title: 'Permisos por rol',
    description: 'Activa o desactiva a qué módulos puede acceder cada rol en cada empresa.',
  },
}

/** Título y descripción de cada pantalla (≈ `pageData(location)` en `dashboard_nav.dart`). */
export function getPageMeta(pathname: string): PageMeta {
  const exactMatch = STATIC_PAGE_META[pathname]
  if (exactMatch) {
    return exactMatch
  }
  if (pathname.startsWith(`${ROUTES.organizations}/`)) {
    return {
      title: 'Empresa',
      description: 'Sucursales, vendedores y permisos por rol de la empresa seleccionada.',
    }
  }
  if (pathname.startsWith(`${ROUTES.salesBySeller}/`)) {
    return {
      title: 'Ventas por vendedor',
      description: 'Ventas de un vendedor en el mes elegido.',
    }
  }
  if (pathname.startsWith(`${ROUTES.searchPatient}/`)) {
    return {
      title: 'Paciente',
      description: 'Ficha del paciente: revisiones, ventas y pagos.',
    }
  }
  return {
    title: 'Dashboard',
    description: 'Resumen de tu sucursal.',
  }
}
