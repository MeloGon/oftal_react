import { useState } from 'react'
import { ArrowLeft, ChevronLeft, ChevronRight, Receipt } from 'lucide-react'
import { Link, useParams, useSearchParams } from 'react-router'
import { ROUTES } from '@/app/routes'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { getErrorMessage, type Sale } from '@/domain'
import { formatCurrency, formatShortDate, pluralizeSales } from '@/lib/format'
import { cn } from '@/lib/utils'
import { SellerSaleDetailDialog } from '../components/SellerSaleDetailDialog'
import {
  buildSellerReportSearchString,
  formatMonthYear,
  getMonthRangeIso,
  parseSellerReportSearchParams,
} from '../date-helpers'
import { useSalesBySellerDetailQuery } from '../queries'

const PAGE_SIZE_OPTIONS = [10, 25, 50] as const

/**
 * Detalle paginado de ventas de un vendedor (≈ `SellerSalesView` en `oftal_web`).
 * Lee `:name` de la ruta y `year`/`month`/`branch` de los search params para conservar el contexto.
 */
export function SellerSalesPage() {
  const { name } = useParams<{ name: string }>()
  const [searchParams] = useSearchParams()

  const sellerName = name ? decodeURIComponent(name) : ''
  const { year, month, branch } = parseSellerReportSearchParams(searchParams)
  const range = getMonthRangeIso(year, month)

  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(25)
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null)

  const detailQuery = useSalesBySellerDetailQuery({
    from: range.from,
    to: range.to,
    sellerName,
    branch,
    page,
    pageSize,
  })

  const detail = detailQuery.data
  const sales = detail?.sales ?? []
  const totalCount = detail?.totalCount ?? 0
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize))
  const effectivePage = Math.min(page, totalPages)

  const backLink = `${ROUTES.salesBySeller}${buildSellerReportSearchString({ year, month, branch })}`

  return (
    <div className="space-y-4">
      {/* Regresar al resumen */}
      <div>
        <Link
          to={backLink}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Ventas por vendedor
        </Link>
      </div>

      {/* Cabecera resumen del vendedor */}
      <Card className="py-0">
        <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <h2 className="text-lg font-semibold text-foreground">{sellerName || 'Vendedor'}</h2>
            <p className="text-sm text-muted-foreground">
              {[formatMonthYear(year, month), branch, pluralizeSales(totalCount)]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <div className="text-right">
              <p className="text-xs text-muted-foreground">Total vendido</p>
              <p className="text-xl font-bold text-foreground tabular-nums">
                {formatCurrency(detail?.total ?? 0)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-muted-foreground">A cuenta</p>
              <p className="text-xl font-bold text-foreground tabular-nums">
                {formatCurrency(detail?.paidAmount ?? 0)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-muted-foreground">Saldo pendiente</p>
              <p
                className={cn(
                  'text-xl font-bold tabular-nums',
                  (detail?.balanceDue ?? 0) > 0 ? 'text-destructive' : 'text-foreground',
                )}
              >
                {formatCurrency(detail?.balanceDue ?? 0)}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Error */}
      {detailQuery.isError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive"
        >
          <span>{getErrorMessage(detailQuery.error)}</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void detailQuery.refetch()}
          >
            Reintentar
          </Button>
        </div>
      )}

      {/* Tabla de ventas del vendedor */}
      {!detailQuery.isPending && totalCount === 0 && !detailQuery.isError ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-2 py-12 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Receipt className="size-6" />
            </div>
            <p className="text-base font-medium text-foreground">Sin ventas en este período</p>
            <p className="text-sm text-muted-foreground">
              Este vendedor no tiene ventas en el mes y la sucursal elegidos.
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card className="gap-0 overflow-hidden py-0">
          <div
            className={cn(
              'overflow-x-auto transition-opacity duration-150',
              detailQuery.isPlaceholderData && detailQuery.isFetching && 'opacity-60',
            )}
          >
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-32">Folio</TableHead>
                  <TableHead>Paciente</TableHead>
                  <TableHead className="w-28">Fecha</TableHead>
                  <TableHead className="w-32 text-right">Total</TableHead>
                  <TableHead className="w-32 text-right">A cuenta</TableHead>
                  <TableHead className="w-32 text-right">Saldo</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {detailQuery.isPending
                  ? Array.from({ length: 6 }).map((_, index) => (
                      <TableRow key={index}>
                        <TableCell>
                          <Skeleton className="h-4 w-20" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="h-4 w-40" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="h-4 w-20" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="ml-auto h-4 w-16" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="ml-auto h-4 w-16" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="ml-auto h-4 w-16" />
                        </TableCell>
                      </TableRow>
                    ))
                  : sales.map((sale) => (
                      <TableRow key={sale.id}>
                        <TableCell>
                          <button
                            type="button"
                            onClick={() => setSelectedSale(sale)}
                            className="cursor-pointer font-mono text-sm font-medium text-primary hover:underline"
                          >
                            {sale.folio || '—'}
                          </button>
                        </TableCell>
                        <TableCell className="max-w-xs truncate">
                          {sale.patientName || '—'}
                        </TableCell>
                        <TableCell className="tabular-nums">
                          {formatShortDate(sale.updatedDate || sale.dateLabel) ||
                            sale.dateLabel ||
                            '—'}
                        </TableCell>
                        <TableCell className="text-right font-semibold tabular-nums">
                          {formatCurrency(sale.totalWithDiscount || sale.total)}
                        </TableCell>
                        <TableCell className="text-right text-muted-foreground tabular-nums">
                          {formatCurrency(sale.paidAmount)}
                        </TableCell>
                        <TableCell
                          className={cn(
                            'text-right tabular-nums',
                            sale.balanceDue > 0 && 'font-semibold text-destructive',
                          )}
                        >
                          {formatCurrency(sale.balanceDue)}
                        </TableCell>
                      </TableRow>
                    ))}
              </TableBody>
            </Table>
          </div>

          {totalCount > 0 && (
            <div className="flex flex-col gap-3 border-t border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span>Filas por página</span>
                <Select
                  value={String(pageSize)}
                  onValueChange={(value) => {
                    setPageSize(Number(value))
                    setPage(1)
                  }}
                >
                  <SelectTrigger aria-label="Filas por página" className="h-8 w-20">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PAGE_SIZE_OPTIONS.map((size) => (
                      <SelectItem key={size} value={String(size)}>
                        {size}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center justify-between gap-3 sm:justify-end">
                <span className="text-xs text-muted-foreground tabular-nums">
                  Página {effectivePage} de {totalPages}
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    disabled={effectivePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    aria-label="Página anterior"
                  >
                    <ChevronLeft className="size-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    disabled={effectivePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    aria-label="Página siguiente"
                  >
                    <ChevronRight className="size-4" />
                  </Button>
                </div>
              </div>
            </div>
          )}
        </Card>
      )}

      <SellerSaleDetailDialog sale={selectedSale} onClose={() => setSelectedSale(null)} />
    </div>
  )
}

export { SellerSalesPage as Component }
