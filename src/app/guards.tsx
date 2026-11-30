import { Navigate, Outlet, useLocation } from 'react-router'
import { ROUTES } from '@/app/routes'
import { SplashScreen } from '@/components/shared/SplashScreen'
import { hasRole, type UserRole } from '@/domain'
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

interface RequireRoleProps {
  readonly minRole: UserRole
}

/**
 * Guard por rol mínimo (≈ chequeo con `hasRole(role, item.minRole)` en `app_router.dart`).
 * Se usa dentro de `RequireAuth`: si el rol del perfil no alcanza `minRole`, redirige a `/dashboard`.
 */
export function RequireRole({ minRole }: RequireRoleProps) {
  const role = useAuthStore((state) => state.profile?.role)

  if (!hasRole(role, minRole)) {
    return <Navigate to={ROUTES.dashboard} replace />
  }

  return <Outlet />
}
