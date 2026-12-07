import { Suspense, useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Outlet, useLocation, useNavigate, useNavigation } from 'react-router'
import { toast } from 'sonner'
import { ROUTES } from '@/app/routes'
import { RouteSkeleton } from '@/components/shared/RouteSkeleton'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { getErrorMessage } from '@/domain'
import { useMediaQuery } from '@/hooks/use-media-query'
import { useCurrentModulePermissions } from '@/hooks/use-module-permissions'
import { useAuthStore } from '@/stores/auth-store'
import { useUiStore } from '@/stores/ui-store'
import { getPageMeta, getVisibleNavSections } from './dashboard-nav'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'

// Marco principal del panel (≈ `DashboardLayout` en `oftal_web/lib/shared/layouts/dashboard/dashboard_layout.dart`).
// Breakpoints idénticos a Flutter:
//   ≥ 1280 px (xl): sidebar colapsable (256 px ↔ 64 px) según preferencia en `useUiStore`.
//   768–1279 px (md): rail fija de solo íconos (64 px); el botón del menú abre el Sheet superpuesto.
//   < 768 px (móvil): sin sidebar fija; el botón del menú abre el Sheet superpuesto.
export function DashboardLayout() {
  const location = useLocation()
  const navigate = useNavigate()
  const navigation = useNavigation()
  const queryClient = useQueryClient()

  const isWide = useMediaQuery('(min-width: 1280px)')
  const isTablet = useMediaQuery('(min-width: 768px)')

  const profile = useAuthStore((state) => state.profile)
  const signOut = useAuthStore((state) => state.signOut)
  const sidebarCollapsed = useUiStore((state) => state.sidebarCollapsed)
  const toggleSidebarCollapsed = useUiStore((state) => state.toggleSidebarCollapsed)

  // En lugar de usar `useEffect` para cerrar el Sheet al cambiar de ruta (patrón que puede provocar
  // renders extra), guardamos la ruta en la que se abrió: si `pathname` cambia, se cierra solo.
  const [drawerState, setDrawerState] = useState<{ open: boolean; pathname: string }>({
    open: false,
    pathname: location.pathname,
  })
  const isDrawerOpen = !isWide && drawerState.open && drawerState.pathname === location.pathname

  const { overrides, canAccess } = useCurrentModulePermissions()

  // `useMemo` ≈ memoizar un cálculo derivado para no recomputar en cada render si rol/permisos no cambiaron.
  const sections = useMemo(
    () => getVisibleNavSections(profile?.role, overrides),
    [profile?.role, overrides],
  )
  const canAccessAppearance = canAccess('appearance')
  const pageMeta = getPageMeta(location.pathname)

  const handleToggleMenu = () => {
    if (isWide) {
      toggleSidebarCollapsed()
    } else {
      setDrawerState({ open: !isDrawerOpen, pathname: location.pathname })
    }
  }

  const closeDrawer = () => {
    setDrawerState({ open: false, pathname: location.pathname })
  }

  const handleLogout = async () => {
    try {
      await signOut()
      // Limpiamos la caché de TanStack Query para que el siguiente usuario no vea datos previos.
      queryClient.clear()
      navigate(ROUTES.login, { replace: true })
    } catch (err) {
      toast.error(getErrorMessage(err))
    }
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background text-foreground">
      {/* Enlace de accesibilidad para usuarios de teclado: salta directo al contenido principal */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground focus:shadow-md"
      >
        Saltar al contenido principal
      </a>

      {/* Sidebar fija en tablet (solo íconos) y escritorio ancho (colapsable) */}
      {isTablet && (
        <Sidebar
          sections={sections}
          collapsed={isWide ? sidebarCollapsed : true}
          onToggle={handleToggleMenu}
        />
      )}

      {/* Columna principal: Topbar fija arriba + contenido scrollable */}
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          title={pageMeta.title}
          description={pageMeta.description}
          profile={profile}
          canAccessAppearance={canAccessAppearance}
          isRouteLoading={navigation.state === 'loading'}
          onToggleMenu={handleToggleMenu}
          onLogout={() => {
            void handleLogout()
          }}
        />

        <main id="main-content" tabIndex={-1} className="flex-1 overflow-y-auto focus:outline-none">
          <div className="mx-auto w-full max-w-[1600px] p-4 md:p-6">
            {/* Suspense muestra un skeleton mientras se carga el chunk JS de la ruta lazy */}
            <Suspense fallback={<RouteSkeleton />}>
              <Outlet />
            </Suspense>
          </div>
        </main>
      </div>

      {/* Sidebar como Sheet deslizable en móvil y tablet (≈ overlay en DashboardLayout de Flutter) */}
      <Sheet
        open={isDrawerOpen}
        onOpenChange={(open) => setDrawerState({ open, pathname: location.pathname })}
      >
        <SheetContent
          side="left"
          showCloseButton={false}
          className="w-64 gap-0 border-sidebar-border bg-sidebar p-0 sm:max-w-64"
        >
          <SheetTitle className="sr-only">Menú de navegación</SheetTitle>
          <SheetDescription className="sr-only">
            Navegación principal de secciones de Optinova
          </SheetDescription>
          <Sidebar sections={sections} overlay onToggle={closeDrawer} onNavigate={closeDrawer} />
        </SheetContent>
      </Sheet>
    </div>
  )
}
