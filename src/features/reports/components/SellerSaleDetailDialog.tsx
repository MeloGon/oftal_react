import { AlertCircle } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  getErrorMessage,
  getPaymentMethodLabel,
  getSaleItemDisplay,
  getSalePaymentStatus,
  type Sale,
} from '@/domain'
import { formatCurrency, formatShortDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useReportSaleDetailsQuery, useReportSalePaymentsQuery } from '../queries'

interface SellerSaleDetailDialogProps {
  readonly sale: Sale | null
  readonly onClose: () => void
}

/**
 * Vista de detalle de venta de solo lectura desde Reportes (evita importar de `features/sales-history`).
 */
export function SellerSaleDetailDialog({ sale, onClose }: SellerSaleDetailDialogProps) {
  const detailsQuery = useReportSaleDetailsQuery(sale?.id ?? null)
  const paymentsQuery = useReportSalePaymentsQuery(sale?.id ?? null)

  if (!sale) return null

  const items = detailsQuery.data ?? []
  const payments = paymentsQuery.data ?? []
  const isLoading = detailsQuery.isPending || paymentsQuery.isPending
  const error = detailsQuery.error ?? paymentsQuery.error

  const status = getSalePaymentStatus(sale)
  const statusLabel =
    status === 'paid' ? 'Pagado' : status === 'pending' ? 'Pendiente' : 'Con saldo'
  const statusClass =
    status === 'paid'
      ? 'border-success/30 bg-success/15 text-success'
      : status === 'pending'
        ? 'border-primary/30 bg-primary/10 text-primary'
        : 'border-warning/40 bg-warning/20 text-warning-foreground dark:text-warning'

  const dateText = formatShortDate(sale.updatedDate || sale.dateLabel) || sale.dateLabel || '—'
  const subtitle = [dateText, sale.branch, sale.authorName].filter(Boolean).join(' · ')
  const total = sale.totalWithDiscount || sale.total

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex max-h-[85vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-xl">
        <DialogHeader className="border-b border-border px-6 py-4 pr-12 text-left">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <DialogTitle className="flex items-center gap-1.5 text-lg">
              <span>Venta</span>
              <span className="font-mono text-base font-semibold">{sale.folio || '—'}</span>
            </DialogTitle>
            <Badge variant="outline" className={statusClass}>
              {statusLabel}
            </Badge>
          </div>
          <DialogDescription>{subtitle || 'Detalle de venta'}</DialogDescription>
        </DialogHeader>

        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>{getErrorMessage(error)}</span>
            </div>
          )}

          {isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-20 w-full" />
            </div>
          ) : (
            <>
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
                <dt className="text-muted-foreground">Paciente</dt>
                <dd className="font-medium text-foreground">{sale.patientName || '—'}</dd>
                {sale.discount > 0 && (
                  <>
                    <dt className="text-muted-foreground">Descuento</dt>
                    <dd className="font-medium text-foreground tabular-nums">
                      {formatCurrency(sale.discount)}
                    </dd>
                  </>
                )}
              </dl>

              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-foreground">Productos</h3>
                {items.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Sin productos registrados en el detalle.
                  </p>
                ) : (
                  <div className="overflow-hidden rounded-md border border-border">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/50 hover:bg-muted/50">
                          <TableHead>Producto</TableHead>
                          <TableHead className="w-16 text-right">Cant.</TableHead>
                          <TableHead className="w-28 text-right">Importe</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {items.map((item) => {
                          const display = getSaleItemDisplay(item)
                          return (
                            <TableRow key={item.id}>
                              <TableCell className="whitespace-normal">
                                <p className="font-medium text-foreground">{display.label}</p>
                                {display.sublabel && (
                                  <p className="text-xs text-muted-foreground">
                                    {display.sublabel}
                                  </p>
                                )}
                              </TableCell>
                              <TableCell className="text-right tabular-nums">
                                {display.quantity}
                              </TableCell>
                              <TableCell className="text-right tabular-nums">
                                {formatCurrency(display.price)}
                              </TableCell>
                            </TableRow>
                          )
                        })}
                      </TableBody>
                      <TableFooter>
                        <TableRow>
                          <TableCell colSpan={2} className="font-semibold">
                            Total{sale.discount > 0 ? ' (con descuento)' : ''}
                          </TableCell>
                          <TableCell className="text-right font-semibold tabular-nums">
                            {formatCurrency(total)}
                          </TableCell>
                        </TableRow>
                      </TableFooter>
                    </Table>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-foreground">Pagos</h3>
                {payments.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Sin abonos registrados todavía.</p>
                ) : (
                  <div className="overflow-hidden rounded-md border border-border">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/50 hover:bg-muted/50">
                          <TableHead>Fecha</TableHead>
                          <TableHead>Método</TableHead>
                          <TableHead>Registró</TableHead>
                          <TableHead className="text-right">Monto</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {payments.map((payment, index) => (
                          <TableRow key={payment.id ?? `${payment.paymentDate}-${index}`}>
                            <TableCell className="tabular-nums">
                              {formatShortDate(payment.paymentDate) || payment.paymentDate || '—'}
                            </TableCell>
                            <TableCell>
                              {payment.paymentMethod
                                ? getPaymentMethodLabel(payment.paymentMethod)
                                : '—'}
                            </TableCell>
                            <TableCell>{payment.registeredByName || '—'}</TableCell>
                            <TableCell className="text-right tabular-nums">
                              {formatCurrency(payment.amount)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}

                <div className="flex items-center justify-between pt-1 text-sm">
                  <span className="font-medium text-foreground">Saldo por cobrar</span>
                  <span
                    className={cn(
                      'font-semibold tabular-nums',
                      sale.balanceDue > 0
                        ? 'text-warning-foreground dark:text-warning'
                        : 'text-success',
                    )}
                  >
                    {formatCurrency(sale.balanceDue)}
                  </span>
                </div>
              </div>
            </>
          )}
        </div>

        <DialogFooter className="border-t border-border bg-muted/20 px-6 py-3">
          <Button type="button" variant="outline" onClick={onClose}>
            Cerrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
