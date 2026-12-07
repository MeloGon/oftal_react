import { Fragment, useMemo, useState } from 'react'
import { Building2, Info, RotateCcw, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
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
import { Switch } from '@/components/ui/switch'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  APP_MODULE_CATALOG,
  APP_MODULES,
  buildRoleModuleMatrix,
  CONFIGURABLE_ROLES,
  countCustomizedPermissions,
  getDefaultModuleAccess,
  getErrorMessage,
  ROLE_LABELS,
  type AppModuleKey,
  type AppModuleMeta,
  type AppModuleSection,
  type ConfigurableRole,
  type ModulePermissionOverride,
  type OrganizationSummary,
} from '@/domain'
import { useAuthStore } from '@/stores/auth-store'
import {
  useOrganizationModuleOverridesQuery,
  usePermissionOrganizationsQuery,
  useResetRoleModulePermissionsMutation,
  useSetRoleModulePermissionMutation,
} from '../queries'

const EMPTY_ORGANIZATIONS: readonly OrganizationSummary[] = []
const EMPTY_OVERRIDES: readonly ModulePermissionOverride[] = []

const SECTION_ORDER: readonly AppModuleSection[] = [
  'Menú',
  'Inventario',
  'Reportes',
  'Administración',
]

function groupModulesBySection(): readonly {
  readonly section: AppModuleSection
  readonly items: readonly AppModuleMeta[]
}[] {
  return SECTION_ORDER.map((section) => ({
    section,
    items: APP_MODULE_CATALOG.filter((item) => item.section === section),
  })).filter((group) => group.items.length > 0)
}

const MODULE_GROUPS = groupModulesBySection()

function MatrixSkeleton() {
  return (
    <Card className="gap-0 overflow-hidden py-0">
      <div className="divide-y divide-border">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4 px-5 py-4">
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-3 w-64" />
            </div>
            <div className="flex items-center gap-8">
              <Skeleton className="h-5 w-9 rounded-full" />
              <Skeleton className="h-5 w-9 rounded-full" />
              <Skeleton className="h-5 w-9 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    </Card>
  )
}

/**
 * Pantalla de Permisos por rol (exclusiva de `megadmin`).
 * Permite activar o desactivar cualquier módulo configurable para `vendedor`, `supervisor` y
 * `admin` de manera independiente por empresa/organización.
 */
export function RolePermissionsPage() {
  const profile = useAuthStore((state) => state.profile)

  const organizationsQuery = usePermissionOrganizationsQuery()
  const organizations = organizationsQuery.data ?? EMPTY_ORGANIZATIONS

  // Guardamos solo la selección explícita del usuario; si es `null` o ya no existe,
  // derivamos automáticamente la empresa del perfil o la primera disponible (sin `useEffect`).
  const [selectedOrgId, setSelectedOrgId] = useState<string | null>(null)
  const [savingKey, setSavingKey] = useState<string | null>(null)
  const [resetDialogOpen, setResetDialogOpen] = useState(false)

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

  const overridesQuery = useOrganizationModuleOverridesQuery(activeOrgId)
  const setPermission = useSetRoleModulePermissionMutation()
  const resetPermissions = useResetRoleModulePermissionsMutation()

  const overrides = overridesQuery.data ?? EMPTY_OVERRIDES
  const matrix = useMemo(() => buildRoleModuleMatrix(overrides), [overrides])
  const customizedCount = useMemo(() => countCustomizedPermissions(overrides), [overrides])

  const enabledCountByRole = useMemo(() => {
    const counts: Record<ConfigurableRole, number> = {
      vendedor: 0,
      supervisor: 0,
      admin: 0,
    }
    for (const role of CONFIGURABLE_ROLES) {
      counts[role] = APP_MODULES.filter((moduleKey) => matrix[role][moduleKey]).length
    }
    return counts
  }, [matrix])

  const handleToggle = async (role: ConfigurableRole, module: AppModuleKey, enabled: boolean) => {
    if (!activeOrgId) return
    const key = `${role}:${module}`
    setSavingKey(key)
    try {
      await setPermission.mutateAsync({
        organizationId: activeOrgId,
        role,
        module,
        enabled,
      })
    } catch (err) {
      toast.error('No se pudo actualizar el permiso', { description: getErrorMessage(err) })
    } finally {
      setSavingKey(null)
    }
  }

  const handleConfirmReset = async () => {
    if (!activeOrgId) return
    try {
      await resetPermissions.mutateAsync(activeOrgId)
      setResetDialogOpen(false)
      toast.success('Permisos restablecidos a los valores por defecto')
    } catch (err) {
      toast.error('No se pudieron restablecer los permisos', { description: getErrorMessage(err) })
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Selector de empresa y acciones */}
      <Card>
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1.5 sm:min-w-72">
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
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {activeOrgId && !overridesQuery.isPending && (
              <Badge variant={customizedCount > 0 ? 'default' : 'secondary'}>
                {customizedCount > 0
                  ? `${customizedCount} ${customizedCount === 1 ? 'personalizado' : 'personalizados'}`
                  : 'Valores por defecto'}
              </Badge>
            )}

            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={
                !activeOrgId ||
                overridesQuery.isPending ||
                customizedCount === 0 ||
                resetPermissions.isPending
              }
              onClick={() => setResetDialogOpen(true)}
            >
              <RotateCcw className="size-4" />
              <span>Restablecer por defecto</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Aviso de alcance y protección de Megadmin */}
      <div className="flex items-start gap-3 rounded-lg border border-border bg-muted/40 px-4 py-3 text-xs text-muted-foreground">
        <Info className="mt-0.5 size-4 shrink-0 text-primary" />
        <p className="leading-relaxed">
          Los cambios se guardan al instante para la empresa seleccionada y se aplican tanto en el
          menú como en las validaciones del servidor.{' '}
          <strong className="text-foreground">Megadmin</strong> conserva siempre acceso completo a
          todos los módulos (incluyendo <strong className="text-foreground">Usuarios</strong> y{' '}
          <strong className="text-foreground">Permisos por rol</strong>).
        </p>
      </div>

      {/* Errores de carga */}
      {(organizationsQuery.isError || overridesQuery.isError) && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 p-3.5 text-sm text-destructive"
        >
          {getErrorMessage(organizationsQuery.error ?? overridesQuery.error)}
        </div>
      )}

      {/* Matriz de permisos */}
      {organizationsQuery.isPending || overridesQuery.isPending ? (
        <MatrixSkeleton />
      ) : !activeOrgId ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-2 py-10 text-center">
            <ShieldCheck className="size-6 text-muted-foreground" />
            <p className="text-sm font-medium text-foreground">Sin empresa seleccionada</p>
            <p className="text-xs text-muted-foreground">
              Crea o selecciona una empresa para administrar los permisos de sus roles.
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card className="gap-0 overflow-hidden py-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="min-w-64 pl-5">Módulo</TableHead>
                  {CONFIGURABLE_ROLES.map((role) => (
                    <TableHead key={role} className="w-32 text-center">
                      <div className="flex flex-col items-center gap-0.5 py-1">
                        <span>{ROLE_LABELS[role]}</span>
                        <span className="text-[11px] font-normal text-muted-foreground">
                          {enabledCountByRole[role]}/{APP_MODULES.length}
                        </span>
                      </div>
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {MODULE_GROUPS.map((group) => (
                  <Fragment key={group.section}>
                    <TableRow className="bg-muted/40 hover:bg-muted/40">
                      <TableCell
                        colSpan={CONFIGURABLE_ROLES.length + 1}
                        className="py-2 pl-5 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase"
                      >
                        {group.section}
                      </TableCell>
                    </TableRow>
                    {group.items.map((mod) => {
                      const hasRowCustomization = CONFIGURABLE_ROLES.some(
                        (role) => matrix[role][mod.key] !== getDefaultModuleAccess(role, mod.key),
                      )

                      return (
                        <TableRow key={mod.key}>
                          <TableCell className="py-3.5 pl-5 align-middle">
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-foreground">{mod.label}</span>
                              {hasRowCustomization && (
                                <Badge variant="outline" className="text-[10px] font-normal">
                                  Modificado
                                </Badge>
                              )}
                            </div>
                            <p className="mt-0.5 text-xs whitespace-normal text-muted-foreground">
                              {mod.description}
                            </p>
                          </TableCell>
                          {CONFIGURABLE_ROLES.map((role) => {
                            const checked = matrix[role][mod.key]
                            const isModified = checked !== getDefaultModuleAccess(role, mod.key)
                            const cellKey = `${role}:${mod.key}`
                            const isBusy = savingKey === cellKey || resetPermissions.isPending

                            return (
                              <TableCell key={role} className="text-center align-middle">
                                <div className="inline-flex items-center justify-center gap-1.5">
                                  <Switch
                                    aria-label={`Acceso de ${ROLE_LABELS[role]} a ${mod.label}`}
                                    checked={checked}
                                    disabled={isBusy}
                                    onCheckedChange={(next) => {
                                      void handleToggle(role, mod.key, next)
                                    }}
                                  />
                                  <span
                                    aria-hidden="true"
                                    title={
                                      isModified
                                        ? 'Modificado respecto al valor por defecto'
                                        : undefined
                                    }
                                    className={
                                      isModified
                                        ? 'size-1.5 rounded-full bg-primary'
                                        : 'size-1.5 rounded-full bg-transparent'
                                    }
                                  />
                                </div>
                              </TableCell>
                            )
                          })}
                        </TableRow>
                      )
                    })}
                  </Fragment>
                ))}
              </TableBody>
            </Table>
          </div>
        </Card>
      )}

      {/* Confirmación para restablecer */}
      <AlertDialog open={resetDialogOpen} onOpenChange={setResetDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Restablecer permisos por defecto?</AlertDialogTitle>
            <AlertDialogDescription>
              Se eliminarán todas las personalizaciones de módulos para{' '}
              <strong>{activeOrg?.name ?? 'esta empresa'}</strong> y cada rol volverá a sus accesos
              predeterminados.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={resetPermissions.isPending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={resetPermissions.isPending}
              onClick={(event) => {
                event.preventDefault()
                void handleConfirmReset()
              }}
            >
              {resetPermissions.isPending ? 'Restableciendo...' : 'Restablecer'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

export { RolePermissionsPage as Component }
