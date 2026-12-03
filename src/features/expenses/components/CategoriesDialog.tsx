import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2, Plus, Trash2 } from 'lucide-react'
import { useForm, useWatch } from 'react-hook-form'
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
import { Separator } from '@/components/ui/separator'
import {
  DEFAULT_EXPENSE_CATEGORY_COLOR,
  EXPENSE_CATEGORY_PRESET_COLORS,
  getErrorMessage,
  type ExpenseCategory,
} from '@/domain'
import { cn } from '@/lib/utils'
import { useCreateExpenseCategoryMutation, useDeleteExpenseCategoryMutation } from '../queries'
import { expenseCategorySchema, type ExpenseCategoryFormValues } from '../schemas'

interface CategoriesDialogProps {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly categories: readonly ExpenseCategory[]
}

/**
 * Diálogo para listar, agregar y eliminar categorías de egresos (≈ `CategoryDialog` en Flutter).
 */
export function CategoriesDialog({ open, onOpenChange, categories }: CategoriesDialogProps) {
  const createCategory = useCreateExpenseCategoryMutation()
  const deleteCategory = useDeleteExpenseCategoryMutation()

  const [showForm, setShowForm] = useState(false)
  const [categoryToDelete, setCategoryToDelete] = useState<ExpenseCategory | null>(null)

  const {
    register,
    control,
    handleSubmit,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ExpenseCategoryFormValues>({
    resolver: zodResolver(expenseCategorySchema),
    defaultValues: {
      name: '',
      color: DEFAULT_EXPENSE_CATEGORY_COLOR,
    },
  })

  const selectedColor = useWatch({ control, name: 'color' })

  // En lugar de `useEffect` para limpiar al cerrar (evita renders en cascada),
  // limpiamos el estado directamente en el manejador de cierre del `Dialog`.
  const handleDialogOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setShowForm(false)
      reset({ name: '', color: DEFAULT_EXPENSE_CATEGORY_COLOR })
    }
    onOpenChange(nextOpen)
  }

  const onSubmit = async (values: ExpenseCategoryFormValues) => {
    try {
      await createCategory.mutateAsync({
        name: values.name.trim(),
        color: values.color,
      })
      toast.success('Categoría agregada', { description: values.name.trim() })
      reset({ name: '', color: DEFAULT_EXPENSE_CATEGORY_COLOR })
      setShowForm(false)
    } catch (err) {
      toast.error('No se pudo agregar', { description: getErrorMessage(err) })
    }
  }

  const handleDeleteConfirm = async () => {
    if (!categoryToDelete) return
    const target = categoryToDelete
    try {
      await deleteCategory.mutateAsync(target.id)
      toast.success('Categoría eliminada', { description: target.name })
      setCategoryToDelete(null)
    } catch (err) {
      toast.error('No se pudo eliminar', { description: getErrorMessage(err) })
    }
  }

  return (
    <>
      <Dialog open={open} onOpenChange={handleDialogOpenChange}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Gestionar categorías</DialogTitle>
            <DialogDescription>
              Organiza tus egresos por categoría y color para facilitar los reportes.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            {categories.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No hay categorías. Agrega una a continuación.
              </p>
            ) : (
              <div className="space-y-2">
                {categories.map((cat) => (
                  <div
                    key={cat.id}
                    className="flex items-center gap-2.5 rounded-md border border-border bg-muted/40 px-3 py-2"
                  >
                    <span
                      aria-hidden="true"
                      className="size-3 shrink-0 rounded-full"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
                      {cat.name}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Eliminar categoría ${cat.name}`}
                      onClick={() => setCategoryToDelete(cat)}
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}

            <Separator />

            {!showForm ? (
              <div>
                <Button type="button" variant="outline" size="sm" onClick={() => setShowForm(true)}>
                  <Plus className="size-4" />
                  Nueva categoría
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="category-name">Nombre *</Label>
                  <Input
                    id="category-name"
                    placeholder="Ej. Servicios externos"
                    disabled={isSubmitting}
                    {...register('name')}
                  />
                  {errors.name?.message && (
                    <p role="alert" className="text-xs text-destructive">
                      {errors.name.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label>Color</Label>
                  <div
                    role="radiogroup"
                    aria-label="Color de la categoría"
                    className="flex flex-wrap gap-2"
                  >
                    {EXPENSE_CATEGORY_PRESET_COLORS.map((hex) => {
                      const active = selectedColor === hex
                      return (
                        <button
                          key={hex}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          aria-label={`Color ${hex}`}
                          disabled={isSubmitting}
                          onClick={() => setValue('color', hex, { shouldValidate: true })}
                          className={cn(
                            'size-7 cursor-pointer rounded-full transition-transform',
                            active && 'ring-2 ring-foreground ring-offset-2 ring-offset-background',
                          )}
                          style={{ backgroundColor: hex }}
                        />
                      )
                    })}
                  </div>
                </div>

                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={isSubmitting}
                    onClick={() => {
                      setShowForm(false)
                      reset({ name: '', color: DEFAULT_EXPENSE_CATEGORY_COLOR })
                    }}
                  >
                    Cancelar
                  </Button>
                  <Button type="submit" size="sm" disabled={isSubmitting}>
                    {isSubmitting ? (
                      <>
                        <Loader2 className="size-3.5 animate-spin" />
                        <span>Guardando…</span>
                      </>
                    ) : (
                      'Agregar'
                    )}
                  </Button>
                </div>
              </form>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => handleDialogOpenChange(false)}>
              Cerrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={Boolean(categoryToDelete)}
        onOpenChange={(next) => {
          if (!next && !deleteCategory.isPending) setCategoryToDelete(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar «{categoryToDelete?.name}»?</AlertDialogTitle>
            <AlertDialogDescription>
              Si hay egresos con esta categoría, no se podrá eliminar.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteCategory.isPending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={deleteCategory.isPending}
              onClick={(event) => {
                event.preventDefault()
                void handleDeleteConfirm()
              }}
            >
              {deleteCategory.isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>Eliminando…</span>
                </>
              ) : (
                'Eliminar categoría'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
