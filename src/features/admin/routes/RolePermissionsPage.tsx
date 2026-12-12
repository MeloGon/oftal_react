import { useMemo, useState } from 'react'
import { Building2 } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { getErrorMessage, type OrganizationSummary } from '@/domain'
import { useAuthStore } from '@/stores/auth-store'
import { RolePermissionsPanel } from '../components/RolePermissionsPanel'
import { usePermissionOrganizationsQuery } from '../queries'

const EMPTY_ORGANIZATIONS: readonly OrganizationSummary[] = []

/**
 * Pantalla directa de Permisos por rol (exclusiva de `megadmin`, mantenida por compatibilidad
 * con `/dashboard/settings/role-permissions`). Reutiliza `RolePermissionsPanel`.
 */
export function RolePermissionsPage() {
  const profile = useAuthStore((state) => state.profile)
  const organizationsQuery = usePermissionOrganizationsQuery()
  const organizations = organizationsQuery.data ?? EMPTY_ORGANIZATIONS

  const [selectedOrgId, setSelectedOrgId] = useState<string | null>(null)

  const activeOrgId = useMemo(() => {
    if (selectedOrgId && organizations.some((org) => org.id === selectedOrgId)) {
      return selectedOrgId
    }
    if (profile?.organizationId && organizations.some((org) => org.id === profile.organizationId)) {
      return profile.organizationId
    }
    return organizations[0]?.id ?? null
  }, [selectedOrgId, organizations, profile?.organizationId])

  const activeOrg = organizations.find((org) => org.id === activeOrgId) ?? null

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Card>
        <CardContent className="space-y-1.5">
          <label
            htmlFor="role-permissions-org"
            className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"
          >
            <Building2 className="size-3.5" />
            <span>Empresa</span>
          </label>
          {organizationsQuery.isPending ? (
            <Skeleton className="h-9 w-full sm:w-72" />
          ) : organizations.length === 0 ? (
            <p className="text-sm text-muted-foreground">No se encontraron empresas.</p>
          ) : (
            <div className="sm:max-w-72">
              <Select
                value={activeOrgId ?? undefined}
                onValueChange={(value) => setSelectedOrgId(value)}
              >
                <SelectTrigger id="role-permissions-org" aria-label="Seleccionar empresa">
                  <SelectValue placeholder="Selecciona una empresa" />
                </SelectTrigger>
                <SelectContent>
                  {organizations.map((org) => (
                    <SelectItem key={org.id} value={org.id}>
                      {org.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </CardContent>
      </Card>

      {organizationsQuery.isError && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 p-3.5 text-sm text-destructive"
        >
          {getErrorMessage(organizationsQuery.error)}
        </div>
      )}

      {!organizationsQuery.isPending && (
        <RolePermissionsPanel organizationId={activeOrgId} organizationName={activeOrg?.name} />
      )}
    </div>
  )
}

export { RolePermissionsPage as Component }
