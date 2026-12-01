import { useState } from 'react'
import { AlertCircle, Check, Loader2, Printer } from 'lucide-react'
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
import { getErrorMessage, getPaymentMethodLabel } from '@/domain'
import { formatCurrency, formatShortDate } from '@/lib/format'
import {
  getBalanceDue,
  getCartSubtotal,
  getTotalWithDiscount,
  type SellStoreState,
} from '@/stores/sell-store'
import { downloadSaleReceiptPdf, type SaleReceiptSnapshot } from '../receipt-pdf'

interface SalePreviewDialogProps {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly draft: SellStoreState
  readonly isSubmitting: boolean
  readonly submitError: string | null
  readonly onConfirm: () => void
}

export function SalePreviewDialog({
  open,
  onOpenChange,
  draft,
  isSubmitting,
  submitError,
  onConfirm,
}: SalePreviewDialogProps) {
  const subtotal = getCartSubtotal(draft.cart)
  const totalWithDiscount = getTotalWithDiscount(draft.cart, draft.discount)
  const balanceDue = getBalanceDue(draft.cart, draft.discount, draft.paidAmount)
  const methodLabel = draft.paymentMethod ? getPaymentMethodLabel(draft.paymentMethod) : null

  return (
    <Dialog open={open} onOpenChange={(next) => !isSubmitting && onOpenChange(next)}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Vista previa de la venta</DialogTitle>
          <DialogDescription>
            El folio y la fecha de registro definitivos se asignan al confirmar; esto no es el
            recibo para imprimir.
          </DialogDescription>
        </DialogHeader>

        {/* Borrador estilo ticket */}
        <div className="space-y-2.5 rounded-md border border-border bg-muted/30 p-4 font-mono text-xs text-foreground">
          <div className="text-center">
            <p className="font-semibold uppercase">{draft.branch || 'SUCURSAL'}</p>
            <p className="text-muted-foreground">NOTA DE VENTA · borrador</p>
          </div>

          <hr className="border-dashed border-border" />

          <div className="space-y-1">
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">Fecha</span>
              <span>{formatShortDate(draft.date) || draft.date}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">Vendedor</span>
              <span className="truncate">{draft.seller?.name ?? '—'}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">Paciente</span>
              <span className="truncate">{draft.patient?.name ?? '—'}</span>
            </div>
          </div>

          <hr className="border-dashed border-border" />

          <div className="space-y-1">
            {draft.cart.map((entry) => (
              <div key={entry.localId} className="flex justify-between gap-2">
                <span className="truncate">{entry.label}</span>
                <span className="shrink-0 tabular-nums">{formatCurrency(entry.line.price)}</span>
              </div>
            ))}
          </div>

          <hr className="border-dashed border-border" />

          <div className="space-y-1">
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="tabular-nums">{formatCurrency(subtotal)}</span>
            </div>
            {draft.discount > 0 && (
              <div className="flex justify-between gap-2">
                <span className="truncate text-muted-foreground">
                  Descuento{draft.discountReason.trim() ? ` (${draft.discountReason.trim()})` : ''}
                </span>
                <span className="shrink-0 tabular-nums">−{formatCurrency(draft.discount)}</span>
              </div>
            )}
            <div className="flex justify-between gap-2 font-semibold">
              <span>TOTAL</span>
              <span className="tabular-nums">{formatCurrency(totalWithDiscount)}</span>
            </div>
          </div>

          <hr className="border-dashed border-border" />

          <div className="space-y-1">
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">
                A cuenta{methodLabel ? ` (${methodLabel})` : ''}
              </span>
              <span className="tabular-nums">{formatCurrency(draft.paidAmount)}</span>
            </div>
            <div className="flex justify-between gap-2 font-semibold">
              <span>{balanceDue > 0 ? 'SALDO' : 'PAGADA'}</span>
              <span className="tabular-nums">{formatCurrency(balanceDue)}</span>
            </div>
          </div>

          <hr className="border-dashed border-border" />
          <p className="text-center text-[11px] text-muted-foreground">
            ··· vista previa, no es el recibo ···
          </p>
        </div>

        {submitError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <span>{submitError}</span>
          </div>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting}
            onClick={() => onOpenChange(false)}
          >
            Seguir editando
          </Button>
          <Button type="button" disabled={isSubmitting} onClick={onConfirm}>
            {isSubmitting ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                <span>Creando venta…</span>
              </>
            ) : (
              'Confirmar venta'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

interface SaleCreatedDialogProps {
  readonly snapshot: SaleReceiptSnapshot | null
  readonly onClose: () => void
  readonly onViewSales: () => void
}

export function SaleCreatedDialog({ snapshot, onClose, onViewSales }: SaleCreatedDialogProps) {
  const [printing, setPrinting] = useState(false)

  if (!snapshot) return null
  const { sale } = snapshot

  const handlePrint = async () => {
    setPrinting(true)
    try {
      await downloadSaleReceiptPdf(snapshot)
      toast.success('Recibo PDF generado')
    } catch (err) {
      toast.error('No se pudo generar el PDF', { description: getErrorMessage(err) })
    } finally {
      setPrinting(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <div className="flex flex-col items-center gap-3 pt-2 text-center">
          <div className="flex size-14 items-center justify-center rounded-full bg-success/15 text-success">
            <Check className="size-7" />
          </div>
          <DialogHeader className="items-center text-center">
            <DialogTitle className="text-xl">Venta registrada</DialogTitle>
            <DialogDescription>
              Folio <span className="font-mono font-semibold text-foreground">{sale.folio}</span> ·{' '}
              {sale.patientName}
            </DialogDescription>
          </DialogHeader>

          <div className="w-full space-y-2 rounded-md bg-muted/50 p-4 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Total</span>
              <span className="font-semibold text-foreground tabular-nums">
                {formatCurrency(sale.totalWithDiscount)}
              </span>
            </div>
            {sale.balanceDue > 0 ? (
              <div className="flex justify-between font-medium text-warning-foreground dark:text-warning">
                <span>Saldo por cobrar</span>
                <span className="tabular-nums">{formatCurrency(sale.balanceDue)}</span>
              </div>
            ) : (
              <p className="text-left text-xs font-medium text-success">Pagada por completo.</p>
            )}
          </div>
        </div>

        <DialogFooter className="flex-wrap justify-center gap-2 sm:justify-center">
          <Button type="button" variant="outline" onClick={onClose}>
            Cerrar
          </Button>
          <Button type="button" variant="outline" disabled={printing} onClick={handlePrint}>
            {printing ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                <span>Generando…</span>
              </>
            ) : (
              <>
                <Printer className="size-4" />
                <span>Imprimir recibo</span>
              </>
            )}
          </Button>
          <Button type="button" onClick={onViewSales}>
            Ver venta
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
