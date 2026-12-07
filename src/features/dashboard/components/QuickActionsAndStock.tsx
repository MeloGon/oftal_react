import { Receipt, ScanEye, Search, ShoppingCart } from 'lucide-react'
import { Link } from 'react-router'
import { ROUTES } from '@/app/routes'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { getLowStockItemName, type DashboardSummary } from '@/domain'
import { useCurrentModulePermissions } from '@/hooks/use-module-permissions'

export function QuickActionsCard() {
  const { canAccess } = useCurrentModulePermissions()

  const showSell = canAccess('sell')
  const showSearchPatient = canAccess('search_patient')
  const showSalesHistory = canAccess('sales_history')

  if (!showSell && !showSearchPatient && !showSalesHistory) {
    return null
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Accesos rápidos</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        {showSell && (
          <Button className="justify-start" asChild>
            <Link to={ROUTES.sell}>
              <ShoppingCart className="size-4" />
              Nueva venta
            </Link>
          </Button>
        )}
        {showSearchPatient && (
          <Button variant="outline" className="justify-start" asChild>
            <Link to={ROUTES.searchPatient}>
              <Search className="size-4" />
              Buscar paciente
            </Link>
          </Button>
        )}
        {showSalesHistory && (
          <Button variant="outline" className="justify-start" asChild>
            <Link to={ROUTES.salesHistory}>
              <Receipt className="size-4" />
              Historial de ventas
            </Link>
          </Button>
        )}
      </CardContent>
    </Card>
  )
}

interface LowStockCardProps {
  readonly summary: DashboardSummary
}

export function LowStockCard({ summary }: LowStockCardProps) {
  const out = summary.outOfStockCount

  return (
    <Card className="flex-1">
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <CardTitle className="text-base">Stock bajo</CardTitle>
        {out > 0 && (
          <Badge variant="secondary">
            {out} {out === 1 ? 'agotado' : 'agotados'}
          </Badge>
        )}
      </CardHeader>

      <CardContent>
        {summary.lowStock.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-6 text-center">
            <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <ScanEye className="size-5" />
            </div>
            <p className="text-sm font-medium text-foreground">Stock al día</p>
            <p className="text-xs text-muted-foreground">
              Ningún armazón tiene solo 1 o 2 unidades.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            <ul className="divide-y divide-border">
              {summary.lowStock.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">
                      {getLowStockItemName(item)}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {[item.color, item.code, summary.scope === 'all' ? item.branch : '']
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                  <Badge
                    className={
                      item.stock <= 1
                        ? 'bg-destructive/15 text-destructive'
                        : 'bg-warning/20 text-warning-foreground dark:text-warning'
                    }
                  >
                    {item.stock === 1 ? 'Queda 1' : `Quedan ${item.stock}`}
                  </Badge>
                </li>
              ))}
            </ul>

            {summary.lowStockCount > summary.lowStock.length && (
              <p className="pt-1 text-xs text-muted-foreground">
                y {summary.lowStockCount - summary.lowStock.length} más con 1 o 2 unidades
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
