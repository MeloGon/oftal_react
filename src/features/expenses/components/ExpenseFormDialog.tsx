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
import { Textarea } from '@/components/ui/textarea'
import {
  getErrorMessage,
  PAYMENT_METHOD_LABELS,
  PAYMENT_METHODS,
  type Branch,
  type Expense,
  type ExpenseCategory,
  type PaymentMethod,
} from '@/domain'
import { useAuthStore } from '@/stores/auth-store'
import { useCreateExpenseMutation, useUpdateExpenseMutation } from '../queries'
import { expenseFormSchema, type ExpenseFormValues } from '../schemas'

const NONE_CATEGORY = '__none__'
const GLOBAL_BRANCH = '__global__'

function getTodayIsoLocal(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

function normalizeMethod(value: string | null | undefined): PaymentMethod {
  const normalized = (value ?? '').toLowerCase()
  if ((PAYMENT_METHODS as readonly string[]).includes(normalized)) {
    return normalized as PaymentMethod
  }
  return 'efectivo'
}

function buildDefaults(expense: Expense | null): ExpenseFormValues {
  return {
    date: expense?.date?.slice(0, 10) || getTodayIsoLocal(),
    amount: expense ? expense.amount.toFixed(2) : '',
    categoryId:
      expense?.categoryId !== null && expense?.categoryId !== undefined
        ? String(expense.categoryId)
        : NONE_CATEGORY,
    paymentMethod: normalizeMethod(expense?.paymentMethod),
    description: expense?.description ?? '',
    receipt: expense?.receipt ?? '',
    branchName: expense?.branchName ?? GLOBAL_BRANCH,
    notes: expense?.notes ?? '',
  }
}

interface ExpenseFormDialogProps {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly expense: Expense | null
  readonly categories: readonly ExpenseCategory[]
  readonly branches: readonly Branch[]
}

/**
 * Diálogo para registrar o editar un egreso (≈ `ExpenseFormDialog` en `oftal_web`).
 * Usa `Controller` para conectar los `Select` de shadcn con `react-hook-form` + `zod`.
 */
export function ExpenseFormDialog({
  open,
  onOpenChange,
  expense,
  categories,
  branches,
}: ExpenseFormDialogProps) {
  const profileName = useAuthStore((state) => state.profile?.name ?? null)
  const createExpense = useCreateExpenseMutation()
  const updateExpense = useUpdateExpenseMutation()

  const isEditing = Boolean(expense)

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ExpenseFormValues>({
    resolver: zodResolver(expenseFormSchema),
    defaultValues: buildDefaults(expense),
  })

  // Sincroniza los valores cada vez que el diálogo se abre con otro egreso (o en blanco para alta).
  useEffect(() => {
    if (open) {
      reset(buildDefaults(expense))
    }
  }, [open, expense, reset])

  // Sucursales activas + la sucursal actual del egreso si fuera una sucursal cerrada.
  const selectableBranches = branches.filter(
    (b) => b.active || (expense?.branchName && b.name === expense.branchName),
  )

  const onSubmit = async (values: ExpenseFormValues) => {
    const categoryId =
      values.categoryId === NONE_CATEGORY ? null : Number.parseInt(values.categoryId, 10)
    const branchName = values.branchName === GLOBAL_BRANCH ? null : values.branchName
    const payload = {
      date: values.date,
      categoryId: Number.isInteger(categoryId) ? categoryId : null,
      description: values.description.trim(),
      amount: Number(values.amount),
      paymentMethod: values.paymentMethod,
      receipt: values.receipt.trim() || null,
      branchName,
      notes: values.notes.trim() || null,
    }

    try {
      if (expense) {
        await updateExpense.mutateAsync({ id: expense.id, ...payload })
        toast.success('Egreso actualizado')
      } else {
        await createExpense.mutateAsync({
          ...payload,
          registeredBy: profileName,
        })
        toast.success('Egreso registrado')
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
          <DialogTitle>{isEditing ? 'Editar egreso' : 'Nuevo egreso'}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? 'Actualiza los datos del gasto registrado.'
              : 'Registra un gasto operativo y asígnalo a una sucursal o como gasto global.'}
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

          {/* Fecha y Monto */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="expense-date">Fecha *</Label>
              <Input id="expense-date" type="date" disabled={isSubmitting} {...register('date')} />
              {errors.date?.message && (
                <p role="alert" className="text-xs text-destructive">
                  {errors.date.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="expense-amount">Monto *</Label>
              <Input
                id="expense-amount"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0.01"
                placeholder="0.00"
                disabled={isSubmitting}
                {...register('amount')}
              />
              {errors.amount?.message && (
                <p role="alert" className="text-xs text-destructive">
                  {errors.amount.message}
                </p>
              )}
            </div>
          </div>

          {/* Categoría y Método de pago */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="expense-category">Categoría</Label>
              <Controller
                control={control}
                name="categoryId"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={isSubmitting}
                  >
                    <SelectTrigger id="expense-category" aria-label="Categoría" className="w-full">
                      <SelectValue placeholder="Sin categoría" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE_CATEGORY}>Sin categoría</SelectItem>
                      {categories.map((cat) => (
                        <SelectItem key={cat.id} value={String(cat.id)}>
                          <span className="inline-flex items-center gap-2">
                            <span
                              aria-hidden="true"
                              className="size-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: cat.color }}
                            />
                            <span>{cat.name}</span>
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="expense-method">Método de pago</Label>
              <Controller
                control={control}
                name="paymentMethod"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={isSubmitting}
                  >
                    <SelectTrigger
                      id="expense-method"
                      aria-label="Método de pago"
                      className="w-full"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PAYMENT_METHODS.map((method) => (
                        <SelectItem key={method} value={method}>
                          {PAYMENT_METHOD_LABELS[method]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          </div>

          {/* Descripción */}
          <div className="space-y-1.5">
            <Label htmlFor="expense-description">Descripción *</Label>
            <Input
              id="expense-description"
              placeholder="Ej. Pago de luz"
              disabled={isSubmitting}
              {...register('description')}
            />
            {errors.description?.message && (
              <p role="alert" className="text-xs text-destructive">
                {errors.description.message}
              </p>
            )}
          </div>

          {/* Comprobante y Sucursal */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="expense-receipt">Comprobante (opcional)</Label>
              <Input
                id="expense-receipt"
                placeholder="N.° de factura o recibo"
                disabled={isSubmitting}
                {...register('receipt')}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="expense-branch">Sucursal</Label>
              <Controller
                control={control}
                name="branchName"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={isSubmitting}
                  >
                    <SelectTrigger id="expense-branch" aria-label="Sucursal" className="w-full">
                      <SelectValue placeholder="Global" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={GLOBAL_BRANCH}>Global</SelectItem>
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
          </div>

          {/* Notas */}
          <div className="space-y-1.5">
            <Label htmlFor="expense-notes">Notas (opcional)</Label>
            <Textarea
              id="expense-notes"
              rows={2}
              placeholder="Observaciones adicionales…"
              disabled={isSubmitting}
              {...register('notes')}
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
