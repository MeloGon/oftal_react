import { Lock } from 'lucide-react'
import { Navigate, Outlet, useLocation } from 'react-router'
import { ROUTES } from '@/app/routes'
import { RouteSkeleton } from '@/components/shared/RouteSkeleton'
import { SplashScreen } from '@/components/shared/SplashScreen'
import { Card, CardContent } from '@/components/ui/card'
import { hasRole, type AppModuleKey, type UserRole } from '@/domain'
import { useCurrentModulePermissions } from '@/hooks/use-module-permissions'
import { getFirstAllowedPath } from '@/layouts/dashboard-nav'
import { useAuthStore } from '@/stores/auth-store'

interface RedirectLocationState {
  readonly from?: string
}

function getSafeReturnPath(state: unknown): string {
  if (
    typeof state === 'object' &&
    state !== null &&
    'from' in state &&
    typeof (state as RedirectLocationState).from === 'string'
  ) {
    const candidate = (state as RedirectLocationState).from
    if (candidate && candidate.startsWith('/dashboard')) {
      return candidate
    }
  }
  return ROUTES.dashboard
}

/**
 * Ruta `/` (≈ `SplashLayout` + redirect inicial en `app_router.dart`).
 * Mientras el store verifica la sesión muestra el splash; en cuanto termina redirige
 * al dashboard o al login usando `replace` (sin ensuciar el historial del navegador).
 */
export function SplashRoute() {
  const status = useAuthStore((state) => state.status)

  if (status === 'checking') {
    return <SplashScreen />
  }

  return <Navigate to={status === 'authenticated' ? ROUTES.dashboard : ROUTES.login} replace />
}

/**
 * Guard de rutas privadas (≈ `redirect` para `/dashboard/*` en `app_router.dart`).
 * - Mientras `status === 'checking'`, muestra `SplashScreen` SIN cambiar la URL actual:
 *   si el usuario recarga `/dashboard/expenses`, al confirmar la sesión entra directo ahí.
 * - Si no está autenticado, redirige a `/auth/login` guardando la ruta destino en `state.from`.
 * - Si está autenticado, renderiza `<Outlet />` (≈ `child` del `ShellRoute`).
 */
export function RequireAuth() {
  const status = useAuthStore((state) => state.status)
  const location = useLocation()

  if (status === 'checking') {
    return <SplashScreen />
  }

  if (status !== 'authenticated') {
    const from = `${location.pathname}${location.search}`
    return <Navigate to={ROUTES.login} state={{ from }} replace />
  }

  return <Outlet />
}

/**
 * Guard inverso para `/auth/*` (≈ `if (inAuth) return RouterName.dashboard` en `app_router.dart`).
 * Si el usuario ya tiene sesión activa, no puede volver al login y se le redirige al dashboard
 * (o a la ruta `/dashboard/...` que intentó visitar antes de iniciar sesión).
 */
export function RedirectIfAuthenticated() {
  const status = useAuthStore((state) => state.status)
  const location = useLocation()

  if (status === 'checking') {
    return <SplashScreen />
  }

  if (status === 'authenticated') {
    return <Navigate to={getSafeReturnPath(location.state)} replace />
  }

  return <Outlet />
}

function NoModuleAccess() {
  return (
    <div className="mx-auto max-w-md py-12">
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <Lock className="size-5" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-foreground">Sin módulos habilitados</h2>
            <p className="text-sm text-muted-foreground">
              Tu rol no tiene módulos habilitados actualmente en esta empresa. Contacta al
              administrador de la plataforma.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

interface RequireRoleProps {
  readonly minRole: UserRole
}

/**
 * Guard por rol mínimo (≈ chequeo con `hasRole(role, item.minRole)` en `app_router.dart`).
 * Se usa para rutas exclusivas de `megadmin` (Usuarios y Permisos por rol).
 */
export function RequireRole({ minRole }: RequireRoleProps) {
  const role = useAuthStore((state) => state.profile?.role)
  const location = useLocation()
  const { overrides, isPending } = useCurrentModulePermissions()

  if (hasRole(role, minRole)) {
    return <Outlet />
  }

  if (isPending) {
    return <RouteSkeleton />
  }

  const fallback = getFirstAllowedPath(role, overrides)
  if (fallback && fallback !== location.pathname) {
    return <Navigate to={fallback} replace />
  }

  return <NoModuleAccess />
}

interface RequireModuleProps {
  readonly module: AppModuleKey
}

/**
 * Guard dinámico por módulo configurado por empresa (`rol_modulo_permisos`).
 * Espera a cargar los overrides de la organización para evitar redirecciones falsas; si el
 * módulo está desactivado, redirige al primer módulo permitido o muestra un aviso sin bucles.
 */
export function RequireModule({ module }: RequireModuleProps) {
  const role = useAuthStore((state) => state.profile?.role)
  const location = useLocation()
  const { overrides, isPending, canAccess } = useCurrentModulePermissions()

  if (role === 'megadmin') {
    return <Outlet />
  }

  if (isPending) {
    return <RouteSkeleton />
  }

  if (canAccess(module)) {
    return <Outlet />
  }

  const fallback = getFirstAllowedPath(role, overrides)
  if (fallback && fallback !== location.pathname) {
    return <Navigate to={fallback} replace />
  }

  return <NoModuleAccess />
}
