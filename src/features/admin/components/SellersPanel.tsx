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
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { getErrorMessage, type ManagedSeller } from '@/domain'
import {
  useCreateSellerMutation,
  useManagedSellersQuery,
  useUpdateSellerMutation,
} from '../queries'
import { sellerFormSchema, type SellerFormValues } from '../schemas'

const EMPTY_SELLERS: readonly ManagedSeller[] = []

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

export interface SellersPanelProps {
  /** Si se indica, filtra la lista a esa empresa y crea nuevos vendedores dentro de ella. */
  readonly organizationId?: string | null
  readonly organizationName?: string
  /** Muestra el badge con el nombre de la empresa junto a los contadores (útil en la vista standalone). */
  readonly showCompanyBadge?: boolean
  /** Si es `true`, oculta la barra superior de contadores + botón porque el padre ya la muestra. */
  readonly hideHeaderActions?: boolean
  /** Control externo opcional del diálogo de creación cuando `hideHeaderActions` es `true`. */
  readonly createOpenExternal?: boolean
  readonly onCreateOpenExternalChange?: (open: boolean) => void
}

/**
 * Panel reutilizable de catálogo de vendedores (usado en `SellersPage` y dentro del Hub de Empresas).
 * Los vendedores pertenecen a la empresa y pueden vender en cualquiera de sus sucursales.
 */
export function SellersPanel({
  organizationId,
  organizationName,
  showCompanyBadge = false,
  hideHeaderActions = false,
  createOpenExternal,
  onCreateOpenExternalChange,
}: SellersPanelProps) {
  const sellersQuery = useManagedSellersQuery()
  const createSeller = useCreateSellerMutation()
  const updateSeller = useUpdateSellerMutation()

  const sellers = sellersQuery.data ?? EMPTY_SELLERS

  const [savingId, setSavingId] = useState<number | null>(null)
  const [internalCreateOpen, setInternalCreateOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<ManagedSeller | null>(null)

  const createOpen = createOpenExternal ?? internalCreateOpen
  const setCreateOpen = onCreateOpenExternalChange ?? setInternalCreateOpen

  const visibleSellers = useMemo(() => {
    if (!organizationId) {
      return sellers
    }
    return sellers.filter((seller) => seller.companyId === organizationId)
  }, [organizationId, sellers])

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
    <div className="space-y-4">
      {!hideHeaderActions && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {showCompanyBadge && organizationName && (
              <Badge variant="outline" className="gap-1.5">
                <Building2 className="size-3" />
                <span>{organizationName}</span>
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

      <div className="flex items-start gap-3 rounded-lg border border-border bg-muted/40 px-4 py-3 text-xs text-muted-foreground">
        <Info className="mt-0.5 size-4 shrink-0 text-primary" />
        <p className="leading-relaxed">
          Los vendedores son independientes de las cuentas de inicio de sesión y pueden registrar
          ventas en cualquier sucursal de la empresa. Desactivar un vendedor lo oculta de{' '}
          <strong className="text-foreground">Nueva venta</strong> y del filtro principal de{' '}
          <strong className="text-foreground">Historial de ventas</strong> sin alterar sus ventas
          pasadas.
        </p>
      </div>

      {sellersQuery.isError && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 p-3.5 text-sm text-destructive"
        >
          {getErrorMessage(sellersQuery.error)}
        </div>
      )}

      {sellersQuery.isPending ? (
        <SellersSkeleton />
      ) : visibleSellers.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-2 py-8 text-center">
            <UserCheck className="size-6 text-muted-foreground" />
            <p className="text-sm font-medium text-foreground">Sin vendedores registrados</p>
            <p className="text-xs text-muted-foreground">
              {organizationName
                ? `Aún no hay vendedores registrados en ${organizationName}.`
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

      <SellerFormDialog
        open={createOpen}
        mode="create"
        companyName={organizationName}
        onOpenChange={setCreateOpen}
        onSubmit={async (name) => {
          try {
            await createSeller.mutateAsync({
              name,
              companyId: organizationId ?? undefined,
            })
            toast.success('Vendedor creado')
          } catch (err) {
            toast.error('No se pudo crear el vendedor', { description: getErrorMessage(err) })
            throw err
          }
        }}
      />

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
