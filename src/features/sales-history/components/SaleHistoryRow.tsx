import {
  Calendar,
  CalendarClock,
  Eye,
  HandCoins,
  Hash,
  MapPin,
  MoreHorizontal,
  Plus,
  Printer,
  Tag,
  Trash2,
  User,
} from 'lucide-react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { ROUTES } from '@/app/routes'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import type { Sale } from '@/domain'
import { formatCurrency, formatShortDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import { SaleStatusBadge, SaleStatusIconBox } from './SaleStatusBadge'

interface SaleHistoryRowProps {
  readonly sale: Sale
  readonly canChangeDate: boolean
  readonly printingSaleId: string | null
  readonly onDetails: (sale: Sale) => void
  readonly onPay: (sale: Sale) => void
  readonly onChangeDate: (sale: Sale) => void
  readonly onDelete: (sale: Sale) => void
  readonly onPrint: (sale: Sale) => void
}

function PaymentProgress({
  total,
  paidAmount,
  balanceDue,
}: {
  readonly total: number
  readonly paidAmount: number
  readonly balanceDue: number
}) {
  const paid = balanceDue <= 0
  const ratio = total > 0 ? Math.min(1, Math.max(0, paidAmount / total)) : 1
  const percent = Math.round(ratio * 100)

  return (
    <div className="hidden w-44 shrink-0 flex-col gap-1 lg:flex">
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground tabular-nums">
          Abonó {formatCurrency(paidAmount)}
        </span>
        <span
          className={cn(
            'font-semibold tabular-nums',
            paid ? 'text-success' : 'text-warning-foreground dark:text-warning',
          )}
        >
          {percent}%
        </span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className={cn('h-full rounded-full transition-all', paid ? 'bg-success' : 'bg-warning')}
          style={{ width: `${percent}%` }}
        />
      </div>
      <span
        className={cn(
          'text-xs font-semibold tabular-nums',
          paid ? 'text-success' : 'text-warning-foreground dark:text-warning',
        )}
      >
        {paid ? 'Liquidada' : `Resta ${formatCurrency(balanceDue)}`}
      </span>
    </div>
  )
}

/**
 * Fila del historial de ventas (≈ `SaleHistoryTile` en `oftal_web`).
 * En escritorio muestra barra de avance de pago; en pantallas más estrechas colapsa a badges.
 */
export function SaleHistoryRow({
  sale,
  canChangeDate,
  printingSaleId,
  onDetails,
  onPay,
  onChangeDate,
  onDelete,
  onPrint,
}: SaleHistoryRowProps) {
  const total = sale.totalWithDiscount || sale.total
  const hasBalance = sale.balanceDue > 0
  const dateDisplay = formatShortDate(sale.updatedDate || sale.dateLabel) || sale.dateLabel || '—'
  const isPrinting = printingSaleId === sale.id

  const handleCopyFolio = async () => {
    if (!sale.folio) return
    try {
      await navigator.clipboard.writeText(sale.folio)
      toast.success(`Folio ${sale.folio} copiado`)
    } catch {
      toast.error('No se pudo copiar el folio al portapapeles.')
    }
  }

  return (
    <div className="flex items-center gap-3.5 px-4 py-3.5 transition-colors hover:bg-muted/40">
      <SaleStatusIconBox sale={sale} className="hidden sm:flex" />

      <div className="min-w-0 flex-1 space-y-1.5">
        {/* Línea 1: folio + sucursal + estado */}
        <div className="flex flex-wrap items-center gap-1.5">
          {sale.folio ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => void handleCopyFolio()}
                  aria-label={`Copiar folio ${sale.folio}`}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-border bg-secondary px-2 py-0.5 font-mono text-xs font-medium text-secondary-foreground transition-colors hover:bg-accent"
                >
                  <Hash className="size-3 text-muted-foreground" />
                  <span className="text-muted-foreground">Folio</span>
                  <span>{sale.folio}</span>
                </button>
              </TooltipTrigger>
              <TooltipContent>Clic para copiar el folio</TooltipContent>
            </Tooltip>
          ) : (
            <Badge variant="secondary" className="gap-1 font-normal">
              <Hash className="size-3 text-muted-foreground" />
              Sin folio
            </Badge>
          )}

          <Badge variant="outline" className="gap-1 font-normal">
            <MapPin className="size-3 text-muted-foreground" />
            {sale.branch || '—'}
          </Badge>

          <SaleStatusBadge sale={sale} />
        </div>

        {/* Línea 2: paciente */}
        <div className="truncate text-sm font-semibold text-foreground">
          {sale.patientId ? (
            <Link
              to={ROUTES.patientDetail(sale.patientId)}
              className="hover:text-primary hover:underline"
            >
              {sale.patientName || '—'}
            </Link>
          ) : (
            <span>{sale.patientName || '—'}</span>
          )}
        </div>

        {/* Línea 3: fecha + vendedor + descuento (+ abono/debe en móvil/tablet) */}
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="secondary" className="gap-1 font-normal">
            <Calendar className="size-3 text-muted-foreground" />
            <span className="text-muted-foreground">Fecha:</span>
            <span className="tabular-nums">{dateDisplay}</span>
          </Badge>

          <Badge variant="secondary" className="gap-1 font-normal">
            <User className="size-3 text-muted-foreground" />
            <span className="text-muted-foreground">Vendedor:</span>
            <span>{sale.authorName || '—'}</span>
          </Badge>

          {sale.discount > 0 && (
            <Badge
              variant="outline"
              className="gap-1 border-primary/30 bg-primary/10 font-normal text-primary"
            >
              <Tag className="size-3" />
              Descuento: −{formatCurrency(sale.discount)}
            </Badge>
          )}

          <Badge
            variant="outline"
            className="gap-1 border-success/30 bg-success/10 font-normal text-success lg:hidden"
          >
            Abonó: {formatCurrency(sale.paidAmount)}
          </Badge>

          {hasBalance && (
            <Badge
              variant="outline"
              className="gap-1 border-warning/40 bg-warning/20 font-normal text-warning-foreground lg:hidden dark:text-warning"
            >
              Debe: {formatCurrency(sale.balanceDue)}
            </Badge>
          )}
        </div>

        {/* Móvil (<640px): total + botón Abonar en su propia línea */}
        <div className="flex items-center justify-between pt-1 sm:hidden">
          <span className="text-sm font-bold text-foreground tabular-nums">
            {formatCurrency(total)}
          </span>
          {hasBalance && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 px-2 text-xs"
              onClick={() => onPay(sale)}
            >
              <Plus className="size-3.5" />
              Abonar
            </Button>
          )}
        </div>
      </div>

      {/* Avance de pago (≥1024px) */}
      <PaymentProgress total={total} paidAmount={sale.paidAmount} balanceDue={sale.balanceDue} />

      {/* Total y acción rápida de abono (≥640px) */}
      <div className="hidden shrink-0 flex-col items-end gap-1.5 sm:flex">
        <span className="text-sm font-bold text-foreground tabular-nums">
          {formatCurrency(total)}
        </span>
        {hasBalance && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 px-2 text-xs"
            onClick={() => onPay(sale)}
          >
            <Plus className="size-3.5" />
            Abonar
          </Button>
        )}
      </div>

      {/* Ver detalle + menú contextual */}
      <div className="flex shrink-0 items-center gap-0.5">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="hidden sm:inline-flex"
          onClick={() => onDetails(sale)}
          aria-label={`Ver detalle de venta ${sale.folio || sale.id}`}
        >
          <Eye className="size-4 text-muted-foreground" />
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={`Más acciones para venta ${sale.folio || sale.id}`}
            >
              <MoreHorizontal className="size-4 text-muted-foreground" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => onDetails(sale)}>
              <Eye className="size-4" />
              Ver detalle
            </DropdownMenuItem>
            <DropdownMenuItem disabled={isPrinting} onSelect={() => onPrint(sale)}>
              <Printer className="size-4" />
              {isPrinting ? 'Generando recibo…' : 'Imprimir recibo'}
            </DropdownMenuItem>
            {hasBalance && (
              <DropdownMenuItem onSelect={() => onPay(sale)}>
                <HandCoins className="size-4" />
                Registrar pago
              </DropdownMenuItem>
            )}
            {canChangeDate && (
              <DropdownMenuItem onSelect={() => onChangeDate(sale)}>
                <CalendarClock className="size-4" />
                Cambiar fecha
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={() => onDelete(sale)}>
              <Trash2 className="size-4" />
              Eliminar venta…
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  )
}
