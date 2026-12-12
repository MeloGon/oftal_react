import { ArrowLeft, Building2, KeyRound, Store, UserCheck } from 'lucide-react'
import { Link, useParams, useSearchParams } from 'react-router'
import { ROUTES } from '@/app/routes'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { getErrorMessage, type OrganizationSummary } from '@/domain'
import { OrganizationBranchesPanel } from '../components/OrganizationBranchesPanel'
import { RolePermissionsPanel } from '../components/RolePermissionsPanel'
import { SellersPanel } from '../components/SellersPanel'
import { usePermissionOrganizationsQuery } from '../queries'

const EMPTY_ORGANIZATIONS: readonly OrganizationSummary[] = []

type OrgTab = 'branches' | 'sellers' | 'permissions'

function parseTab(raw: string | null): OrgTab {
  if (raw === 'sellers' || raw === 'permissions') {
    return raw
  }
  return 'branches'
}

/**
 * Panel unificado de una Empresa (Nivel 2 del Hub de Empresas, exclusivo de `megadmin`).
 * Agrupa en 3 tabs sincronizados con `?tab=`:
 *   - Sucursales (crear, renombrar, cerrar/reabrir)
 *   - Vendedores (catálogo activo/inactivo de la empresa)
 *   - Permisos por rol (matriz dinámica de módulos × roles)
 */
export function OrganizationDetailPage() {
  const { orgId } = useParams<{ orgId: string }>()
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = parseTab(searchParams.get('tab'))

  const organizationsQuery = usePermissionOrganizationsQuery()
  const organizations = organizationsQuery.data ?? EMPTY_ORGANIZATIONS
  const organization = organizations.find((item) => item.id === orgId) ?? null

  const handleTabChange = (next: string) => {
    const tab = parseTab(next)
    setSearchParams(
      (prev) => {
        const updated = new URLSearchParams(prev)
        if (tab === 'branches') {
          updated.delete('tab')
        } else {
          updated.set('tab', tab)
        }
        return updated
      },
      { replace: true },
    )
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Navegación de regreso y cabecera de la empresa */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Button variant="outline" size="sm" asChild>
            <Link to={ROUTES.organizations}>
              <ArrowLeft className="size-4" />
              <span>Empresas</span>
            </Link>
          </Button>

          {organizationsQuery.isPending ? (
            <Skeleton className="h-6 w-48" />
          ) : organization ? (
            <div className="flex min-w-0 items-center gap-2">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                <Building2 className="size-4" />
              </div>
              <h2 className="truncate text-lg font-semibold text-foreground">
                {organization.name}
              </h2>
            </div>
          ) : null}
        </div>
      </div>

      {organizationsQuery.isError && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 p-3.5 text-sm text-destructive"
        >
          {getErrorMessage(organizationsQuery.error)}
        </div>
      )}

      {!organizationsQuery.isPending && !organization ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
            <Building2 className="size-8 text-muted-foreground" />
            <div className="space-y-1">
              <p className="text-base font-medium text-foreground">Empresa no encontrada</p>
              <p className="text-sm text-muted-foreground">
                No existe una empresa con ese identificador o no tienes permiso para verla.
              </p>
            </div>
            <Button variant="outline" asChild>
              <Link to={ROUTES.organizations}>Volver a Empresas</Link>
            </Button>
          </CardContent>
        </Card>
      ) : orgId ? (
        <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-5">
          <TabsList className="w-full justify-start overflow-x-auto sm:w-auto">
            <TabsTrigger value="branches" className="gap-1.5">
              <Store className="size-4" />
              <span>Sucursales</span>
            </TabsTrigger>
            <TabsTrigger value="sellers" className="gap-1.5">
              <UserCheck className="size-4" />
              <span>Vendedores</span>
            </TabsTrigger>
            <TabsTrigger value="permissions" className="gap-1.5">
              <KeyRound className="size-4" />
              <span>Permisos por rol</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="branches">
            <OrganizationBranchesPanel
              organizationId={orgId}
              organizationName={organization?.name}
            />
          </TabsContent>

          <TabsContent value="sellers">
            <SellersPanel organizationId={orgId} organizationName={organization?.name} />
          </TabsContent>

          <TabsContent value="permissions">
            <RolePermissionsPanel organizationId={orgId} organizationName={organization?.name} />
          </TabsContent>
        </Tabs>
      ) : null}
    </div>
  )
}

export { OrganizationDetailPage as Component }
