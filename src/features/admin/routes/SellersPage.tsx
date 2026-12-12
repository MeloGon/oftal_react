import { useMemo, useState } from 'react'
import { Building2, Plus } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { getErrorMessage, hasRole, type ManagedSeller, type OrganizationSummary } from '@/domain'
import { useAuthStore } from '@/stores/auth-store'
import { SellersPanel } from '../components/SellersPanel'
import { useManagedSellersQuery, usePermissionOrganizationsQuery } from '../queries'

const EMPTY_SELLERS: readonly ManagedSeller[] = []
const EMPTY_ORGANIZATIONS: readonly OrganizationSummary[] = []

/**
 * Pantalla directa de Vendedores (`/dashboard/settings/sellers`).
 * - `megadmin` dispone de selector de empresa (también accesible desde el Hub de Empresas).
 * - `admin` (o roles con permiso `sellers`) ve directamente el catálogo de su empresa.
 */
export function SellersPage() {
  const profile = useAuthStore((state) => state.profile)
  const isMegadmin = hasRole(profile?.role, 'megadmin')

  const sellersQuery = useManagedSellersQuery()
  const organizationsQuery = usePermissionOrganizationsQuery()

  const sellers = sellersQuery.data ?? EMPTY_SELLERS
  const organizations = organizationsQuery.data ?? EMPTY_ORGANIZATIONS

  const [selectedOrgId, setSelectedOrgId] = useState<string | null>(null)
  const [createOpen, setCreateOpen] = useState(false)

  const activeOrgId = useMemo(() => {
    if (!isMegadmin) {
      return profile?.organizationId ?? sellers[0]?.companyId ?? null
    }
    if (selectedOrgId && organizations.some((org) => org.id === selectedOrgId)) {
      return selectedOrgId
    }
    if (profile?.organizationId && organizations.some((org) => org.id === profile.organizationId)) {
      return profile.organizationId
    }
    return organizations[0]?.id ?? sellers[0]?.companyId ?? null
  }, [isMegadmin, selectedOrgId, organizations, profile?.organizationId, sellers])

  const activeOrgName = useMemo(() => {
    if (activeOrgId) {
      const org = organizations.find((item) => item.id === activeOrgId)
      if (org) return org.name
      const sellerMatch = sellers.find((item) => item.companyId === activeOrgId)
      if (sellerMatch?.companyName) return sellerMatch.companyName
    }
    return sellers[0]?.companyName || undefined
  }, [activeOrgId, organizations, sellers])

  const visibleSellers = useMemo(() => {
    if (!isMegadmin || !activeOrgId) return sellers
    return sellers.filter((seller) => seller.companyId === activeOrgId)
  }, [isMegadmin, activeOrgId, sellers])

  const activeCount = visibleSellers.filter((seller) => seller.active).length
  const inactiveCount = visibleSellers.length - activeCount

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {isMegadmin && (
        <Card>
          <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1.5 sm:min-w-72">
              <label
                htmlFor="sellers-org-select"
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
                <Select
                  value={activeOrgId ?? undefined}
                  onValueChange={(value) => setSelectedOrgId(value)}
                >
                  <SelectTrigger id="sellers-org-select" aria-label="Seleccionar empresa">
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
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Badge variant="default">{activeCount} activos</Badge>
              <Badge variant="secondary">{inactiveCount} inactivos</Badge>
              <Button
                type="button"
                size="sm"
                disabled={!activeOrgId}
                onClick={() => setCreateOpen(true)}
              >
                <Plus className="size-4" />
                <span>Nuevo vendedor</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {isMegadmin && organizationsQuery.isError && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 p-3.5 text-sm text-destructive"
        >
          {getErrorMessage(organizationsQuery.error)}
        </div>
      )}

      <SellersPanel
        organizationId={isMegadmin ? activeOrgId : (profile?.organizationId ?? undefined)}
        organizationName={activeOrgName}
        showCompanyBadge={!isMegadmin}
        hideHeaderActions={isMegadmin}
        createOpenExternal={isMegadmin ? createOpen : undefined}
        onCreateOpenExternalChange={isMegadmin ? setCreateOpen : undefined}
      />
    </div>
  )
}

export { SellersPage as Component }
