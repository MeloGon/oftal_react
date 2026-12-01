import { Receipt } from 'lucide-react'
import { Link } from 'react-router'
import { ROUTES } from '@/app/routes'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { DashboardSummary } from '@/domain'
import { formatCurrency, formatShortDate } from '@/lib/format'

interface RecentSalesCardProps {
  readonly summary: DashboardSummary
}

export function RecentSalesCard({ summary }: RecentSalesCardProps) {
  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <CardTitle className="text-base">Ventas recientes</CardTitle>
        <Link to={ROUTES.salesHistory} className="text-xs font-medium text-primary hover:underline">
          Ver todas →
        </Link>
      </CardHeader>

      <CardContent>
        {summary.recentSales.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 py-8 text-center">
            <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Receipt className="size-5" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">Aún no hay ventas</p>
              <p className="text-xs text-muted-foreground">
                Cuando registres una venta aparecerá aquí.
              </p>
            </div>
            <Button size="sm" asChild>
              <Link to={ROUTES.sell}>Nueva venta</Link>
            </Button>
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {summary.recentSales.map((sale) => (
              <li key={sale.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="truncate text-sm font-medium text-foreground">
                    {sale.patientName || 'Sin paciente'}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {sale.folio && <span className="font-mono">{sale.folio}</span>}
                    {sale.updatedDate && ` · ${formatShortDate(sale.updatedDate)}`}
                    {sale.authorName && ` · ${sale.authorName}`}
                  </p>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span className="text-sm font-medium text-foreground tabular-nums">
                    {formatCurrency(sale.total)}
                  </span>
                  {sale.balanceDue > 0 ? (
                    <Badge className="bg-warning/20 text-warning-foreground dark:text-warning">
                      Saldo {formatCurrency(sale.balanceDue)}
                    </Badge>
                  ) : (
                    <Badge className="bg-success/15 text-success">Pagado</Badge>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
