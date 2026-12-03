import { useEffect, useMemo } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  AlertCircle,
  Banknote,
  Briefcase,
  CheckCircle2,
  CircleDashed,
  CreditCard,
  Landmark,
  Loader2,
  Smartphone,
} from 'lucide-react'
import { useForm, useWatch } from 'react-hook-form'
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
  getErrorMessage,
  PAYMENT_METHOD_LABELS,
  PAYMENT_METHODS,
  type PaymentMethod,
  type Sale,
} from '@/domain'
import { formatCurrency } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useRegisterPaymentMutation } from '../queries'
import { createRegisterPaymentSchema, type RegisterPaymentFormValues } from '../schemas'

const PAYMENT_METHOD_ICONS: Readonly<Record<PaymentMethod, typeof Banknote>> = {
  efectivo: Banknote,
  tarjeta: CreditCard,
  transferencia: Landmark,
  yape: Smartphone,
  nomina: Briefcase,
  otro: CircleDashed,
}

function getTodayIsoLocal(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

interface RegisterPaymentDialogProps {
  readonly sale: Sale | null
  readonly onClose: () => void
}

/**
 * Diálogo para registrar un abono vía RPC `register_payment` (≈ `RegisterPaymentDialog` en Flutter).
 * Usa `react-hook-form` + `zod` con recálculo reactivo del saldo restante (`useWatch`).
 */
export function RegisterPaymentDialog({ sale, onClose }: RegisterPaymentDialogProps) {
  const registerPayment = useRegisterPaymentMutation()
  const maxBalance = sale?.balanceDue ?? 0

  const schema = useMemo(() => createRegisterPaymentSchema(maxBalance), [maxBalance])

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterPaymentFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      amount: maxBalance.toFixed(2),
      method: 'efectivo',
      date: getTodayIsoLocal(),
    },
  })

  // `useEffect` al cambiar `sale`: reinicia los campos cuando se abre el diálogo para otra venta.
  useEffect(() => {
    if (sale) {
      reset({
        amount: sale.balanceDue.toFixed(2),
        method: 'efectivo',
        date: getTodayIsoLocal(),
      })
    }
  }, [sale, reset])

  // `useWatch` suscribe solo a estos campos para actualizar el banner en vivo sin re-crear handlers.
  const watchedAmount = useWatch({ control, name: 'amount' })
  const watchedMethod = useWatch({ control, name: 'method' })

  if (!sale) return null

  const numericAmount = Number(watchedAmount)
  const safeAmount = Number.isFinite(numericAmount) && numericAmount > 0 ? numericAmount : 0
  const remainingAfterPayment = Math.max(0, sale.balanceDue - safeAmount)

  const onSubmit = async (values: RegisterPaymentFormValues) => {
    try {
      await registerPayment.mutateAsync({
        saleId: sale.id,
        amount: Number(values.amount),
        date: values.date,
        method: values.method,
      })
      toast.success('Abono registrado', {
        description: sale.patientName || `Folio ${sale.folio}`,
      })
      onClose()
    } catch (err) {
      setError('root', { message: getErrorMessage(err) })
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !isSubmitting && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Registrar abono</DialogTitle>
          <DialogDescription>
            <span className="font-mono font-medium text-foreground">{sale.folio || '—'}</span> ·
            saldo actual{' '}
            <span className="font-semibold text-foreground tabular-nums">
              {formatCurrency(sale.balanceDue)}
            </span>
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

          {/* Importe */}
          <div className="space-y-1.5">
            <Label htmlFor="payment-amount">Importe *</Label>
            <Input
              id="payment-amount"
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0.01"
              max={sale.balanceDue}
              disabled={isSubmitting}
              {...register('amount')}
            />
            <p className="text-xs text-muted-foreground">Por defecto, el saldo completo.</p>
            {errors.amount?.message && (
              <p role="alert" className="text-xs text-destructive">
                {errors.amount.message}
              </p>
            )}
          </div>

          {/* Método de pago (cuadrícula de 6 botones como en CheckoutStep y Flutter) */}
          <div className="space-y-1.5">
            <Label>Método de pago</Label>
            <div role="radiogroup" aria-label="Método de pago" className="grid grid-cols-3 gap-2">
              {PAYMENT_METHODS.map((method) => {
                const Icon = PAYMENT_METHOD_ICONS[method]
                const selected = watchedMethod === method
                return (
                  <button
                    key={method}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    disabled={isSubmitting}
                    onClick={() => setValue('method', method, { shouldValidate: true })}
                    className={cn(
                      'flex flex-col items-center gap-1 rounded-md border px-2 py-2.5 text-xs font-medium transition-colors',
                      selected
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-input bg-background text-muted-foreground hover:bg-muted/60 hover:text-foreground',
                    )}
                  >
                    <Icon className="size-4" />
                    <span>{PAYMENT_METHOD_LABELS[method]}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Fecha */}
          <div className="space-y-1.5">
            <Label htmlFor="payment-date">Fecha *</Label>
            <Input id="payment-date" type="date" disabled={isSubmitting} {...register('date')} />
            {errors.date?.message && (
              <p role="alert" className="text-xs text-destructive">
                {errors.date.message}
              </p>
            )}
          </div>

          {/* Vista previa del estado resultante */}
          <div className="flex items-start gap-2 rounded-md border border-primary/20 bg-primary/10 px-3 py-2.5 text-xs text-primary">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
            <span>
              Con este pago la venta quedará{' '}
              <strong className="font-semibold">
                {remainingAfterPayment <= 0.005
                  ? 'Pagada'
                  : `${formatCurrency(remainingAfterPayment)} de saldo`}
              </strong>
              .
            </span>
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
                `Registrar ${formatCurrency(safeAmount)}`
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
