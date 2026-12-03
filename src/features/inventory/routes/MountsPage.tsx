import { useState } from 'react'
import { Loader2, Plus, ScanEye, SquarePen, Trash2 } from 'lucide-react'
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
import { getErrorMessage, type Mount, type StockFilter } from '@/domain'
import { formatCurrency } from '@/lib/format'
import { cn } from '@/lib/utils'
import {
  InventoryFiltersBar,
  InventoryKpiGrid,
  InventoryPaginator,
  StockValue,
} from '../components/InventoryShell'
import { MountFormDialog } from '../components/MountFormDialog'
import {
  useInventoryBranchesQuery,
  useMountsInventoryQuery,
  useMountsStockCountsQuery,
  useRemoveMountMutation,
} from '../queries'

const ALL_BRANCHES = '__all__'

/**
 * Pantalla de Inventario de armazones (≈ `MountsView` + `Mounts` provider en `oftal_web`).
 * Permite filtrar por texto, sucursal y estado de stock (`all` | `low` 1–2 | `out` 0),
 * crear/editar armazones y darlos de baja vía RPC `remove_mount` (borra o archiva si ya se vendió).
 */
export function MountsPage() {
  const [searchInput, setSearchInput] = useState('')
  const [appliedQuery, setAppliedQuery] = useState('')
  const [branch, setBranch] = useState<string | null>(null)
  const [stock, setStock] = useState<StockFilter>('all')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(25)

  const [formOpen, setFormOpen] = useState(false)
  const [mountToEdit, setMountToEdit] = useState<Mount | null>(null)
  const [mountToDelete, setMountToDelete] = useState<Mount | null>(null)

  const tableQuery = useMountsInventoryQuery({
    query: appliedQuery,
    branch,
    stock,
    page,
    pageSize,
  })
  const countsQuery = useMountsStockCountsQuery({ query: appliedQuery, branch })
  const branchesQuery = useInventoryBranchesQuery()
  const removeMount = useRemoveMountMutation()

  const items = tableQuery.data?.items ?? []
  const total = tableQuery.data?.total ?? 0
  const counts = countsQuery.data ?? { all: 0, low: 0, out: 0 }
  const branches = branchesQuery.data ?? []

  const openCreate = () => {
    setMountToEdit(null)
    setFormOpen(true)
  }

  const openEdit = (mount: Mount) => {
    setMountToEdit(mount)
    setFormOpen(true)
  }

  const handleDeleteConfirm = async () => {
    if (!mountToDelete) return
    const target = mountToDelete
    try {
      const outcome = await removeMount.mutateAsync(target)
      if (outcome === 'archived') {
        toast.success('Armazón archivado', {
          description: 'Ya se vendió, así que se oculta en vez de borrarse.',
        })
      } else {
        toast.success('Armazón eliminado')
      }
      setMountToDelete(null)
    } catch (err) {
      toast.error('No se pudo eliminar', { description: getErrorMessage(err) })
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button type="button" onClick={openCreate}>
          <Plus className="size-4" />
          Nuevo armazón
        </Button>
      </div>

      <InventoryKpiGrid
        counts={counts}
        totalIcon={<ScanEye className="size-4" />}
        outLabel="Agotados"
      />

      <InventoryFiltersBar
        searchId="mounts-search"
        placeholder="Marca o modelo"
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
        allLabel="Todos"
        outLabel="Agotados"
        extra={
          <div className="space-y-1.5 xl:w-48">
            <Label htmlFor="mounts-branch">Sucursal</Label>
            <Select
              value={branch ?? ALL_BRANCHES}
              onValueChange={(value) => {
                setBranch(value === ALL_BRANCHES ? null : value)
                setPage(1)
              }}
            >
              <SelectTrigger id="mounts-branch" aria-label="Sucursal" className="w-full">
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
        }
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
              <ScanEye className="size-6" />
            </div>
            <div className="space-y-1">
              <p className="text-base font-medium text-foreground">Sin armazones</p>
              <p className="text-sm text-muted-foreground">
                No encontramos armazones con este filtro.
              </p>
            </div>
            <Button type="button" onClick={openCreate}>
              <Plus className="size-4" />
              Nuevo armazón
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
                  <TableHead>Marca / Modelo</TableHead>
                  <TableHead className="w-28">Color</TableHead>
                  <TableHead className="w-40">Código de barras</TableHead>
                  <TableHead className="w-36">Sucursal</TableHead>
                  <TableHead className="w-28 text-right">Existencias</TableHead>
                  <TableHead className="w-28 text-right">Precio</TableHead>
                  <TableHead className="w-24 text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {tableQuery.isPending
                  ? Array.from({ length: 8 }).map((_, index) => (
                      <TableRow key={index}>
                        <TableCell>
                          <Skeleton className="h-4 w-44" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="h-4 w-16" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="h-4 w-28" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="h-4 w-24" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="ml-auto h-4 w-12" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="ml-auto h-4 w-16" />
                        </TableCell>
                        <TableCell />
                      </TableRow>
                    ))
                  : items.map((mount) => {
                      const title = `${mount.brand} ${mount.model}`.trim() || '—'
                      return (
                        <TableRow key={mount.id}>
                          <TableCell className="max-w-xs whitespace-normal">
                            <p className="font-medium text-foreground">{title}</p>
                            {mount.description && (
                              <p className="text-xs text-muted-foreground">{mount.description}</p>
                            )}
                          </TableCell>
                          <TableCell>{mount.color || '—'}</TableCell>
                          <TableCell className="font-mono text-xs">
                            {mount.barcode || '—'}
                          </TableCell>
                          <TableCell>{mount.branchName || 'Sin sucursal'}</TableCell>
                          <TableCell className="text-right">
                            <StockValue value={mount.stock} />
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {formatCurrency(mount.price)}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="inline-flex items-center justify-end gap-1">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                aria-label={`Editar armazón ${title}`}
                                onClick={() => openEdit(mount)}
                              >
                                <SquarePen className="size-4 text-muted-foreground" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                aria-label={`Eliminar armazón ${title}`}
                                onClick={() => setMountToDelete(mount)}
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

      <MountFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        mount={mountToEdit}
        branches={branches}
      />

      <AlertDialog
        open={Boolean(mountToDelete)}
        onOpenChange={(next) => {
          if (!next && !removeMount.isPending) setMountToDelete(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar este armazón?</AlertDialogTitle>
            <AlertDialogDescription>
              «{`${mountToDelete?.brand ?? ''} ${mountToDelete?.model ?? ''}`.trim()}»: si nunca se
              vendió se elimina; si ya se vendió se archiva y deja de aparecer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={removeMount.isPending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={removeMount.isPending}
              onClick={(event) => {
                event.preventDefault()
                void handleDeleteConfirm()
              }}
            >
              {removeMount.isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>Eliminando…</span>
                </>
              ) : (
                'Eliminar armazón'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

export { MountsPage as Component }
