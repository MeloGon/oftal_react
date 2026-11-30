import {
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
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import { ROUTES } from '@/app/routes'
import { hasRole, type UserRole } from '@/domain'

// Configuración del menú lateral y metadatos de página
// (≈ `oftal_web/lib/shared/layouts/dashboard/dashboard_nav.dart`).
export interface NavItem {
  readonly label: string
  readonly icon: LucideIcon
  readonly path: string
  readonly minRole: UserRole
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
        exact: true,
      },
      {
        label: 'Buscar paciente',
        icon: Search,
        path: ROUTES.searchPatient,
        minRole: 'vendedor',
      },
      {
        label: 'Nueva venta',
        icon: ShoppingCart,
        path: ROUTES.sell,
        minRole: 'vendedor',
      },
      {
        label: 'Historial de ventas',
        icon: Receipt,
        path: ROUTES.salesHistory,
        minRole: 'vendedor',
      },
      {
        label: 'Egresos',
        icon: Wallet,
        path: ROUTES.expenses,
        minRole: 'vendedor',
      },
      {
        label: 'Apariencia',
        icon: Palette,
        path: ROUTES.appearance,
        minRole: 'vendedor',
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
      },
      {
        label: 'Armazones',
        icon: ScanEye,
        path: ROUTES.mounts,
        minRole: 'admin',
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
      },
      {
        label: 'Ventas por vendedor',
        icon: ChartColumn,
        path: ROUTES.salesBySeller,
        minRole: 'admin',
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
      },
      {
        label: 'Sucursales',
        icon: Store,
        path: ROUTES.branches,
        minRole: 'admin',
      },
      {
        label: 'Auditoría',
        icon: ShieldCheck,
        path: ROUTES.auditLogs,
        minRole: 'admin',
      },
    ],
  },
  {
    title: 'Súper administración',
    items: [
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

/** Filtra secciones e ítems visibles según el rol del usuario actual. */
export function getVisibleNavSections(role: UserRole | null | undefined): readonly NavSection[] {
  return DASHBOARD_NAV.map((section) => ({
    title: section.title,
    items: section.items.filter((item) => hasRole(role, item.minRole)),
  })).filter((section) => section.items.length > 0)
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
  [ROUTES.usersManagement]: {
    title: 'Usuarios',
    description: 'Crea, edita y desactiva usuarios; restablece su contraseña.',
  },
}

/** Título y descripción de cada pantalla (≈ `pageData(location)` en `dashboard_nav.dart`). */
export function getPageMeta(pathname: string): PageMeta {
  const exactMatch = STATIC_PAGE_META[pathname]
  if (exactMatch) {
    return exactMatch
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
