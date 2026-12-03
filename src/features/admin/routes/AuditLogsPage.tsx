import { useState } from 'react'
import { ChevronLeft, ChevronRight, Clock, Search, ShieldCheck, Trash2, X } from 'lucide-react'
import { useSearchParams } from 'react-router'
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
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { getErrorMessage } from '@/domain'
import { formatDateTime, formatShortDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useAuditLogsSearchQuery, useAuditLogsStatsQuery } from '../queries'

const PAGE_SIZE_OPTIONS = [10, 25, 50] as const

const ACTION_LABELS: Readonly<Record<string, string>> = {
  create_resin: 'Crear resina',
  update_resin: 'Editar resina',
  delete_resin: 'Eliminar resina',
  archive_resin: 'Archivar resina',
  create_mount: 'Crear armazón',
  update_mount: 'Editar armazón',
  delete_mount: 'Eliminar armazón',
  archive_mount: 'Archivar armazón',
  create_sale: 'Crear venta',
  delete_sale: 'Eliminar venta',
  change_date: 'Cambiar fecha',
  register_payment: 'Registrar pago',
}

function formatDetail(detail: Record<string, unknown>): string {
  const entries = Object.entries(detail)
  if (entries.length === 0) return '—'
  return entries
    .map(([key, value]) => {
      const formatted =
        typeof value === 'object' && value !== null ? JSON.stringify(value) : String(value ?? '')
      return `${key}: ${formatted}`
    })
    .join(' · ')
}

/**
 * Visor de Auditoría (≈ `AuditLogsView` en `oftal_web`, rol mínimo: admin).
 * Lee `?q=<correo>` cuando se navega desde "Ver auditoría" en Usuarios.
 */
export function AuditLogsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const initialQuery = searchParams.get('q')?.trim() ?? ''

  const [searchInput, setSearchInput] = useState(initialQuery)
  const [appliedQuery, setAppliedQuery] = useState(initialQuery)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(25)

  const logsQuery = useAuditLogsSearchQuery({ query: appliedQuery, page, pageSize })
  const statsQuery = useAuditLogsStatsQuery()

  const items = logsQuery.data?.items ?? []
  const total = logsQuery.data?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const effectivePage = Math.min(page, totalPages)
  const stats = statsQuery.data

  const applySearch = (nextText: string) => {
    const trimmed = nextText.trim()
    setAppliedQuery(trimmed)
    setPage(1)
    if (trimmed) {
      setSearchParams({ q: trimmed }, { replace: true })
    } else {
      setSearchParams({}, { replace: true })
    }
  }

  return (
    <div className="space-y-4">
      {/* KPIs */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <Card className="py-0">
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-muted-foreground">Registros</span>
              <div className="flex size-8 items-center justify-center rounded-md bg-primary/10 text-primary">
                <ShieldCheck className="size-4" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold tracking-tight text-foreground tabular-nums">
              {stats ? stats.total : '—'}
            </p>
          </CardContent>
        </Card>

        <Card className="py-0">
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-muted-foreground">Más antiguo</span>
              <div className="flex size-8 items-center justify-center rounded-md bg-primary/10 text-primary">
                <Clock className="size-4" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold tracking-tight text-foreground tabular-nums">
              {stats?.oldest ? formatShortDate(stats.oldest) : '—'}
            </p>
          </CardContent>
        </Card>

        <Card className="py-0">
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-muted-foreground">
                Por limpiar (&gt; 3 meses)
              </span>
              <div className="flex size-8 items-center justify-center rounded-md bg-warning/20 text-warning-foreground dark:text-warning">
                <Trash2 className="size-4" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold tracking-tight text-foreground tabular-nums">
              {stats ? stats.pendingCleanup : '—'}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              El cron las borra el 1.° de cada mes.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Buscador */}
      <Card className="py-0">
        <CardContent className="p-4">
          <form
            onSubmit={(event) => {
              event.preventDefault()
              applySearch(searchInput)
            }}
            className="flex flex-col gap-3 sm:flex-row sm:items-end"
          >
            <div className="min-w-0 flex-1 space-y-1.5">
              <Label htmlFor="audit-search">Buscar</Label>
              <div className="relative">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                />
                <Input
                  id="audit-search"
                  placeholder="Acción, entidad, ID o correo"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  className="pr-9 pl-9"
                />
                {searchInput.length > 0 && (
                  <button
                    type="button"
                    aria-label="Limpiar búsqueda"
                    onClick={() => {
                      setSearchInput('')
                      if (appliedQuery) applySearch('')
                    }}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-xs p-0.5 text-muted-foreground hover:text-foreground"
                  >
                    <X className="size-4" />
                  </button>
                )}
              </div>
            </div>

            <Button type="submit">Buscar</Button>
          </form>
        </CardContent>
      </Card>

      {/* Error */}
      {logsQuery.isError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive"
        >
          <span>{getErrorMessage(logsQuery.error)}</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void logsQuery.refetch()}
          >
            Reintentar
          </Button>
        </div>
      )}

      {/* Tabla o estado vacío */}
      {!logsQuery.isPending && items.length === 0 && !logsQuery.isError ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-2 py-12 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <ShieldCheck className="size-6" />
            </div>
            <p className="text-base font-medium text-foreground">Sin registros</p>
            <p className="text-sm text-muted-foreground">No hay movimientos con este filtro.</p>
          </CardContent>
        </Card>
      ) : (
        <Card className="gap-0 overflow-hidden py-0">
          <div
            className={cn(
              'overflow-x-auto transition-opacity duration-150',
              logsQuery.isPlaceholderData && logsQuery.isFetching && 'opacity-60',
            )}
          >
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-36">Fecha</TableHead>
                  <TableHead className="w-40">Acción</TableHead>
                  <TableHead className="w-44">Entidad</TableHead>
                  <TableHead className="w-48">Usuario</TableHead>
                  <TableHead>Detalle</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logsQuery.isPending
                  ? Array.from({ length: 8 }).map((_, idx) => (
                      <TableRow key={idx}>
                        <TableCell>
                          <Skeleton className="h-4 w-28" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="h-4 w-28" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="h-4 w-24" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="h-4 w-36" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="h-4 w-56" />
                        </TableCell>
                      </TableRow>
                    ))
                  : items.map((entry) => {
                      const detailText = formatDetail(entry.detail)
                      return (
                        <TableRow key={entry.id}>
                          <TableCell className="text-xs tabular-nums">
                            {formatDateTime(entry.createdAt) || '—'}
                          </TableCell>
                          <TableCell className="font-medium text-foreground">
                            {ACTION_LABELS[entry.action] ?? entry.action}
                          </TableCell>
                          <TableCell className="max-w-44 truncate">
                            <span>{entry.entity}</span>{' '}
                            {entry.entityId && (
                              <span className="font-mono text-xs text-muted-foreground">
                                #{entry.entityId}
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="max-w-48 truncate text-muted-foreground">
                            {entry.userEmail || '—'}
                          </TableCell>
                          <TableCell className="max-w-sm">
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <p className="truncate text-xs text-muted-foreground">
                                  {detailText}
                                </p>
                              </TooltipTrigger>
                              <TooltipContent className="max-w-md break-words">
                                {detailText}
                              </TooltipContent>
                            </Tooltip>
                          </TableCell>
                        </TableRow>
                      )
                    })}
              </TableBody>
            </Table>
          </div>

          {total > 0 && (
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
    </div>
  )
}

export { AuditLogsPage as Component }
