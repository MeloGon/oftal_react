import { useState } from 'react'
import {
  Banknote,
  ChevronLeft,
  ChevronRight,
  Receipt,
  Scale,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  getErrorMessage,
  getPaymentMethodLabel,
  hasRole,
  type DailyPayment,
  type Expense,
  type ReportPeriodFilter,
} from '@/domain'
import { formatCurrency, formatShortDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/auth-store'
import {
  getCurrentYearMonth,
  getMonthRangeIso,
  getRecentYears,
  getTodayIsoLocal,
  SPANISH_MONTHS,
} from '../date-helpers'
import { usePaymentsReportQuery, useReportsBranchesQuery } from '../queries'

const ALL_BRANCHES = '__all__'
const SECTION_PAGE_SIZE = 10

function isPeriodFilter(value: string): value is ReportPeriodFilter {
  return value === 'day' || value === 'month' || value === 'range'
}

function groupTotals<T>(
  items: readonly T[],
  getKey: (item: T) => string,
  getAmount: (item: T) => number,
): { label: string; total: number }[] {
  const map = new Map<string, number>()
  for (const item of items) {
    const key = getKey(item)
    map.set(key, (map.get(key) ?? 0) + getAmount(item))
  }
  return Array.from(map.entries())
    .map(([label, total]) => ({ label, total }))
    .sort((a, b) => b.total - a.total)
}

function slicePage<T>(items: readonly T[], page: number): T[] {
  const start = (page - 1) * SECTION_PAGE_SIZE
  return items.slice(start, start + SECTION_PAGE_SIZE)
}

function SectionPaginator({
  page,
  total,
  onPage,
}: {
  readonly page: number
  readonly total: number
  readonly onPage: (next: number) => void
}) {
  if (total <= SECTION_PAGE_SIZE) return null
  const totalPages = Math.max(1, Math.ceil(total / SECTION_PAGE_SIZE))
  const effectivePage = Math.min(page, totalPages)

  return (
    <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-2.5">
      <span className="text-xs text-muted-foreground tabular-nums">
        {total} registros · Página {effectivePage} de {totalPages}
      </span>
      <div className="flex items-center gap-1">
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          disabled={effectivePage <= 1}
          onClick={() => onPage(Math.max(1, effectivePage - 1))}
          aria-label="Página anterior"
        >
          <ChevronLeft className="size-4" />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          disabled={effectivePage >= totalPages}
          onClick={() => onPage(Math.min(totalPages, effectivePage + 1))}
          aria-label="Página siguiente"
        >
          <ChevronRight className="size-4" />
        </Button>
      </div>
    </div>
  )
}

/**
 * Reporte de Ingresos y egresos por período (≈ `PaymentsReportView` en `oftal_web`).
 * Consume la RPC `payments_report`: el servidor impone la sucursal a `supervisor` y permite
 * filtrar por cualquiera (o todas) a `admin+`.
 */
export function PaymentsReportPage() {
  const profile = useAuthStore((state) => state.profile)
  const isAdmin = hasRole(profile?.role, 'admin')

  const today = getTodayIsoLocal()
  const initialYm = getCurrentYearMonth()
  const years = getRecentYears()

  const [period, setPeriod] = useState<ReportPeriodFilter>('day')
  const [selectedDay, setSelectedDay] = useState(today)
  const [selectedYear, setSelectedYear] = useState(initialYm.year)
  const [selectedMonth, setSelectedMonth] = useState(initialYm.month)
  const [rangeStart, setRangeStart] = useState(today)
  const [rangeEnd, setRangeEnd] = useState(today)
  const [branch, setBranch] = useState<string | null>(null)

  const [newSalesPage, setNewSalesPage] = useState(1)
  const [balancePage, setBalancePage] = useState(1)
  const [expensesPage, setExpensesPage] = useState(1)

  const resetSectionPages = () => {
    setNewSalesPage(1)
    setBalancePage(1)
    setExpensesPage(1)
  }

  const range =
    period === 'day'
      ? { from: selectedDay, to: selectedDay }
      : period === 'month'
        ? getMonthRangeIso(selectedYear, selectedMonth)
        : { from: rangeStart, to: rangeEnd }

  const reportQuery = usePaymentsReportQuery({
    from: range.from,
    to: range.to,
    branch: isAdmin ? branch : null,
  })
  const branchesQuery = useReportsBranchesQuery(isAdmin)

  const payments: DailyPayment[] = reportQuery.data?.payments ?? []
  const expenses: Expense[] = reportQuery.data?.expenses ?? []
  const branches = branchesQuery.data ?? []

  const newSalesPayments = payments.filter((p) => p.paymentType === 'nueva_venta')
  const balancePayments = payments.filter((p) => p.paymentType !== 'nueva_venta')

  const totalNewSales = newSalesPayments.reduce((sum, p) => sum + p.amount, 0)
  const totalBalancePayments = balancePayments.reduce((sum, p) => sum + p.amount, 0)
  const totalIncome = totalNewSales + totalBalancePayments
  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0)
  const netBalance = totalIncome - totalExpenses

  const newSalesChips = groupTotals(
    newSalesPayments,
    (p) => (p.paymentMethod ? getPaymentMethodLabel(p.paymentMethod) : '—'),
    (p) => p.amount,
  )
  const balanceChips = groupTotals(
    balancePayments,
    (p) => (p.paymentMethod ? getPaymentMethodLabel(p.paymentMethod) : '—'),
    (p) => p.amount,
  )
  const expenseChips = groupTotals(
    expenses,
    (e) => e.categoryName || 'Sin categoría',
    (e) => e.amount,
  )

  return (
    <div className="space-y-5">
      {/* Filtros */}
      <Card className="py-0">
        <CardContent className="flex flex-wrap items-end gap-3 p-4">
          <div className="space-y-1.5">
            <Label>Período</Label>
            <Tabs
              value={period}
              onValueChange={(value) => {
                if (isPeriodFilter(value)) {
                  setPeriod(value)
                  resetSectionPages()
                }
              }}
            >
              <TabsList>
                <TabsTrigger value="day">Día</TabsTrigger>
                <TabsTrigger value="month">Mes</TabsTrigger>
                <TabsTrigger value="range">Rango</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          {period === 'day' && (
            <div className="w-44 space-y-1.5">
              <Label htmlFor="report-day">Día</Label>
              <Input
                id="report-day"
                type="date"
                value={selectedDay}
                onChange={(event) => {
                  if (event.target.value) {
                    setSelectedDay(event.target.value)
                    resetSectionPages()
                  }
                }}
              />
            </div>
          )}

          {period === 'month' && (
            <>
              <div className="w-40 space-y-1.5">
                <Label htmlFor="report-month">Mes</Label>
                <Select
                  value={String(selectedMonth)}
                  onValueChange={(value) => {
                    setSelectedMonth(Number(value))
                    resetSectionPages()
                  }}
                >
                  <SelectTrigger id="report-month" aria-label="Mes" className="w-full">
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
                <Label htmlFor="report-year">Año</Label>
                <Select
                  value={String(selectedYear)}
                  onValueChange={(value) => {
                    setSelectedYear(Number(value))
                    resetSectionPages()
                  }}
                >
                  <SelectTrigger id="report-year" aria-label="Año" className="w-full">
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
            </>
          )}

          {period === 'range' && (
            <>
              <div className="w-44 space-y-1.5">
                <Label htmlFor="report-from">Desde</Label>
                <Input
                  id="report-from"
                  type="date"
                  value={rangeStart}
                  onChange={(event) => {
                    const nextStart = event.target.value
                    if (!nextStart) return
                    setRangeStart(nextStart)
                    if (nextStart > rangeEnd) setRangeEnd(nextStart)
                    resetSectionPages()
                  }}
                />
              </div>

              <div className="w-44 space-y-1.5">
                <Label htmlFor="report-to">Hasta</Label>
                <Input
                  id="report-to"
                  type="date"
                  value={rangeEnd}
                  onChange={(event) => {
                    const nextEnd = event.target.value
                    if (!nextEnd) return
                    setRangeEnd(nextEnd)
                    if (nextEnd < rangeStart) setRangeStart(nextEnd)
                    resetSectionPages()
                  }}
                />
              </div>
            </>
          )}

          {/* Sucursal */}
          <div className="w-56 space-y-1.5">
            <Label htmlFor="report-branch">Sucursal</Label>
            {isAdmin ? (
              <Select
                value={branch ?? ALL_BRANCHES}
                onValueChange={(value) => {
                  setBranch(value === ALL_BRANCHES ? null : value)
                  resetSectionPages()
                }}
              >
                <SelectTrigger id="report-branch" aria-label="Sucursal" className="w-full">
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
            ) : (
              <div
                id="report-branch"
                className="flex h-9 items-center rounded-md border border-input bg-muted px-3 text-sm text-muted-foreground"
              >
                {profile?.branchName || 'Mi sucursal'}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <Card className="py-0">
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-muted-foreground">Ingresos</span>
              <div className="flex size-8 items-center justify-center rounded-md bg-success/15 text-success">
                <TrendingUp className="size-4" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold tracking-tight text-foreground tabular-nums">
              {formatCurrency(totalIncome)}
            </p>
          </CardContent>
        </Card>

        <Card className="py-0">
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-muted-foreground">Egresos</span>
              <div className="flex size-8 items-center justify-center rounded-md bg-destructive/10 text-destructive">
                <TrendingDown className="size-4" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold tracking-tight text-foreground tabular-nums">
              {formatCurrency(totalExpenses)}
            </p>
          </CardContent>
        </Card>

        <Card className="py-0">
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-muted-foreground">Neto</span>
              <div className="flex size-8 items-center justify-center rounded-md bg-primary/10 text-primary">
                <Scale className="size-4" />
              </div>
            </div>
            <p
              className={cn(
                'mt-3 text-2xl font-bold tracking-tight tabular-nums',
                netBalance < 0 ? 'text-destructive' : 'text-foreground',
              )}
            >
              {formatCurrency(netBalance)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Error */}
      {reportQuery.isError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive"
        >
          <span>{getErrorMessage(reportQuery.error)}</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void reportQuery.refetch()}
          >
            Reintentar
          </Button>
        </div>
      )}

      {/* Secciones */}
      {reportQuery.isPending ? (
        <div className="space-y-4">
          <Skeleton className="h-44 w-full rounded-xl" />
          <Skeleton className="h-44 w-full rounded-xl" />
        </div>
      ) : (
        <div
          className={cn(
            'space-y-6 transition-opacity duration-150',
            reportQuery.isPlaceholderData && reportQuery.isFetching && 'opacity-60',
          )}
        >
          {/* 1. Ingresos por nuevas ventas */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-foreground">
                Ingresos por nuevas ventas
              </h2>
              <span className="text-base font-bold text-success tabular-nums">
                {formatCurrency(totalNewSales)}
              </span>
            </div>

            {newSalesChips.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {newSalesChips.map((chip) => (
                  <Badge
                    key={chip.label}
                    variant="outline"
                    className="border-success/30 bg-success/10 font-medium text-success tabular-nums"
                  >
                    {chip.label}: {formatCurrency(chip.total)}
                  </Badge>
                ))}
              </div>
            )}

            {newSalesPayments.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center gap-2 py-8 text-center">
                  <Receipt className="size-6 text-muted-foreground" />
                  <p className="text-sm font-medium text-foreground">Sin nuevas ventas</p>
                  <p className="text-xs text-muted-foreground">
                    No hay ingresos por nuevas ventas en este período.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <Card className="gap-0 overflow-hidden py-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-28">Fecha</TableHead>
                        <TableHead>Paciente</TableHead>
                        <TableHead className="w-28">Folio</TableHead>
                        <TableHead className="w-32">Método</TableHead>
                        <TableHead className="w-32 text-right">Monto</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {slicePage(newSalesPayments, newSalesPage).map((p, index) => (
                        <TableRow key={p.id ?? `${p.saleId}-${index}`}>
                          <TableCell className="tabular-nums">
                            {formatShortDate(p.paymentDate) || p.paymentDate || '—'}
                          </TableCell>
                          <TableCell className="max-w-xs truncate">
                            {p.patientName || '—'}
                          </TableCell>
                          <TableCell className="font-mono text-xs">{p.saleFolio || '—'}</TableCell>
                          <TableCell>
                            {p.paymentMethod ? getPaymentMethodLabel(p.paymentMethod) : '—'}
                          </TableCell>
                          <TableCell className="text-right font-semibold tabular-nums">
                            {formatCurrency(p.amount)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                <SectionPaginator
                  page={newSalesPage}
                  total={newSalesPayments.length}
                  onPage={setNewSalesPage}
                />
              </Card>
            )}
          </section>

          {/* 2. Ingresos por saldos pagados */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-foreground">
                Ingresos por saldos pagados
              </h2>
              <span className="text-base font-bold text-success tabular-nums">
                {formatCurrency(totalBalancePayments)}
              </span>
            </div>

            {balanceChips.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {balanceChips.map((chip) => (
                  <Badge
                    key={chip.label}
                    variant="outline"
                    className="border-primary/30 bg-primary/10 font-medium text-primary tabular-nums"
                  >
                    {chip.label}: {formatCurrency(chip.total)}
                  </Badge>
                ))}
              </div>
            )}

            {balancePayments.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center gap-2 py-8 text-center">
                  <Receipt className="size-6 text-muted-foreground" />
                  <p className="text-sm font-medium text-foreground">Sin saldos pagados</p>
                  <p className="text-xs text-muted-foreground">
                    No hay abonos sobre ventas existentes en este período.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <Card className="gap-0 overflow-hidden py-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-28">Fecha</TableHead>
                        <TableHead>Paciente</TableHead>
                        <TableHead className="w-28">Folio</TableHead>
                        <TableHead className="w-32">Método</TableHead>
                        <TableHead className="w-32 text-right">Monto</TableHead>
                        <TableHead className="w-36 text-right">Saldo de la venta</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {slicePage(balancePayments, balancePage).map((p, index) => {
                        const rest = p.balanceDue ?? 0
                        return (
                          <TableRow key={p.id ?? `${p.saleId}-${index}`}>
                            <TableCell className="tabular-nums">
                              {formatShortDate(p.paymentDate) || p.paymentDate || '—'}
                            </TableCell>
                            <TableCell className="max-w-xs truncate">
                              {p.patientName || '—'}
                            </TableCell>
                            <TableCell className="font-mono text-xs">
                              {p.saleFolio || '—'}
                            </TableCell>
                            <TableCell>
                              {p.paymentMethod ? getPaymentMethodLabel(p.paymentMethod) : '—'}
                            </TableCell>
                            <TableCell className="text-right font-semibold tabular-nums">
                              {formatCurrency(p.amount)}
                            </TableCell>
                            <TableCell
                              className={cn(
                                'text-right tabular-nums',
                                rest > 0 && 'font-medium text-destructive',
                              )}
                            >
                              {formatCurrency(rest)}
                            </TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </div>
                <SectionPaginator
                  page={balancePage}
                  total={balancePayments.length}
                  onPage={setBalancePage}
                />
              </Card>
            )}
          </section>

          {/* 3. Egresos */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-foreground">Egresos</h2>
              <span className="text-base font-bold text-destructive tabular-nums">
                {formatCurrency(totalExpenses)}
              </span>
            </div>

            {expenseChips.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {expenseChips.map((chip) => (
                  <Badge
                    key={chip.label}
                    variant="outline"
                    className="border-destructive/30 bg-destructive/10 font-medium text-destructive tabular-nums"
                  >
                    {chip.label}: {formatCurrency(chip.total)}
                  </Badge>
                ))}
              </div>
            )}

            {expenses.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center gap-2 py-8 text-center">
                  <Banknote className="size-6 text-muted-foreground" />
                  <p className="text-sm font-medium text-foreground">Sin egresos</p>
                  <p className="text-xs text-muted-foreground">
                    No hay egresos registrados en este período.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <Card className="gap-0 overflow-hidden py-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-28">Fecha</TableHead>
                        <TableHead className="w-44">Categoría</TableHead>
                        <TableHead>Descripción</TableHead>
                        <TableHead className="w-36">Sucursal</TableHead>
                        <TableHead className="w-32 text-right">Monto</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {slicePage(expenses, expensesPage).map((e) => (
                        <TableRow key={e.id}>
                          <TableCell className="tabular-nums">
                            {formatShortDate(e.date) || e.date || '—'}
                          </TableCell>
                          <TableCell>
                            <span className="inline-flex items-center gap-1.5">
                              {e.categoryColor && (
                                <span
                                  aria-hidden="true"
                                  className="size-2 shrink-0 rounded-full"
                                  style={{ backgroundColor: e.categoryColor }}
                                />
                              )}
                              <span className="truncate">{e.categoryName || 'Sin categoría'}</span>
                            </span>
                          </TableCell>
                          <TableCell className="max-w-xs truncate">{e.description}</TableCell>
                          <TableCell>{e.branchName || 'Global'}</TableCell>
                          <TableCell className="text-right font-semibold text-destructive tabular-nums">
                            {formatCurrency(e.amount)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                <SectionPaginator
                  page={expensesPage}
                  total={expenses.length}
                  onPage={setExpensesPage}
                />
              </Card>
            )}
          </section>
        </div>
      )}
    </div>
  )
}

export { PaymentsReportPage as Component }
