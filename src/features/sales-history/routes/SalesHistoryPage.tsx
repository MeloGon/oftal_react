import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Receipt, Search, X } from 'lucide-react'
import { toast } from 'sonner'
import { useRepositories } from '@/app/repositories-context'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { getErrorMessage, type Sale, type SaleStatusFilter } from '@/domain'
import { formatCurrency, pluralizeSales } from '@/lib/format'
import { downloadSaleDetailsReceiptPdf } from '@/lib/receipt-pdf'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/auth-store'
import { ChangeDateDialog } from '../components/ChangeDateDialog'
import { DeleteSaleDialogs } from '../components/DeleteSaleDialogs'
import { RegisterPaymentDialog } from '../components/RegisterPaymentDialog'
import { SaleDetailsDialog } from '../components/SaleDetailsDialog'
import { SaleHistoryRow } from '../components/SaleHistoryRow'
import {
  useActiveSellersQuery,
  useSalesHistoryAppConfigQuery,
  useSalesHistoryBranchesQuery,
  useSalesHistoryCountsQuery,
  useSalesHistoryTableQuery,
  useSaleSellersQuery,
} from '../queries'

const ALL_SENTINEL = '__all__'
const PAGE_SIZE_OPTIONS = [10, 25, 50] as const

function isSaleStatusFilter(value: string): value is SaleStatusFilter {
  return value === 'all' || value === 'balance' || value === 'paid'
}

/**
 * Pantalla de Historial de ventas (≈ `SalesHistoryView` + `SalesHistory` notifier en `oftal_web`).
 *
 * A diferencia de Flutter (donde el `Notifier` guardaba tanto filtros como filas del servidor),
 * aquí el estado de UI (filtros, paginación y diálogos) vive en `useState` local, mientras que
 * las filas, conteos, detalle y pagos los cachea y revalida TanStack Query automáticamente.
 */
export function SalesHistoryPage() {
  const { sales: salesRepo } = useRepositories()
  const profile = useAuthStore((state) => state.profile)

  // Estado de UI: campo editable vs consulta aplicada (se aplica con Enter / "Buscar" / "Limpiar").
  const [searchInput, setSearchInput] = useState('')
  const [appliedQuery, setAppliedQuery] = useState('')
  const [date, setDate] = useState('')
  const [branch, setBranch] = useState<string | null>(null)
  const [seller, setSeller] = useState<string | null>(null)
  const [includeHistoricalSellers, setIncludeHistoricalSellers] = useState(false)
  const [status, setStatus] = useState<SaleStatusFilter>('all')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(25)

  // Estados declarativos de diálogos y recibo PDF en curso.
  const [detailsSale, setDetailsSale] = useState<Sale | null>(null)
  const [paymentSale, setPaymentSale] = useState<Sale | null>(null)
  const [changeDateSale, setChangeDateSale] = useState<Sale | null>(null)
  const [deleteSaleTarget, setDeleteSaleTarget] = useState<Sale | null>(null)
  const [printingSaleId, setPrintingSaleId] = useState<string | null>(null)

  const baseFilters = {
    query: appliedQuery,
    branch,
    seller,
    date: date || null,
  }

  const tableQuery = useSalesHistoryTableQuery({
    ...baseFilters,
    status,
    page,
    pageSize,
  })
  const countsQuery = useSalesHistoryCountsQuery(baseFilters)
  const activeSellersQuery = useActiveSellersQuery()
  const historicalSellersQuery = useSaleSellersQuery(includeHistoricalSellers)
  const branchesQuery = useSalesHistoryBranchesQuery()
  const appConfigQuery = useSalesHistoryAppConfigQuery()

  const items = tableQuery.data?.items ?? []
  const total = tableQuery.data?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const effectivePage = Math.min(page, totalPages)
  const counts = countsQuery.data ?? { all: 0, balance: 0, paid: 0 }
  const branches = branchesQuery.data ?? []

  // Por defecto mostramos solo los vendedores activos del catálogo (`public.vendedores`).
  // Si el usuario activa "Históricos", combinamos también los nombres pasados de `sale_sellers()`.
  const sellerOptions = useMemo(() => {
    const activeNames = (activeSellersQuery.data ?? [])
      .map((item) => item.name.trim())
      .filter((name) => name.length > 0)

    if (!includeHistoricalSellers) {
      return activeNames
    }

    const seen = new Set(activeNames.map((name) => name.toLowerCase()))
    const merged = [...activeNames]
    for (const item of historicalSellersQuery.data ?? []) {
      const normalized = item.name.trim()
      if (normalized.length > 0 && !seen.has(normalized.toLowerCase())) {
        seen.add(normalized.toLowerCase())
        merged.push(normalized)
      }
    }
    return merged.sort((a, b) => a.localeCompare(b, 'es'))
  }, [activeSellersQuery.data, historicalSellersQuery.data, includeHistoricalSellers])

  // Permiso de cambiar fecha: interruptor global en `app_config` + permiso individual en `perfiles`.
  const changeDateFlag = appConfigQuery.data?.feature_change_date
  const changeDateEnabled = changeDateFlag === undefined || changeDateFlag === 'true'
  const canChangeDate =
    changeDateEnabled && profile !== null && (profile.role !== 'vendedor' || profile.canChangeDate)

  const pageTotal = items.reduce((acc, item) => acc + (item.totalWithDiscount || item.total), 0)
  const pageBalance = items.reduce((acc, item) => acc + item.balanceDue, 0)

  const handleApplySearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setAppliedQuery(searchInput.trim())
    setPage(1)
  }

  const handleClearFilters = () => {
    setSearchInput('')
    setAppliedQuery('')
    setDate('')
    setBranch(null)
    setSeller(null)
    setStatus('all')
    setPage(1)
  }

  const handlePrintReceipt = async (sale: Sale) => {
    setPrintingSaleId(sale.id)
    try {
      const saleItems = await salesRepo.getDetails(sale.id)
      await downloadSaleDetailsReceiptPdf({ sale, items: saleItems })
      toast.success('Recibo PDF generado', {
        description: sale.folio ? `Folio ${sale.folio}` : undefined,
      })
    } catch (err) {
      toast.error('No se pudo generar el recibo', { description: getErrorMessage(err) })
    } finally {
      setPrintingSaleId(null)
    }
  }

  const hasActiveFilters = Boolean(
    appliedQuery || date || branch !== null || seller !== null || status !== 'all',
  )

  return (
    <div className="space-y-4">
      {/* Barra de filtros */}
      <Card className="py-0">
        <CardContent className="p-4">
          <form
            onSubmit={handleApplySearch}
            className="flex flex-col gap-3 xl:flex-row xl:items-end"
          >
            {/* Buscar por paciente o folio */}
            <div className="min-w-0 flex-1 space-y-1.5">
              <Label htmlFor="sales-history-search">Buscar</Label>
              <div className="relative">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                />
                <Input
                  id="sales-history-search"
                  placeholder="Paciente o folio"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  className="pr-9 pl-9"
                />
                {searchInput.length > 0 && (
                  <button
                    type="button"
                    aria-label="Limpiar texto de búsqueda"
                    onClick={() => {
                      setSearchInput('')
                      if (appliedQuery) {
                        setAppliedQuery('')
                        setPage(1)
                      }
                    }}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-xs p-0.5 text-muted-foreground hover:text-foreground"
                  >
                    <X className="size-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Filtros secundarios */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 xl:flex xl:items-end">
              {/* Fecha */}
              <div className="space-y-1.5 xl:w-44">
                <Label htmlFor="sales-history-date">Fecha</Label>
                <div className="relative">
                  <Input
                    id="sales-history-date"
                    type="date"
                    value={date}
                    onChange={(event) => {
                      setDate(event.target.value)
                      setPage(1)
                    }}
                    className={cn(date && 'pr-8')}
                  />
                  {date && (
                    <button
                      type="button"
                      aria-label="Quitar filtro de fecha"
                      onClick={() => {
                        setDate('')
                        setPage(1)
                      }}
                      className="absolute top-1/2 right-2 -translate-y-1/2 rounded-xs bg-background p-0.5 text-muted-foreground hover:text-foreground"
                    >
                      <X className="size-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Sucursal */}
              <div className="space-y-1.5 xl:w-52">
                <Label htmlFor="sales-history-branch">Sucursal</Label>
                <Select
                  value={branch ?? ALL_SENTINEL}
                  onValueChange={(value) => {
                    setBranch(value === ALL_SENTINEL ? null : value)
                    setPage(1)
                  }}
                >
                  <SelectTrigger id="sales-history-branch" aria-label="Sucursal" className="w-full">
                    <SelectValue placeholder="Todas las sucursales" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL_SENTINEL}>Todas las sucursales</SelectItem>
                    {branches.map((b) => (
                      <SelectItem key={b.id} value={b.name}>
                        {b.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Vendedor (activos por defecto + toggle opcional de históricos) */}
              <div className="space-y-1.5 xl:w-56">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="sales-history-seller">Vendedor</Label>
                  <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-muted-foreground">
                    <Switch
                      aria-label="Incluir vendedores históricos"
                      checked={includeHistoricalSellers}
                      onCheckedChange={(checked) => {
                        setIncludeHistoricalSellers(checked)
                        if (!checked && seller) {
                          const activeSet = new Set(
                            (activeSellersQuery.data ?? []).map((s) => s.name.trim().toLowerCase()),
                          )
                          if (!activeSet.has(seller.trim().toLowerCase())) {
                            setSeller(null)
                            setPage(1)
                          }
                        }
                      }}
                    />
                    <span>Históricos</span>
                  </label>
                </div>
                <Select
                  value={seller ?? ALL_SENTINEL}
                  onValueChange={(value) => {
                    setSeller(value === ALL_SENTINEL ? null : value)
                    setPage(1)
                  }}
                >
                  <SelectTrigger id="sales-history-seller" aria-label="Vendedor" className="w-full">
                    <SelectValue placeholder="Todos los vendedores" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL_SENTINEL}>Todos los vendedores</SelectItem>
                    {sellerOptions.map((name) => (
                      <SelectItem key={name} value={name}>
                        {name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Botones Buscar / Limpiar */}
            <div className="flex items-center gap-2">
              <Button type="submit">Buscar</Button>
              <Button
                type="button"
                variant="outline"
                disabled={!hasActiveFilters && searchInput.length === 0}
                onClick={handleClearFilters}
              >
                Limpiar
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Tabs de estado con contadores */}
      <Tabs
        value={status}
        onValueChange={(value) => {
          if (isSaleStatusFilter(value)) {
            setStatus(value)
            setPage(1)
          }
        }}
      >
        <TabsList>
          <TabsTrigger value="all" className="gap-1.5">
            <span>Todas</span>
            <span className="text-xs text-muted-foreground tabular-nums">{counts.all}</span>
          </TabsTrigger>
          <TabsTrigger value="balance" className="gap-1.5">
            <span>Con saldo</span>
            <span className="text-xs text-muted-foreground tabular-nums">{counts.balance}</span>
          </TabsTrigger>
          <TabsTrigger value="paid" className="gap-1.5">
            <span>Pagadas</span>
            <span className="text-xs text-muted-foreground tabular-nums">{counts.paid}</span>
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Error */}
      {tableQuery.isError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive"
        >
          <span>{getErrorMessage(tableQuery.error)}</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              void tableQuery.refetch()
              void countsQuery.refetch()
            }}
          >
            Reintentar
          </Button>
        </div>
      )}

      {/* Listado o estado vacío */}
      {!tableQuery.isPending && items.length === 0 && !tableQuery.isError ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Receipt className="size-6" />
            </div>
            <div className="space-y-1">
              <p className="text-base font-medium text-foreground">Sin ventas</p>
              <p className="text-sm text-muted-foreground">
                No encontramos ventas con este filtro.
              </p>
            </div>
            {hasActiveFilters && (
              <Button type="button" variant="outline" onClick={handleClearFilters}>
                Limpiar filtros
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card className="gap-0 overflow-hidden py-0">
          <div
            className={cn(
              'divide-y divide-border transition-opacity duration-150',
              tableQuery.isPlaceholderData && tableQuery.isFetching && 'opacity-60',
            )}
          >
            {tableQuery.isPending
              ? Array.from({ length: 6 }).map((_, index) => (
                  <div key={index} className="flex items-center gap-3.5 px-4 py-3.5">
                    <Skeleton className="hidden size-10 rounded-md sm:block" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-5 w-56" />
                      <Skeleton className="h-4 w-44" />
                      <Skeleton className="h-5 w-64" />
                    </div>
                    <Skeleton className="h-5 w-20" />
                  </div>
                ))
              : items.map((sale) => (
                  <SaleHistoryRow
                    key={sale.id}
                    sale={sale}
                    canChangeDate={canChangeDate}
                    printingSaleId={printingSaleId}
                    onDetails={setDetailsSale}
                    onPay={setPaymentSale}
                    onChangeDate={setChangeDateSale}
                    onDelete={setDeleteSaleTarget}
                    onPrint={(target) => {
                      void handlePrintReceipt(target)
                    }}
                  />
                ))}
          </div>

          {/* Resumen de la página */}
          {!tableQuery.isPending && items.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-muted/40 px-4 py-2.5">
              <span className="text-sm font-medium text-foreground">
                Total · {pluralizeSales(items.length)} de esta página
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline" className="gap-1.5 font-medium tabular-nums">
                  <span className="text-muted-foreground">Total</span>
                  <span>{formatCurrency(pageTotal)}</span>
                </Badge>
                <Badge
                  variant="outline"
                  className="gap-1.5 border-warning/40 bg-warning/20 font-medium text-warning-foreground tabular-nums dark:text-warning"
                >
                  <span>Saldo</span>
                  <span>{formatCurrency(pageBalance)}</span>
                </Badge>
              </div>
            </div>
          )}

          {/* Paginador */}
          {tableQuery.data && total > 0 && (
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

      {/* Diálogos declarativos */}
      <SaleDetailsDialog
        sale={detailsSale}
        onClose={() => setDetailsSale(null)}
        onRequestPayment={(sale) => setPaymentSale(sale)}
      />

      <RegisterPaymentDialog sale={paymentSale} onClose={() => setPaymentSale(null)} />

      <ChangeDateDialog sale={changeDateSale} onClose={() => setChangeDateSale(null)} />

      <DeleteSaleDialogs
        sale={deleteSaleTarget}
        userRole={profile?.role}
        onClose={() => setDeleteSaleTarget(null)}
      />
    </div>
  )
}

export { SalesHistoryPage as Component }
