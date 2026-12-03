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
import { getErrorMessage, type Sale } from '@/domain'
import { useUpdateSaleDateMutation } from '../queries'
import { changeSaleDateSchema, type ChangeSaleDateFormValues } from '../schemas'

function getInitialSaleDate(sale: Sale | null): string {
  const iso = sale?.updatedDate?.slice(0, 10)
  if (iso && /^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    return iso
  }
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

interface ChangeDateDialogProps {
  readonly sale: Sale | null
  readonly onClose: () => void
}

/**
 * Diálogo para cambiar `fecha_actualizada` de una venta (≈ `ChangeDateDialog` en Flutter).
 * El permiso se valida doblemente: en UI (`puede_cambiar_fecha` + `app_config`) y en RLS.
 */
export function ChangeDateDialog({ sale, onClose }: ChangeDateDialogProps) {
  const updateDate = useUpdateSaleDateMutation()

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ChangeSaleDateFormValues>({
    resolver: zodResolver(changeSaleDateSchema),
    defaultValues: { date: getInitialSaleDate(sale) },
  })

  useEffect(() => {
    if (sale) {
      reset({ date: getInitialSaleDate(sale) })
    }
  }, [sale, reset])

  if (!sale) return null

  const onSubmit = async (values: ChangeSaleDateFormValues) => {
    try {
      await updateDate.mutateAsync({ saleId: sale.id, date: values.date })
      toast.success('Fecha actualizada', {
        description: `Folio ${sale.folio || sale.id}`,
      })
      onClose()
    } catch (err) {
      setError('root', { message: getErrorMessage(err) })
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !isSubmitting && onClose()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Cambiar fecha</DialogTitle>
          <DialogDescription>
            Folio <span className="font-mono font-medium text-foreground">{sale.folio || '—'}</span>
            .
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
            <Label htmlFor="change-sale-date">Fecha nueva *</Label>
            <Input
              id="change-sale-date"
              type="date"
              disabled={isSubmitting}
              {...register('date')}
            />
            {errors.date?.message && (
              <p role="alert" className="text-xs text-destructive">
                {errors.date.message}
              </p>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" disabled={isSubmitting} onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>Guardando…</span>
                </>
              ) : (
                'Guardar'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
