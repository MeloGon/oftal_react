import { useState } from 'react'
import { Glasses, Loader2, Plus, SquarePen, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { getErrorMessage, type Resin, type StockFilter } from '@/domain'
import { formatCurrency } from '@/lib/format'
import { cn } from '@/lib/utils'
import {
  InventoryFiltersBar,
  InventoryKpiGrid,
  InventoryPaginator,
  StockValue,
} from '../components/InventoryShell'
import { ResinFormDialog } from '../components/ResinFormDialog'
import {
  useRemoveResinMutation,
  useResinsInventoryQuery,
  useResinsStockCountsQuery,
} from '../queries'

function joinPair(a: string | null, b: string | null): string {
  const joined = [a?.trim(), b?.trim()].filter(Boolean).join(' / ')
  return joined || '—'
}

/**
 * Pantalla de Inventario de resinas (≈ `ResinsView` + `Resins` provider en `oftal_web`).
 * Permite filtrar por texto y estado de stock (`all` | `low` 1–2 | `out` 0),
 * crear/editar resinas y darlas de baja vía RPC `remove_resin` (borra o archiva si ya se vendió).
 */
export function ResinsPage() {
  const [searchInput, setSearchInput] = useState('')
  const [appliedQuery, setAppliedQuery] = useState('')
  const [stock, setStock] = useState<StockFilter>('all')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(25)

  const [formOpen, setFormOpen] = useState(false)
  const [resinToEdit, setResinToEdit] = useState<Resin | null>(null)
  const [resinToDelete, setResinToDelete] = useState<Resin | null>(null)

  const tableQuery = useResinsInventoryQuery({
    query: appliedQuery,
    stock,
    page,
    pageSize,
  })
  const countsQuery = useResinsStockCountsQuery({ query: appliedQuery })
  const removeResin = useRemoveResinMutation()

  const items = tableQuery.data?.items ?? []
  const total = tableQuery.data?.total ?? 0
  const counts = countsQuery.data ?? { all: 0, low: 0, out: 0 }

  const openCreate = () => {
    setResinToEdit(null)
    setFormOpen(true)
  }

  const openEdit = (resin: Resin) => {
    setResinToEdit(resin)
    setFormOpen(true)
  }

  const handleDeleteConfirm = async () => {
    if (!resinToDelete) return
    const target = resinToDelete
    try {
      const outcome = await removeResin.mutateAsync(target)
      if (outcome === 'archived') {
        toast.success('Resina archivada', {
          description: 'Ya se vendió, así que se oculta en vez de borrarse.',
        })
      } else {
        toast.success('Resina eliminada')
      }
      setResinToDelete(null)
    } catch (err) {
      toast.error('No se pudo eliminar', { description: getErrorMessage(err) })
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button type="button" onClick={openCreate}>
          <Plus className="size-4" />
          Nueva resina
        </Button>
      </div>

      <InventoryKpiGrid
        counts={counts}
        totalIcon={<Glasses className="size-4" />}
        outLabel="Agotadas"
      />

      <InventoryFiltersBar
        searchId="resins-search"
        placeholder="Descripción, diseño, material…"
        searchInput={searchInput}
        onSearchInputChange={setSearchInput}
        onSearchSubmit={() => {
          setAppliedQuery(searchInput.trim())
          setPage(1)
        }}
        onClearSearch={() => {
          setSearchInput('')
          if (appliedQuery) {
            setAppliedQuery('')
            setPage(1)
          }
        }}
        stock={stock}
        counts={counts}
        onStockChange={(next) => {
          setStock(next)
          setPage(1)
        }}
        allLabel="Todas"
        outLabel="Agotadas"
      />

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

      {!tableQuery.isPending && items.length === 0 && !tableQuery.isError ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Glasses className="size-6" />
            </div>
            <div className="space-y-1">
              <p className="text-base font-medium text-foreground">Sin resinas</p>
              <p className="text-sm text-muted-foreground">
                No encontramos resinas con este filtro.
              </p>
            </div>
            <Button type="button" onClick={openCreate}>
              <Plus className="size-4" />
              Nueva resina
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card className="gap-0 overflow-hidden py-0">
          <div
            className={cn(
              'overflow-x-auto transition-opacity duration-150',
              tableQuery.isPlaceholderData && tableQuery.isFetching && 'opacity-60',
            )}
          >
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Descripción</TableHead>
                  <TableHead className="w-44">Diseño / Línea</TableHead>
                  <TableHead className="w-44">Material / Tecnología</TableHead>
                  <TableHead className="w-24 text-right">Cantidad</TableHead>
                  <TableHead className="w-28 text-right">Precio</TableHead>
                  <TableHead className="w-32 text-right">Precio interno</TableHead>
                  <TableHead className="w-24 text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {tableQuery.isPending
                  ? Array.from({ length: 8 }).map((_, index) => (
                      <TableRow key={index}>
                        <TableCell>
                          <Skeleton className="h-4 w-48" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="h-4 w-28" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="h-4 w-28" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="ml-auto h-4 w-12" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="ml-auto h-4 w-16" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="ml-auto h-4 w-16" />
                        </TableCell>
                        <TableCell />
                      </TableRow>
                    ))
                  : items.map((resin) => {
                      const title = resin.description?.trim() || '—'
                      return (
                        <TableRow key={resin.id}>
                          <TableCell className="max-w-xs truncate font-medium text-foreground">
                            {title}
                          </TableCell>
                          <TableCell className="max-w-44 truncate text-muted-foreground">
                            {joinPair(resin.design, resin.line)}
                          </TableCell>
                          <TableCell className="max-w-44 truncate text-muted-foreground">
                            {joinPair(resin.material, resin.technology)}
                          </TableCell>
                          <TableCell className="text-right">
                            <StockValue value={resin.quantity ?? 0} />
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {formatCurrency(resin.price ?? 0)}
                          </TableCell>
                          <TableCell className="text-right text-muted-foreground tabular-nums">
                            {formatCurrency(resin.internalPrice ?? 0)}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="inline-flex items-center justify-end gap-1">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                aria-label={`Editar resina ${title}`}
                                onClick={() => openEdit(resin)}
                              >
                                <SquarePen className="size-4 text-muted-foreground" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                aria-label={`Eliminar resina ${title}`}
                                onClick={() => setResinToDelete(resin)}
                                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                              >
                                <Trash2 className="size-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    })}
              </TableBody>
            </Table>
          </div>

          <InventoryPaginator
            page={page}
            pageSize={pageSize}
            total={total}
            onPageChange={setPage}
            onPageSizeChange={(nextSize) => {
              setPageSize(nextSize)
              setPage(1)
            }}
          />
        </Card>
      )}

      <ResinFormDialog open={formOpen} onOpenChange={setFormOpen} resin={resinToEdit} />

      <AlertDialog
        open={Boolean(resinToDelete)}
        onOpenChange={(next) => {
          if (!next && !removeResin.isPending) setResinToDelete(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar esta resina?</AlertDialogTitle>
            <AlertDialogDescription>
              «{resinToDelete?.description ?? ''}»: si nunca se vendió se elimina; si ya se vendió
              se archiva y deja de aparecer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={removeResin.isPending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={removeResin.isPending}
              onClick={(event) => {
                event.preventDefault()
                void handleDeleteConfirm()
              }}
            >
              {removeResin.isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>Eliminando…</span>
                </>
              ) : (
                'Eliminar resina'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

export { ResinsPage as Component }
