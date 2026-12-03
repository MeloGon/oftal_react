import type { ReactNode } from 'react'
import { AlertTriangle, ChevronLeft, ChevronRight, Search, X } from 'lucide-react'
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
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { StockCounts, StockFilter } from '@/domain'
import { cn } from '@/lib/utils'

const PAGE_SIZE_OPTIONS = [10, 25, 50] as const

function isStockFilter(value: string): value is StockFilter {
  return value === 'all' || value === 'low' || value === 'out'
}

interface InventoryKpiGridProps {
  readonly counts: StockCounts
  readonly totalIcon: ReactNode
  readonly outLabel: string
}

/** 3 tarjetas KPI compartidas entre Armazones y Resinas (≈ `InventoryPage` en Flutter). */
export function InventoryKpiGrid({ counts, totalIcon, outLabel }: InventoryKpiGridProps) {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
      <Card className="py-0">
        <CardContent className="p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-muted-foreground">Registros</span>
            <div className="flex size-8 items-center justify-center rounded-md bg-primary/10 text-primary">
              {totalIcon}
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold tracking-tight text-foreground tabular-nums">
            {counts.all}
          </p>
        </CardContent>
      </Card>

      <Card className="py-0">
        <CardContent className="p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-muted-foreground">Stock bajo</span>
            <div className="flex size-8 items-center justify-center rounded-md bg-warning/20 text-warning-foreground dark:text-warning">
              <AlertTriangle className="size-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold tracking-tight text-foreground tabular-nums">
            {counts.low}
          </p>
        </CardContent>
      </Card>

      <Card className="py-0">
        <CardContent className="p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-muted-foreground">{outLabel}</span>
            <div className="flex size-8 items-center justify-center rounded-md bg-destructive/10 text-destructive">
              <AlertTriangle className="size-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold tracking-tight text-foreground tabular-nums">
            {counts.out}
          </p>
        </CardContent>
      </Card>
    </div>
  )
}

interface InventoryFiltersBarProps {
  readonly searchId: string
  readonly placeholder: string
  readonly searchInput: string
  readonly onSearchInputChange: (value: string) => void
  readonly onSearchSubmit: () => void
  readonly onClearSearch: () => void
  readonly stock: StockFilter
  readonly counts: StockCounts
  readonly onStockChange: (stock: StockFilter) => void
  readonly allLabel: string
  readonly outLabel: string
  readonly extra?: ReactNode
}

/** Barra de filtros compartida: búsqueda + slot extra opcional (sucursal) + tabs de stock. */
export function InventoryFiltersBar({
  searchId,
  placeholder,
  searchInput,
  onSearchInputChange,
  onSearchSubmit,
  onClearSearch,
  stock,
  counts,
  onStockChange,
  allLabel,
  outLabel,
  extra,
}: InventoryFiltersBarProps) {
  return (
    <Card className="py-0">
      <CardContent className="p-4">
        <form
          onSubmit={(event) => {
            event.preventDefault()
            onSearchSubmit()
          }}
          className="flex flex-col gap-3 xl:flex-row xl:items-end"
        >
          <div className="min-w-0 flex-1 space-y-1.5">
            <Label htmlFor={searchId}>Buscar</Label>
            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                id={searchId}
                placeholder={placeholder}
                value={searchInput}
                onChange={(event) => onSearchInputChange(event.target.value)}
                className="pr-9 pl-9"
              />
              {searchInput.length > 0 && (
                <button
                  type="button"
                  aria-label="Limpiar búsqueda"
                  onClick={onClearSearch}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-xs p-0.5 text-muted-foreground hover:text-foreground"
                >
                  <X className="size-4" />
                </button>
              )}
            </div>
          </div>

          {extra}

          <div className="flex flex-wrap items-end gap-2">
            <Tabs
              value={stock}
              onValueChange={(value) => {
                if (isStockFilter(value)) onStockChange(value)
              }}
            >
              <TabsList>
                <TabsTrigger value="all" className="gap-1.5">
                  <span>{allLabel}</span>
                  <span className="text-xs text-muted-foreground tabular-nums">{counts.all}</span>
                </TabsTrigger>
                <TabsTrigger value="low" className="gap-1.5">
                  <span>Stock bajo</span>
                  <span className="text-xs text-muted-foreground tabular-nums">{counts.low}</span>
                </TabsTrigger>
                <TabsTrigger value="out" className="gap-1.5">
                  <span>{outLabel}</span>
                  <span className="text-xs text-muted-foreground tabular-nums">{counts.out}</span>
                </TabsTrigger>
              </TabsList>
            </Tabs>

            <Button type="submit">Buscar</Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}

/** Existencias en rojo si es 0, ámbar si es 1–2, normal si es 3+. */
export function StockValue({ value }: { readonly value: number }) {
  return (
    <span
      className={cn(
        'tabular-nums',
        value === 0 && 'font-semibold text-destructive',
        value > 0 && value <= 2 && 'font-semibold text-warning-foreground dark:text-warning',
      )}
    >
      {value}
    </span>
  )
}

interface InventoryPaginatorProps {
  readonly page: number
  readonly pageSize: number
  readonly total: number
  readonly onPageChange: (page: number) => void
  readonly onPageSizeChange: (size: number) => void
}

export function InventoryPaginator({
  page,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
}: InventoryPaginatorProps) {
  if (total <= 0) return null

  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const effectivePage = Math.min(page, totalPages)

  return (
    <div className="flex flex-col gap-3 border-t border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <span>Filas por página</span>
        <Select
          value={String(pageSize)}
          onValueChange={(value) => {
            onPageSizeChange(Number(value))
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
            onClick={() => onPageChange(Math.max(1, effectivePage - 1))}
            aria-label="Página anterior"
          >
            <ChevronLeft className="size-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            disabled={effectivePage >= totalPages}
            onClick={() => onPageChange(Math.min(totalPages, effectivePage + 1))}
            aria-label="Página siguiente"
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}
