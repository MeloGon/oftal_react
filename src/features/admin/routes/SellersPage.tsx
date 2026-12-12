import { useMemo, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Building2, Info, Pencil, Plus, UserCheck } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { getErrorMessage, hasRole, type ManagedSeller, type OrganizationSummary } from '@/domain'
import { useAuthStore } from '@/stores/auth-store'
import {
  useCreateSellerMutation,
  useManagedSellersQuery,
  usePermissionOrganizationsQuery,
  useUpdateSellerMutation,
} from '../queries'
import { sellerFormSchema, type SellerFormValues } from '../schemas'

const EMPTY_SELLERS: readonly ManagedSeller[] = []
const EMPTY_ORGANIZATIONS: readonly OrganizationSummary[] = []

interface SellerDialogProps {
  readonly open: boolean
  readonly mode: 'create' | 'edit'
  readonly initialName?: string
  readonly companyName?: string
  readonly onOpenChange: (open: boolean) => void
  readonly onSubmit: (name: string) => Promise<void>
}

function SellerFormDialog({
  open,
  mode,
  initialName = '',
  companyName,
  onOpenChange,
  onSubmit,
}: SellerDialogProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<SellerFormValues>({
    resolver: zodResolver(sellerFormSchema),
    values: { name: initialName },
  })

  const handleClose = (nextOpen: boolean) => {
    if (!nextOpen) {
      reset({ name: '' })
    }
    onOpenChange(nextOpen)
  }

  const submit = handleSubmit(async (values) => {
    await onSubmit(values.name)
    handleClose(false)
  })

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{mode === 'create' ? 'Nuevo vendedor' : 'Editar vendedor'}</DialogTitle>
          <DialogDescription>
            {mode === 'create'
              ? companyName
                ? `Se agregará como vendedor activo en ${companyName}.`
                : 'Se agregará al catálogo de vendedores activos.'
              : 'Cambia el nombre visible en el catálogo (las ventas anteriores conservan su registro histórico).'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="seller-name">Nombre del vendedor</Label>
            <Input
              id="seller-name"
              placeholder="Ej. Mitzi"
              autoFocus
              disabled={isSubmitting}
              aria-invalid={Boolean(errors.name)}
              {...register('name')}
            />
            {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={() => handleClose(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting
                ? 'Guardando...'
                : mode === 'create'
                  ? 'Crear vendedor'
                  : 'Guardar cambios'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function SellersSkeleton() {
  return (
    <Card className="gap-0 overflow-hidden py-0">
      <div className="divide-y divide-border">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4 px-5 py-4">
            <div className="flex items-center gap-3">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
            <div className="flex items-center gap-3">
              <Skeleton className="h-5 w-9 rounded-full" />
              <Skeleton className="size-8 rounded-md" />
            </div>
          </div>
        ))}
      </div>
    </Card>
  )
}

/**
 * Pantalla de administración de Vendedores (catálogo independiente de cuentas `perfiles`).
 * - `megadmin` cuenta con selector de **Empresa** para ver y administrar los vendedores de cada
 *   organización (mismo patrón que `RolePermissionsPage`).
 * - El resto de roles con acceso ve directamente los vendedores de su propia empresa (RLS).
 */
export function SellersPage() {
  const profile = useAuthStore((state) => state.profile)
  const isMegadmin = hasRole(profile?.role, 'megadmin')

  const sellersQuery = useManagedSellersQuery()
  const organizationsQuery = usePermissionOrganizationsQuery()
  const createSeller = useCreateSellerMutation()
  const updateSeller = useUpdateSellerMutation()

  const sellers = sellersQuery.data ?? EMPTY_SELLERS
  const organizations = organizationsQuery.data ?? EMPTY_ORGANIZATIONS

  const [selectedOrgId, setSelectedOrgId] = useState<string | null>(null)
  const [savingId, setSavingId] = useState<number | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<ManagedSeller | null>(null)

  // Para megadmin derivamos la empresa activa (selección manual → empresa del perfil → primera).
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
    if (!isMegadmin || !activeOrgId) {
      return sellers
    }
    return sellers.filter((seller) => seller.companyId === activeOrgId)
  }, [isMegadmin, activeOrgId, sellers])

  const activeCount = useMemo(
    () => visibleSellers.filter((seller) => seller.active).length,
    [visibleSellers],
  )
  const inactiveCount = visibleSellers.length - activeCount

  const handleToggleActive = async (seller: ManagedSeller, nextActive: boolean) => {
    setSavingId(seller.id)
    try {
      await updateSeller.mutateAsync({ id: seller.id, active: nextActive })
      toast.success(nextActive ? `${seller.name} activado` : `${seller.name} desactivado`)
    } catch (err) {
      toast.error('No se pudo actualizar el estado', { description: getErrorMessage(err) })
    } finally {
      setSavingId(null)
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Selector de empresa (megadmin) o encabezado con resumen + botón Nuevo vendedor */}
      {isMegadmin ? (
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
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {activeOrgName && (
              <Badge variant="outline" className="gap-1.5">
                <Building2 className="size-3" />
                <span>{activeOrgName}</span>
              </Badge>
            )}
            <Badge variant="default">{activeCount} activos</Badge>
            <Badge variant="secondary">{inactiveCount} inactivos</Badge>
          </div>

          <Button type="button" size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="size-4" />
            <span>Nuevo vendedor</span>
          </Button>
        </div>
      )}

      {/* Nota informativa */}
      <div className="flex items-start gap-3 rounded-lg border border-border bg-muted/40 px-4 py-3 text-xs text-muted-foreground">
        <Info className="mt-0.5 size-4 shrink-0 text-primary" />
        <p className="leading-relaxed">
          Los vendedores son independientes de las cuentas de inicio de sesión. Desactivar un
          vendedor lo oculta de <strong className="text-foreground">Nueva venta</strong> y del
          filtro principal de <strong className="text-foreground">Historial de ventas</strong> sin
          borrar ni modificar sus ventas pasadas.
        </p>
      </div>

      {(sellersQuery.isError || (isMegadmin && organizationsQuery.isError)) && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 p-3.5 text-sm text-destructive"
        >
          {getErrorMessage(sellersQuery.error ?? organizationsQuery.error)}
        </div>
      )}

      {sellersQuery.isPending || (isMegadmin && organizationsQuery.isPending) ? (
        <SellersSkeleton />
      ) : visibleSellers.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-2 py-8 text-center">
            <UserCheck className="size-6 text-muted-foreground" />
            <p className="text-sm font-medium text-foreground">Sin vendedores registrados</p>
            <p className="text-xs text-muted-foreground">
              {activeOrgName
                ? `Aún no hay vendedores registrados en ${activeOrgName}.`
                : 'Agrega tu primer vendedor para seleccionarlo al registrar ventas.'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card className="gap-0 overflow-hidden py-0">
          <div className="divide-y divide-border">
            {visibleSellers.map((seller) => {
              const isSaving = savingId === seller.id
              return (
                <div
                  key={seller.id}
                  className="flex items-center justify-between gap-4 px-5 py-3.5"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={
                        seller.active
                          ? 'truncate text-sm font-medium text-foreground'
                          : 'truncate text-sm text-muted-foreground line-through'
                      }
                    >
                      {seller.name}
                    </span>
                    <Badge variant={seller.active ? 'default' : 'secondary'}>
                      {seller.active ? 'Activo' : 'Inactivo'}
                    </Badge>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    <Switch
                      aria-label={`Estado activo de ${seller.name}`}
                      checked={seller.active}
                      disabled={isSaving}
                      onCheckedChange={(next) => {
                        void handleToggleActive(seller, next)
                      }}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Editar vendedor ${seller.name}`}
                      disabled={isSaving}
                      onClick={() => setEditTarget(seller)}
                    >
                      <Pencil className="size-4" />
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        </Card>
      )}

      {/* Diálogo crear vendedor */}
      <SellerFormDialog
        open={createOpen}
        mode="create"
        companyName={activeOrgName}
        onOpenChange={setCreateOpen}
        onSubmit={async (name) => {
          try {
            await createSeller.mutateAsync({
              name,
              companyId: activeOrgId ?? undefined,
            })
            toast.success('Vendedor creado')
          } catch (err) {
            toast.error('No se pudo crear el vendedor', { description: getErrorMessage(err) })
            throw err
          }
        }}
      />

      {/* Diálogo renombrar vendedor */}
      <SellerFormDialog
        open={editTarget !== null}
        mode="edit"
        initialName={editTarget?.name ?? ''}
        onOpenChange={(open) => {
          if (!open) setEditTarget(null)
        }}
        onSubmit={async (name) => {
          if (!editTarget) return
          try {
            await updateSeller.mutateAsync({ id: editTarget.id, name })
            toast.success('Vendedor actualizado')
          } catch (err) {
            toast.error('No se pudo actualizar el vendedor', { description: getErrorMessage(err) })
            throw err
          }
        }}
      />
    </div>
  )
}

export { SellersPage as Component }
