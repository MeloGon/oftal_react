import { useState } from 'react'
import { Banknote, Calculator, HandCoins, Users } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { ROUTES } from '@/app/routes'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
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
import { getErrorMessage } from '@/domain'
import { formatCurrency } from '@/lib/format'
import { cn } from '@/lib/utils'
import { CommissionsDialog } from '../components/CommissionsDialog'
import {
  buildSellerReportSearchString,
  getMonthRangeIso,
  getRecentYears,
  parseSellerReportSearchParams,
  SPANISH_MONTHS,
} from '../date-helpers'
import { useReportsBranchesQuery, useSalesBySellerSummaryQuery } from '../queries'

const ALL_BRANCHES = '__all__'

/**
 * Resumen de Ventas por vendedor del mes (≈ `SalesBySellerView` en `oftal_web`).
 *
 * En vez de un store global `keepAlive` (Riverpod), los filtros (`year`, `month`, `branch`)
 * viven en los search params de la URL (`useSearchParams`), de modo que se conservan al entrar
 * al detalle `/:name`, al recargar o al compartir el enlace.
 */
export function SalesBySellerPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { year, month, branch } = parseSellerReportSearchParams(searchParams)
  const [commissionsOpen, setCommissionsOpen] = useState(false)

  const years = getRecentYears()
  const range = getMonthRangeIso(year, month)

  const summaryQuery = useSalesBySellerSummaryQuery({
    from: range.from,
    to: range.to,
    branch,
  })
  const branchesQuery = useReportsBranchesQuery()

  const sellers = summaryQuery.data ?? []
  const branches = branchesQuery.data ?? []

  const totalSold = sellers.reduce((sum, s) => sum + s.total, 0)
  const totalBalance = sellers.reduce((sum, s) => sum + s.balanceDue, 0)

  const updateFilters = (next: { year: number; month: number; branch: string | null }) => {
    const qs = new URLSearchParams()
    qs.set('year', String(next.year))
    qs.set('month', String(next.month))
    if (next.branch) {
      qs.set('branch', next.branch)
    }
    setSearchParams(qs, { replace: true })
  }

  const detailSearch = buildSellerReportSearchString({ year, month, branch })

  return (
    <div className="space-y-4">
      {/* Filtros + botón comisiones */}
      <Card className="py-0">
        <CardContent className="flex flex-wrap items-end justify-between gap-3 p-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="w-36 space-y-1.5">
              <Label htmlFor="sbs-month">Mes</Label>
              <Select
                value={String(month)}
                onValueChange={(value) => updateFilters({ year, month: Number(value), branch })}
              >
                <SelectTrigger id="sbs-month" aria-label="Mes" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SPANISH_MONTHS.map((label, idx) => (
                    <SelectItem key={label} value={String(idx + 1)}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="w-28 space-y-1.5">
              <Label htmlFor="sbs-year">Año</Label>
              <Select
                value={String(year)}
                onValueChange={(value) => updateFilters({ year: Number(value), month, branch })}
              >
                <SelectTrigger id="sbs-year" aria-label="Año" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {years.map((y) => (
                    <SelectItem key={y} value={String(y)}>
                      {y}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="w-56 space-y-1.5">
              <Label htmlFor="sbs-branch">Sucursal</Label>
              <Select
                value={branch ?? ALL_BRANCHES}
                onValueChange={(value) =>
                  updateFilters({
                    year,
                    month,
                    branch: value === ALL_BRANCHES ? null : value,
                  })
                }
              >
                <SelectTrigger id="sbs-branch" aria-label="Sucursal" className="w-full">
                  <SelectValue placeholder="Todas las sucursales" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL_BRANCHES}>Todas las sucursales</SelectItem>
                  {branches.map((b) => (
                    <SelectItem key={b.id} value={b.name}>
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            disabled={sellers.length === 0}
            onClick={() => setCommissionsOpen(true)}
          >
            <Calculator className="size-4" />
            Calcular comisiones
          </Button>
        </CardContent>
      </Card>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <Card className="py-0">
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-muted-foreground">Total vendido</span>
              <div className="flex size-8 items-center justify-center rounded-md bg-primary/10 text-primary">
                <Banknote className="size-4" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold tracking-tight text-foreground tabular-nums">
              {formatCurrency(totalSold)}
            </p>
          </CardContent>
        </Card>

        <Card className="py-0">
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-muted-foreground">Saldo pendiente</span>
              <div className="flex size-8 items-center justify-center rounded-md bg-warning/20 text-warning-foreground dark:text-warning">
                <HandCoins className="size-4" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold tracking-tight text-foreground tabular-nums">
              {formatCurrency(totalBalance)}
            </p>
          </CardContent>
        </Card>

        <Card className="py-0">
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-muted-foreground">
                Vendedores con ventas
              </span>
              <div className="flex size-8 items-center justify-center rounded-md bg-success/15 text-success">
                <Users className="size-4" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold tracking-tight text-foreground tabular-nums">
              {sellers.length}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Error */}
      {summaryQuery.isError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive"
        >
          <span>{getErrorMessage(summaryQuery.error)}</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void summaryQuery.refetch()}
          >
            Reintentar
          </Button>
        </div>
      )}

      {/* Tabla o estado vacío */}
      {!summaryQuery.isPending && sellers.length === 0 && !summaryQuery.isError ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-2 py-12 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Users className="size-6" />
            </div>
            <p className="text-base font-medium text-foreground">Sin ventas en este período</p>
            <p className="text-sm text-muted-foreground">
              No hay ventas en el mes y la sucursal elegidos.
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card className="gap-0 overflow-hidden py-0">
          <div
            className={cn(
              'overflow-x-auto transition-opacity duration-150',
              summaryQuery.isPlaceholderData && summaryQuery.isFetching && 'opacity-60',
            )}
          >
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Vendedor</TableHead>
                  <TableHead className="w-28 text-right">Ventas</TableHead>
                  <TableHead className="w-36 text-right">Total vendido</TableHead>
                  <TableHead className="w-36 text-right">A cuenta</TableHead>
                  <TableHead className="w-36 text-right">Saldo pendiente</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {summaryQuery.isPending
                  ? Array.from({ length: 4 }).map((_, index) => (
                      <TableRow key={index}>
                        <TableCell>
                          <Skeleton className="h-4 w-32" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="ml-auto h-4 w-10" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="ml-auto h-4 w-20" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="ml-auto h-4 w-20" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="ml-auto h-4 w-20" />
                        </TableCell>
                      </TableRow>
                    ))
                  : sellers.map((seller) => (
                      <TableRow key={seller.name}>
                        <TableCell>
                          <Link
                            to={`${ROUTES.sellerSales(seller.name)}${detailSearch}`}
                            className="font-medium text-primary hover:underline"
                          >
                            {seller.name}
                          </Link>
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {seller.salesCount}
                        </TableCell>
                        <TableCell className="text-right font-semibold tabular-nums">
                          {formatCurrency(seller.total)}
                        </TableCell>
                        <TableCell className="text-right text-muted-foreground tabular-nums">
                          {formatCurrency(seller.paidAmount)}
                        </TableCell>
                        <TableCell
                          className={cn(
                            'text-right font-semibold tabular-nums',
                            seller.balanceDue > 0 && 'text-destructive',
                          )}
                        >
                          {formatCurrency(seller.balanceDue)}
                        </TableCell>
                      </TableRow>
                    ))}
              </TableBody>
            </Table>
          </div>
        </Card>
      )}

      <CommissionsDialog
        open={commissionsOpen}
        onOpenChange={setCommissionsOpen}
        sellers={sellers}
      />
    </div>
  )
}

export { SalesBySellerPage as Component }
