import { useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  Plus,
  Receipt,
  Search,
  SlidersHorizontal,
  SquarePen,
  Tag,
  Trash2,
  Wallet,
  X,
} from 'lucide-react'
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
import { getErrorMessage, getPaymentMethodLabel, type Expense } from '@/domain'
import { formatCurrency, formatShortDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import { CategoriesDialog } from '../components/CategoriesDialog'
import { ExpenseFormDialog } from '../components/ExpenseFormDialog'
import {
  useDeleteExpenseMutation,
  useExpenseCategoriesQuery,
  useExpensesBranchesQuery,
  useExpensesTableQuery,
} from '../queries'

const ALL_BRANCHES = '__all__'
const PAGE_SIZE_OPTIONS = [10, 25, 50] as const

/**
 * Pantalla de Egresos (≈ `ExpensesView` + `Expenses` notifier en `oftal_web`).
 * CRUD completo de egresos y categorías con KPIs resumen, filtros por texto/sucursal y paginación.
 */
export function ExpensesPage() {
  const [searchInput, setSearchInput] = useState('')
  const [appliedQuery, setAppliedQuery] = useState('')
  const [branch, setBranch] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(25)

  // Estados declarativos de diálogos.
  const [formOpen, setFormOpen] = useState(false)
  const [expenseToEdit, setExpenseToEdit] = useState<Expense | null>(null)
  const [categoriesOpen, setCategoriesOpen] = useState(false)
  const [expenseToDelete, setExpenseToDelete] = useState<Expense | null>(null)

  const tableQuery = useExpensesTableQuery({
    query: appliedQuery,
    branch,
    page,
    pageSize,
  })
  const categoriesQuery = useExpenseCategoriesQuery()
  const branchesQuery = useExpensesBranchesQuery()
  const deleteExpense = useDeleteExpenseMutation()

  const items = tableQuery.data?.items ?? []
  const total = tableQuery.data?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const effectivePage = Math.min(page, totalPages)
  const categories = categoriesQuery.data ?? []
  const branches = branchesQuery.data ?? []

  // Suma de los egresos visibles en la página actual (mismo criterio que `ExpensesState.pageTotal`).
  const pageTotal = items.reduce((sum, item) => sum + item.amount, 0)

  const openCreateDialog = () => {
    setExpenseToEdit(null)
    setFormOpen(true)
  }

  const openEditDialog = (expense: Expense) => {
    setExpenseToEdit(expense)
    setFormOpen(true)
  }

  const handleApplySearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setAppliedQuery(searchInput.trim())
    setPage(1)
  }

  const handleClearFilters = () => {
    setSearchInput('')
    setAppliedQuery('')
    setBranch(null)
    setPage(1)
  }

  const handleDeleteConfirm = async () => {
    if (!expenseToDelete) return
    try {
      await deleteExpense.mutateAsync(expenseToDelete.id)
      toast.success('Egreso eliminado')
      setExpenseToDelete(null)
    } catch (err) {
      toast.error('No se pudo eliminar', { description: getErrorMessage(err) })
    }
  }

  const hasActiveFilters = Boolean(appliedQuery || branch !== null)

  return (
    <div className="space-y-4">
      {/* Acciones principales */}
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button type="button" variant="outline" onClick={() => setCategoriesOpen(true)}>
          <SlidersHorizontal className="size-4" />
          Categorías
        </Button>
        <Button type="button" onClick={openCreateDialog}>
          <Plus className="size-4" />
          Nuevo egreso
        </Button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <Card className="py-0">
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-muted-foreground">Total de la página</span>
              <div className="flex size-8 items-center justify-center rounded-md bg-destructive/10 text-destructive">
                <Wallet className="size-4" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold tracking-tight text-foreground tabular-nums">
              {formatCurrency(pageTotal)}
            </p>
          </CardContent>
        </Card>

        <Card className="py-0">
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-muted-foreground">Registros</span>
              <div className="flex size-8 items-center justify-center rounded-md bg-primary/10 text-primary">
                <Receipt className="size-4" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold tracking-tight text-foreground tabular-nums">
              {total}
            </p>
          </CardContent>
        </Card>

        <Card className="py-0">
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-muted-foreground">Categorías</span>
              <div className="flex size-8 items-center justify-center rounded-md bg-success/15 text-success">
                <Tag className="size-4" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold tracking-tight text-foreground tabular-nums">
              {categories.length}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filtros */}
      <Card className="py-0">
        <CardContent className="p-4">
          <form
            onSubmit={handleApplySearch}
            className="flex flex-col gap-3 lg:flex-row lg:items-end"
          >
            <div className="min-w-0 flex-1 space-y-1.5">
              <Label htmlFor="expenses-search">Buscar</Label>
              <div className="relative">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                />
                <Input
                  id="expenses-search"
                  placeholder="Descripción o comprobante"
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

            <div className="space-y-1.5 lg:w-52">
              <Label htmlFor="expenses-branch">Sucursal</Label>
              <Select
                value={branch ?? ALL_BRANCHES}
                onValueChange={(value) => {
                  setBranch(value === ALL_BRANCHES ? null : value)
                  setPage(1)
                }}
              >
                <SelectTrigger id="expenses-branch" aria-label="Sucursal" className="w-full">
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
            onClick={() => void tableQuery.refetch()}
          >
            Reintentar
          </Button>
        </div>
      )}

      {/* Tabla o estado vacío */}
      {!tableQuery.isPending && items.length === 0 && !tableQuery.isError ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Receipt className="size-6" />
            </div>
            <div className="space-y-1">
              <p className="text-base font-medium text-foreground">Sin egresos</p>
              <p className="text-sm text-muted-foreground">
                No encontramos egresos con este filtro, o todavía no registraste ninguno.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {hasActiveFilters && (
                <Button type="button" variant="outline" onClick={handleClearFilters}>
                  Limpiar filtros
                </Button>
              )}
              <Button type="button" onClick={openCreateDialog}>
                <Plus className="size-4" />
                Nuevo egreso
              </Button>
            </div>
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
                  <TableHead className="w-28">Fecha</TableHead>
                  <TableHead className="w-32">Método</TableHead>
                  <TableHead className="w-36">Sucursal</TableHead>
                  <TableHead className="w-36">Registrado por</TableHead>
                  <TableHead className="w-32 text-right">Monto</TableHead>
                  <TableHead className="w-24 text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {tableQuery.isPending
                  ? Array.from({ length: 8 }).map((_, index) => (
                      <TableRow key={index}>
                        <TableCell>
                          <div className="space-y-1.5 py-1">
                            <Skeleton className="h-3.5 w-48" />
                            <Skeleton className="h-3 w-32" />
                          </div>
                        </TableCell>
                        <TableCell>
                          <Skeleton className="h-3.5 w-20" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="h-3.5 w-20" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="h-3.5 w-24" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="h-3.5 w-24" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="ml-auto h-3.5 w-16" />
                        </TableCell>
                        <TableCell />
                      </TableRow>
                    ))
                  : items.map((expense) => {
                      const subline = [expense.categoryName || 'Sin categoría', expense.receipt]
                        .filter(Boolean)
                        .join(' · ')

                      return (
                        <TableRow key={expense.id}>
                          <TableCell className="max-w-xs whitespace-normal">
                            <div className="space-y-0.5 py-0.5">
                              <div className="flex items-center gap-2">
                                {expense.categoryColor && (
                                  <span
                                    aria-hidden="true"
                                    className="size-2 shrink-0 rounded-full"
                                    style={{ backgroundColor: expense.categoryColor }}
                                  />
                                )}
                                <span className="truncate font-medium text-foreground">
                                  {expense.description}
                                </span>
                              </div>
                              <p className="text-xs text-muted-foreground">{subline}</p>
                            </div>
                          </TableCell>
                          <TableCell className="tabular-nums">
                            {formatShortDate(expense.date) || expense.date || '—'}
                          </TableCell>
                          <TableCell>{getPaymentMethodLabel(expense.paymentMethod)}</TableCell>
                          <TableCell>{expense.branchName || 'Global'}</TableCell>
                          <TableCell>{expense.registeredBy || '—'}</TableCell>
                          <TableCell className="text-right font-semibold text-destructive tabular-nums">
                            {formatCurrency(expense.amount)}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="inline-flex items-center justify-end gap-1">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                aria-label={`Editar egreso ${expense.description}`}
                                onClick={() => openEditDialog(expense)}
                              >
                                <SquarePen className="size-4 text-muted-foreground" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                aria-label={`Eliminar egreso ${expense.description}`}
                                onClick={() => setExpenseToDelete(expense)}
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
      <ExpenseFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        expense={expenseToEdit}
        categories={categories}
        branches={branches}
      />

      <CategoriesDialog
        open={categoriesOpen}
        onOpenChange={setCategoriesOpen}
        categories={categories}
      />

      <AlertDialog
        open={Boolean(expenseToDelete)}
        onOpenChange={(next) => {
          if (!next && !deleteExpense.isPending) setExpenseToDelete(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar este egreso?</AlertDialogTitle>
            <AlertDialogDescription>
              «{expenseToDelete?.description}» no se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteExpense.isPending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={deleteExpense.isPending}
              onClick={(event) => {
                event.preventDefault()
                void handleDeleteConfirm()
              }}
            >
              {deleteExpense.isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>Eliminando…</span>
                </>
              ) : (
                'Eliminar egreso'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

export { ExpensesPage as Component }
