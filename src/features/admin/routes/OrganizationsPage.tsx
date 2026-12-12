import { useMemo, useState } from 'react'
import { Building2, ChevronRight, KeyRound, Plus, Store, UserCheck } from 'lucide-react'
import { Link } from 'react-router'
import { ROUTES } from '@/app/routes'
import { SharedCreateCompanyDialog } from '@/components/shared/CreateCompanyDialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  countCustomizedPermissions,
  getErrorMessage,
  type Branch,
  type ManagedSeller,
  type ModulePermissionOverride,
  type OrganizationSummary,
} from '@/domain'
import {
  useAdminBranchesQuery,
  useAllModuleOverridesQuery,
  useCreateAdminCompanyMutation,
  useManagedSellersQuery,
  usePermissionOrganizationsQuery,
} from '../queries'

const EMPTY_ORGANIZATIONS: readonly OrganizationSummary[] = []
const EMPTY_BRANCHES: readonly Branch[] = []
const EMPTY_SELLERS: readonly ManagedSeller[] = []
const EMPTY_OVERRIDES: readonly ModulePermissionOverride[] = []

function OrganizationsSkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {Array.from({ length: 2 }).map((_, idx) => (
        <Card key={idx}>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Skeleton className="size-10 rounded-lg" />
                <div className="space-y-1.5">
                  <Skeleton className="h-4 w-44" />
                  <Skeleton className="h-3 w-28" />
                </div>
              </div>
              <Skeleton className="size-5 rounded" />
            </div>
            <div className="flex flex-wrap gap-2">
              <Skeleton className="h-5 w-28 rounded-full" />
              <Skeleton className="h-5 w-28 rounded-full" />
              <Skeleton className="h-5 w-32 rounded-full" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

/**
 * Hub de Empresas (Nivel 1, exclusivo de `megadmin`).
 * Lista todas las organizaciones con sus métricas clave y permite crear nuevas empresas o
 * entrar al panel unificado de una empresa (Sucursales, Vendedores y Permisos por rol).
 */
export function OrganizationsPage() {
  const organizationsQuery = usePermissionOrganizationsQuery()
  const branchesQuery = useAdminBranchesQuery()
  const sellersQuery = useManagedSellersQuery()
  const overridesQuery = useAllModuleOverridesQuery()
  const createCompany = useCreateAdminCompanyMutation()

  const [companyWizardOpen, setCompanyWizardOpen] = useState(false)

  const organizations = organizationsQuery.data ?? EMPTY_ORGANIZATIONS
  const branches = branchesQuery.data ?? EMPTY_BRANCHES
  const sellers = sellersQuery.data ?? EMPTY_SELLERS
  const overrides = overridesQuery.data ?? EMPTY_OVERRIDES

  const cards = useMemo(() => {
    return organizations.map((org) => {
      const orgBranches = branches.filter((branch) => branch.companyId === org.id)
      const openBranches = orgBranches.filter((branch) => branch.active).length
      const closedBranches = orgBranches.length - openBranches

      const orgSellers = sellers.filter((seller) => seller.companyId === org.id)
      const activeSellers = orgSellers.filter((seller) => seller.active).length

      const orgOverrides = overrides.filter((item) => item.organizationId === org.id)
      const customizedPermissions = countCustomizedPermissions(orgOverrides)

      return {
        org,
        openBranches,
        closedBranches,
        activeSellers,
        totalSellers: orgSellers.length,
        customizedPermissions,
      }
    })
  }, [organizations, branches, sellers, overrides])

  const isLoading = organizationsQuery.isPending

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Badge variant="secondary">
            {organizations.length} {organizations.length === 1 ? 'empresa' : 'empresas'}
          </Badge>
        </div>

        <Button type="button" size="sm" onClick={() => setCompanyWizardOpen(true)}>
          <Plus className="size-4" />
          <span>Nueva empresa</span>
        </Button>
      </div>

      {organizationsQuery.isError && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 p-3.5 text-sm text-destructive"
        >
          {getErrorMessage(organizationsQuery.error)}
        </div>
      )}

      {isLoading ? (
        <OrganizationsSkeleton />
      ) : cards.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Building2 className="size-6" />
            </div>
            <div className="space-y-1">
              <p className="text-base font-medium text-foreground">Sin empresas registradas</p>
              <p className="text-sm text-muted-foreground">
                Crea tu primera empresa para administrar sus sucursales, vendedores y permisos.
              </p>
            </div>
            <Button type="button" onClick={() => setCompanyWizardOpen(true)}>
              <Plus className="size-4" />
              <span>Nueva empresa</span>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {cards.map((item) => (
            <Link
              key={item.org.id}
              to={ROUTES.organizationDetail(item.org.id)}
              className="group block rounded-xl focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <Card className="h-full transition-colors group-hover:border-primary/40 group-hover:bg-accent/30">
                <CardContent className="flex h-full flex-col justify-between gap-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <Building2 className="size-5" />
                      </div>
                      <div className="min-w-0">
                        <h2 className="truncate text-base font-semibold text-foreground">
                          {item.org.name}
                        </h2>
                        <p className="text-xs text-muted-foreground">
                          Sucursales, vendedores y permisos
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline" className="gap-1.5 font-normal">
                      <Store className="size-3 text-muted-foreground" />
                      <span>
                        {item.openBranches}{' '}
                        {item.openBranches === 1 ? 'sucursal abierta' : 'sucursales abiertas'}
                        {item.closedBranches > 0 ? ` · ${item.closedBranches} cerr.` : ''}
                      </span>
                    </Badge>

                    <Badge variant="outline" className="gap-1.5 font-normal">
                      <UserCheck className="size-3 text-muted-foreground" />
                      <span>
                        {item.activeSellers}{' '}
                        {item.activeSellers === 1 ? 'vendedor activo' : 'vendedores activos'}
                      </span>
                    </Badge>

                    <Badge
                      variant={item.customizedPermissions > 0 ? 'default' : 'secondary'}
                      className="gap-1.5 font-normal"
                    >
                      <KeyRound className="size-3" />
                      <span>
                        {item.customizedPermissions > 0
                          ? `${item.customizedPermissions} ${
                              item.customizedPermissions === 1
                                ? 'permiso personalizado'
                                : 'permisos personalizados'
                            }`
                          : 'Permisos por defecto'}
                      </span>
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}

      <SharedCreateCompanyDialog
        open={companyWizardOpen}
        onOpenChange={setCompanyWizardOpen}
        onCreateCompany={(input) => createCompany.mutateAsync(input)}
      />
    </div>
  )
}

export { OrganizationsPage as Component }
