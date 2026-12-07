import { useCallback } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useRepositories } from '@/app/repositories-context'
import { hasModuleAccess, type AppModuleKey, type ModulePermissionOverride } from '@/domain'
import { useAuthStore } from '@/stores/auth-store'

const EMPTY_OVERRIDES: readonly ModulePermissionOverride[] = []

export const modulePermissionsKeys = {
  all: ['module-permissions'] as const,
  current: (organizationId: string | null) =>
    ['module-permissions', 'current', organizationId] as const,
  organizations: () => ['module-permissions', 'organizations'] as const,
  byOrganization: (organizationId: string) =>
    ['module-permissions', 'organization', organizationId] as const,
}

/**
 * Carga y expone los permisos efectivos de módulos para el usuario autenticado
 * (≈ un `FutureProvider` en Riverpod que escucha la sesión y cachea el resultado).
 *
 * - Para `megadmin` no dispara consulta: siempre tiene acceso total a todos los módulos.
 * - Para el resto de roles consulta los overrides de su empresa; si no hay fila en BD,
 *   `hasModuleAccess` aplica los permisos por defecto.
 */
export function useCurrentModulePermissions() {
  const { modulePermissions } = useRepositories()
  const profile = useAuthStore((state) => state.profile)

  const role = profile?.role
  const organizationId = profile?.organizationId ?? null
  const shouldFetch = Boolean(profile) && role !== 'megadmin'

  const query = useQuery({
    queryKey: modulePermissionsKeys.current(organizationId),
    queryFn: () => modulePermissions.listOverrides(organizationId ?? undefined),
    enabled: shouldFetch,
    staleTime: 2 * 60 * 1000,
    refetchOnWindowFocus: true,
  })

  const overrides = query.data ?? EMPTY_OVERRIDES

  // `useCallback` memoriza la función para que consumidores con `useMemo` no recalculen de más.
  const canAccess = useCallback(
    (module: AppModuleKey) => hasModuleAccess(role, module, overrides),
    [role, overrides],
  )

  return {
    overrides,
    isPending: shouldFetch && query.isPending,
    isError: shouldFetch && query.isError,
    canAccess,
  }
}
