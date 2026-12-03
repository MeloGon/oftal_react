import { useEffect } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { AlertCircle, Loader2 } from 'lucide-react'
import { useForm } from 'react-hook-form'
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
import { getErrorMessage, type Resin } from '@/domain'
import { useCreateResinMutation, useUpdateResinMutation } from '../queries'
import { resinFormSchema, type ResinFormValues } from '../schemas'

function buildResinDefaults(resin: Resin | null): ResinFormValues {
  return {
    description: resin?.description ?? '',
    design: resin?.design ?? '',
    line: resin?.line ?? '',
    material: resin?.material ?? '',
    technology: resin?.technology ?? '',
    price: resin ? (resin.price ?? 0).toFixed(2) : '',
    internalPrice: resin ? (resin.internalPrice ?? 0).toFixed(2) : '',
    quantity: resin ? String(resin.quantity ?? 0) : '',
  }
}

interface ResinFormDialogProps {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly resin: Resin | null
}

/** Diálogo de alta/edición de resina/lente (≈ `_ResinForm` en `oftal_web`). */
export function ResinFormDialog({ open, onOpenChange, resin }: ResinFormDialogProps) {
  const createResin = useCreateResinMutation()
  const updateResin = useUpdateResinMutation()
  const isEditing = Boolean(resin)

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ResinFormValues>({
    resolver: zodResolver(resinFormSchema),
    defaultValues: buildResinDefaults(resin),
  })

  useEffect(() => {
    if (open) {
      reset(buildResinDefaults(resin))
    }
  }, [open, resin, reset])

  const onSubmit = async (values: ResinFormValues) => {
    const description = values.description.trim()
    const design = values.design.trim()
    const line = values.line.trim()
    const material = values.material.trim()
    const technology = values.technology.trim()
    // Campo `texto` concatenado usado por el buscador en Nueva venta (igual que Flutter).
    const text = [description, design, line, material, technology]
      .filter((part) => part.length > 0)
      .join(' ')

    const payload = {
      description,
      design,
      line,
      material,
      technology,
      text,
      price: Number(values.price),
      internalPrice: values.internalPrice.trim() ? Number(values.internalPrice) : 0,
      quantity: Number.parseInt(values.quantity, 10),
    }

    try {
      if (resin) {
        await updateResin.mutateAsync({ id: resin.id, ...payload })
        toast.success('Resina actualizada')
      } else {
        await createResin.mutateAsync(payload)
        toast.success('Resina creada')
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
          <DialogTitle>{isEditing ? 'Editar resina' : 'Nueva resina'}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? 'Modifica las especificaciones, precios o cantidad de esta resina.'
              : 'Registra una nueva resina oftálmica en el catálogo.'}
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

          <div className="space-y-1.5">
            <Label htmlFor="resin-description">Descripción *</Label>
            <Input
              id="resin-description"
              placeholder="Ej. Monofocal antirreflejante"
              disabled={isSubmitting}
              {...register('description')}
            />
            {errors.description?.message && (
              <p role="alert" className="text-xs text-destructive">
                {errors.description.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="resin-design">Diseño</Label>
              <Input
                id="resin-design"
                placeholder="Ej. Monofocal"
                disabled={isSubmitting}
                {...register('design')}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="resin-line">Línea</Label>
              <Input
                id="resin-line"
                placeholder="Ej. Estándar"
                disabled={isSubmitting}
                {...register('line')}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="resin-material">Material</Label>
              <Input
                id="resin-material"
                placeholder="Ej. CR-39"
                disabled={isSubmitting}
                {...register('material')}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="resin-technology">Tecnología</Label>
              <Input
                id="resin-technology"
                placeholder="Ej. Antirreflejante"
                disabled={isSubmitting}
                {...register('technology')}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="resin-price">Precio *</Label>
              <Input
                id="resin-price"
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
              <Label htmlFor="resin-internal-price">Precio interno</Label>
              <Input
                id="resin-internal-price"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                placeholder="0.00"
                disabled={isSubmitting}
                {...register('internalPrice')}
              />
              {errors.internalPrice?.message && (
                <p role="alert" className="text-xs text-destructive">
                  {errors.internalPrice.message}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="resin-quantity">Cantidad *</Label>
            <Input
              id="resin-quantity"
              type="number"
              inputMode="numeric"
              step="1"
              min="0"
              placeholder="0"
              disabled={isSubmitting}
              {...register('quantity')}
            />
            {errors.quantity?.message && (
              <p role="alert" className="text-xs text-destructive">
                {errors.quantity.message}
              </p>
            )}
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
