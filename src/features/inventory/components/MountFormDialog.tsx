import { useEffect } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { AlertCircle, Loader2 } from 'lucide-react'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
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
import { getErrorMessage, type Branch, type Mount } from '@/domain'
import { useCreateMountMutation, useUpdateMountMutation } from '../queries'
import { mountFormSchema, type MountFormValues } from '../schemas'

const NO_BRANCH = '__none__'

function buildMountDefaults(mount: Mount | null): MountFormValues {
  return {
    brand: mount?.brand ?? '',
    model: mount?.model ?? '',
    color: mount?.color ?? '',
    barcode: mount?.barcode ?? '',
    description: mount?.description ?? '',
    price: mount ? mount.price.toFixed(2) : '',
    stock: mount ? String(mount.stock) : '',
    branchName: mount?.branchName ? mount.branchName : NO_BRANCH,
  }
}

interface MountFormDialogProps {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly mount: Mount | null
  readonly branches: readonly Branch[]
}

/** Diálogo de alta/edición de armazón (≈ `_MountForm` en `oftal_web`). */
export function MountFormDialog({ open, onOpenChange, mount, branches }: MountFormDialogProps) {
  const createMount = useCreateMountMutation()
  const updateMount = useUpdateMountMutation()
  const isEditing = Boolean(mount)

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<MountFormValues>({
    resolver: zodResolver(mountFormSchema),
    defaultValues: buildMountDefaults(mount),
  })

  useEffect(() => {
    if (open) {
      reset(buildMountDefaults(mount))
    }
  }, [open, mount, reset])

  const selectableBranches = branches.filter(
    (b) => b.active || (mount?.branchName && b.name === mount.branchName),
  )

  const onSubmit = async (values: MountFormValues) => {
    const payload = {
      brand: values.brand.trim(),
      model: values.model.trim(),
      color: values.color.trim(),
      barcode: values.barcode.trim(),
      description: values.description.trim(),
      price: Number(values.price),
      stock: Number.parseInt(values.stock, 10),
      branchName: values.branchName === NO_BRANCH ? '' : values.branchName,
    }

    try {
      if (mount) {
        await updateMount.mutateAsync({ id: mount.id, ...payload })
        toast.success('Armazón actualizado')
      } else {
        await createMount.mutateAsync(payload)
        toast.success('Armazón creado')
      }
      onOpenChange(false)
    } catch (err) {
      setError('root', { message: getErrorMessage(err) })
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !isSubmitting && onOpenChange(next)}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Editar armazón' : 'Nuevo armazón'}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? 'Actualiza el precio, existencias o datos del armazón.'
              : 'Agrega un nuevo armazón al inventario.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          {errors.root?.message && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>{errors.root.message}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="mount-brand">Marca *</Label>
              <Input
                id="mount-brand"
                placeholder="Ej. RAY-BAN"
                disabled={isSubmitting}
                {...register('brand')}
              />
              {errors.brand?.message && (
                <p role="alert" className="text-xs text-destructive">
                  {errors.brand.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="mount-model">Modelo *</Label>
              <Input
                id="mount-model"
                placeholder="Ej. RB2140"
                disabled={isSubmitting}
                {...register('model')}
              />
              {errors.model?.message && (
                <p role="alert" className="text-xs text-destructive">
                  {errors.model.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="mount-color">Color</Label>
              <Input
                id="mount-color"
                placeholder="Ej. Negro"
                disabled={isSubmitting}
                {...register('color')}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="mount-barcode">Código de barras</Label>
              <Input
                id="mount-barcode"
                placeholder="Ej. 7501234567890"
                disabled={isSubmitting}
                {...register('barcode')}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="mount-description">Descripción (opcional)</Label>
            <Input
              id="mount-description"
              placeholder="Ej. Acetato completo"
              disabled={isSubmitting}
              {...register('description')}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="mount-price">Precio *</Label>
              <Input
                id="mount-price"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                placeholder="0.00"
                disabled={isSubmitting}
                {...register('price')}
              />
              {errors.price?.message && (
                <p role="alert" className="text-xs text-destructive">
                  {errors.price.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="mount-stock">Existencias *</Label>
              <Input
                id="mount-stock"
                type="number"
                inputMode="numeric"
                step="1"
                min="0"
                placeholder="0"
                disabled={isSubmitting}
                {...register('stock')}
              />
              {errors.stock?.message && (
                <p role="alert" className="text-xs text-destructive">
                  {errors.stock.message}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="mount-branch">Sucursal</Label>
            <Controller
              control={control}
              name="branchName"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange} disabled={isSubmitting}>
                  <SelectTrigger id="mount-branch" aria-label="Sucursal" className="w-full">
                    <SelectValue placeholder="Sin sucursal" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NO_BRANCH}>Sin sucursal</SelectItem>
                    {selectableBranches.map((branch) => (
                      <SelectItem key={branch.id} value={branch.name}>
                        {branch.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>Guardando…</span>
                </>
              ) : isEditing ? (
                'Guardar cambios'
              ) : (
                'Registrar'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
