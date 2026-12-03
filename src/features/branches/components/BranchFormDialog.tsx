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
import { getErrorMessage, type Branch } from '@/domain'
import { useCreateBranchMutation, useUpdateBranchMutation } from '../queries'
import { branchNameFormSchema, type BranchNameFormValues } from '../schemas'

interface BranchFormDialogProps {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly branch: Branch | null
  readonly companyId?: string
}

/** Diálogo para crear o renombrar una sucursal (≈ `_BranchForm` en `oftal_web`). */
export function BranchFormDialog({ open, onOpenChange, branch, companyId }: BranchFormDialogProps) {
  const createBranch = useCreateBranchMutation()
  const updateBranch = useUpdateBranchMutation()
  const isEditing = Boolean(branch)

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<BranchNameFormValues>({
    resolver: zodResolver(branchNameFormSchema),
    defaultValues: { name: branch?.name ?? '' },
  })

  useEffect(() => {
    if (open) {
      reset({ name: branch?.name ?? '' })
    }
  }, [open, branch, reset])

  const onSubmit = async (values: BranchNameFormValues) => {
    const normalized = values.name.trim().toUpperCase()
    if (branch && normalized === branch.name) {
      onOpenChange(false)
      return
    }

    try {
      if (branch) {
        await updateBranch.mutateAsync({ id: branch.id, name: normalized })
        toast.success('Sucursal renombrada')
      } else {
        await createBranch.mutateAsync({ name: normalized, companyId })
        toast.success('Sucursal creada')
      }
      onOpenChange(false)
    } catch (err) {
      setError('root', { message: getErrorMessage(err) })
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !isSubmitting && onOpenChange(next)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Renombrar sucursal' : 'Nueva sucursal'}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? 'El nombre nuevo también se aplica a su historial.'
              : 'Agrega una nueva sucursal a la organización.'}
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
            <Label htmlFor="branch-name">Nombre *</Label>
            <Input
              id="branch-name"
              maxLength={60}
              disabled={isSubmitting}
              placeholder="Ej. SUCURSAL NORTE"
              {...register('name')}
            />
            <p className="text-xs text-muted-foreground">Se guarda en mayúsculas.</p>
            {errors.name?.message && (
              <p role="alert" className="text-xs text-destructive">
                {errors.name.message}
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
                'Renombrar'
              ) : (
                'Crear sucursal'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
