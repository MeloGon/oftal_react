import { useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Glasses,
  Info,
  Minus,
  Plus,
  ScanEye,
  Search,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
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
import { getErrorMessage } from '@/domain'
import { formatCurrency } from '@/lib/format'
import {
  getCartSubtotal,
  getMountCountInCart,
  getResinCountInCart,
  useSellStore,
  type CatalogKind,
} from '@/stores/sell-store'
import { useSellBranchesQuery, useSellMountsQuery, useSellResinsQuery } from '../queries'

const CATALOG_PAGE_SIZE = 10
const ALL_BRANCHES = '__all__'

function QuantityStepper({
  count,
  onMinus,
  onPlus,
  canIncrement = true,
}: {
  readonly count: number
  readonly onMinus: () => void
  readonly onPlus: () => void
  readonly canIncrement?: boolean
}) {
  return (
    <div className="inline-flex items-center gap-1 rounded-md border border-primary bg-sidebar-accent p-0.5">
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        onClick={onMinus}
        aria-label="Quitar una unidad"
        className="text-sidebar-accent-foreground"
      >
        <Minus className="size-3.5" />
      </Button>
      <span className="w-6 text-center text-xs font-semibold text-sidebar-accent-foreground tabular-nums">
        {count}
      </span>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        disabled={!canIncrement}
        onClick={onPlus}
        aria-label="Agregar otra unidad"
        className="text-sidebar-accent-foreground"
      >
        <Plus className="size-3.5" />
      </Button>
    </div>
  )
}

export function ProductsStep() {
  const catalogKind = useSellStore((state) => state.catalogKind)
  const catalogBranch = useSellStore((state) => state.catalogBranch)
  const cart = useSellStore((state) => state.cart)
  const setCatalogKind = useSellStore((state) => state.setCatalogKind)
  const setCatalogBranch = useSellStore((state) => state.setCatalogBranch)
  const addMount = useSellStore((state) => state.addMount)
  const decrementMount = useSellStore((state) => state.decrementMount)
  const addResin = useSellStore((state) => state.addResin)
  const decrementResin = useSellStore((state) => state.decrementResin)
  const removeLine = useSellStore((state) => state.removeLine)

  const [inputText, setInputText] = useState('')
  const [submittedQuery, setSubmittedQuery] = useState<string | null>(null)
  const [page, setPage] = useState(1)

  const isMount = catalogKind === 'mount'
  const branchesQuery = useSellBranchesQuery()
  const mountsQuery = useSellMountsQuery(
    {
      query: submittedQuery ?? '',
      branch: catalogBranch,
      page,
      pageSize: CATALOG_PAGE_SIZE,
    },
    isMount && submittedQuery !== null,
  )
  const resinsQuery = useSellResinsQuery(
    {
      query: submittedQuery ?? '',
      page,
      pageSize: CATALOG_PAGE_SIZE,
    },
    !isMount && submittedQuery !== null,
  )

  const activeQuery = isMount ? mountsQuery : resinsQuery
  const total = activeQuery.data?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / CATALOG_PAGE_SIZE))
  const subtotal = getCartSubtotal(cart)
  const missingMount = cart.length > 0 && !cart.some((item) => item.line.kind === 'mount')

  const handleKindChange = (value: string) => {
    if (value !== 'mount' && value !== 'resin') return
    setCatalogKind(value as CatalogKind)
    setInputText('')
    setSubmittedQuery(null)
    setPage(1)
  }

  const handleSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setPage(1)
    setSubmittedQuery(inputText.trim())
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
      {/* Catálogo */}
      <Card className="gap-0 overflow-hidden py-0">
        <div className="border-b border-border p-4">
          <div className="flex flex-wrap items-center gap-3">
            <Tabs value={catalogKind} onValueChange={handleKindChange}>
              <TabsList aria-label="Tipo de producto">
                <TabsTrigger value="resin">Resina</TabsTrigger>
                <TabsTrigger value="mount">Armazón</TabsTrigger>
              </TabsList>
            </Tabs>

            {isMount && (
              <Select
                value={catalogBranch ?? ALL_BRANCHES}
                onValueChange={(value) => {
                  setCatalogBranch(value === ALL_BRANCHES ? null : value)
                  setPage(1)
                }}
              >
                <SelectTrigger aria-label="Sucursal del armazón" className="w-48">
                  <SelectValue placeholder="Todas las sucursales" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL_BRANCHES}>Todas las sucursales</SelectItem>
                  {(branchesQuery.data ?? []).map((branch) => (
                    <SelectItem key={branch.id} value={branch.name}>
                      {branch.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            <form onSubmit={handleSearch} className="flex min-w-56 flex-1 gap-2">
              <div className="relative flex-1">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                />
                <Input
                  aria-label={isMount ? 'Buscar armazón' : 'Buscar resina'}
                  placeholder={
                    isMount ? 'Buscar armazón por marca o modelo' : 'Buscar resina por descripción'
                  }
                  value={inputText}
                  onChange={(event) => setInputText(event.target.value)}
                  className="pl-9"
                />
              </div>
              <Button type="submit">Buscar</Button>
            </form>
          </div>
        </div>

        {activeQuery.isError && (
          <div role="alert" className="p-4 text-sm text-destructive">
            {getErrorMessage(activeQuery.error)}
          </div>
        )}

        {submittedQuery === null ? (
          <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
            <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
              {isMount ? <ScanEye className="size-5" /> : <Glasses className="size-5" />}
            </div>
            <p className="text-sm font-medium text-foreground">Busca un producto para empezar</p>
            <p className="text-xs text-muted-foreground">
              {isMount
                ? 'Escribe una marca o modelo, o presiona Buscar para ver todo el stock.'
                : 'Escribe una descripción, o presiona Buscar para ver todo el catálogo.'}
            </p>
          </div>
        ) : activeQuery.isPending ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div key={idx} className="flex items-center justify-between gap-4">
                <Skeleton className="h-4 w-56" />
                <Skeleton className="h-4 w-16" />
                <Skeleton className="h-8 w-24" />
              </div>
            ))}
          </div>
        ) : isMount && (mountsQuery.data?.items.length ?? 0) === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
            <ScanEye className="size-6 text-muted-foreground" />
            <p className="text-sm font-medium text-foreground">Sin armazones</p>
            <p className="text-xs text-muted-foreground">
              No encontramos armazones con stock para este filtro.
            </p>
          </div>
        ) : !isMount && (resinsQuery.data?.items.length ?? 0) === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
            <Glasses className="size-6 text-muted-foreground" />
            <p className="text-sm font-medium text-foreground">Sin resinas</p>
            <p className="text-xs text-muted-foreground">No encontramos resinas con este filtro.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{isMount ? 'Armazón' : 'Resina'}</TableHead>
                  <TableHead className="w-28 text-right">Precio</TableHead>
                  <TableHead className="w-32 text-right" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {isMount
                  ? (mountsQuery.data?.items ?? []).map((mount) => {
                      const inCart = getMountCountInCart(cart, mount.id)
                      const remaining = mount.stock - inCart
                      return (
                        <TableRow key={mount.id}>
                          <TableCell>
                            <p className="font-medium text-foreground">
                              {`${mount.brand} ${mount.model}`.trim() || mount.description}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {[mount.color, mount.description, `stock ${remaining}`]
                                .filter(Boolean)
                                .join(' · ')}
                            </p>
                          </TableCell>
                          <TableCell className="text-right font-medium tabular-nums">
                            {formatCurrency(mount.price)}
                          </TableCell>
                          <TableCell className="text-right">
                            {inCart > 0 ? (
                              <QuantityStepper
                                count={inCart}
                                onMinus={() => decrementMount(mount.id)}
                                onPlus={() => addMount(mount)}
                                canIncrement={remaining > 0}
                              />
                            ) : (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => addMount(mount)}
                              >
                                <Plus className="size-3.5" />
                                Agregar
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      )
                    })
                  : (resinsQuery.data?.items ?? []).map((resin) => {
                      const inCart = getResinCountInCart(cart, resin.id)
                      const title =
                        (resin.description ?? '').trim() || (resin.text ?? '').trim() || 'Resina'
                      return (
                        <TableRow key={resin.id}>
                          <TableCell>
                            <p className="font-medium text-foreground">{title}</p>
                            <p className="text-xs text-muted-foreground">
                              {[resin.design, resin.material].filter(Boolean).join(' · ') || '—'}
                            </p>
                          </TableCell>
                          <TableCell className="text-right font-medium tabular-nums">
                            {formatCurrency(resin.price ?? 0)}
                          </TableCell>
                          <TableCell className="text-right">
                            {inCart > 0 ? (
                              <QuantityStepper
                                count={inCart}
                                onMinus={() => decrementResin(resin.id)}
                                onPlus={() => addResin(resin)}
                              />
                            ) : (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => addResin(resin)}
                              >
                                <Plus className="size-3.5" />
                                Agregar
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      )
                    })}
              </TableBody>
            </Table>
          </div>
        )}

        {total > CATALOG_PAGE_SIZE && (
          <div className="flex items-center justify-between border-t border-border px-4 py-2.5 text-xs text-muted-foreground">
            <span className="tabular-nums">
              Página {page} de {totalPages}
            </span>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                aria-label="Página anterior del catálogo"
              >
                <ChevronLeft className="size-4" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                aria-label="Página siguiente del catálogo"
              >
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Carrito */}
      <Card className="h-fit">
        <CardHeader className="border-b border-border">
          <CardTitle className="text-base">Productos elegidos</CardTitle>
          <CardDescription>
            {cart.length} {cart.length === 1 ? 'producto' : 'productos'}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4 pt-4">
          {cart.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Agrega resinas o armazones desde el catálogo.
            </p>
          ) : (
            <>
              <ul className="space-y-3">
                {cart.map((entry) => (
                  <li key={entry.localId} className="flex items-start gap-2.5 text-sm">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-foreground">{entry.label}</p>
                      <p className="text-xs text-muted-foreground">
                        {entry.line.kind === 'mount' ? 'Armazón' : 'Resina'}
                      </p>
                    </div>
                    <span className="shrink-0 font-medium text-foreground tabular-nums">
                      {formatCurrency(entry.line.price)}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      onClick={() => removeLine(entry.localId)}
                      aria-label={`Quitar ${entry.label}`}
                      className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    >
                      <X className="size-3.5" />
                    </Button>
                  </li>
                ))}
              </ul>

              {missingMount && (
                <div className="flex items-start gap-2 rounded-md bg-sidebar-accent p-3 text-xs text-sidebar-accent-foreground">
                  <Info className="mt-0.5 size-4 shrink-0" />
                  <span>Falta el armazón. Si el paciente trae el suyo, continúa.</span>
                </div>
              )}

              <div className="flex items-center justify-between border-t border-border pt-3">
                <span className="text-sm font-semibold text-foreground">Subtotal</span>
                <span className="text-lg font-bold text-foreground tabular-nums">
                  {formatCurrency(subtotal)}
                </span>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
