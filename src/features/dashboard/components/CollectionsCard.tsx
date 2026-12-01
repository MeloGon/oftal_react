import { HandCoins, Receipt } from 'lucide-react'
import { Link } from 'react-router'
import { ROUTES } from '@/app/routes'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { DashboardSummary } from '@/domain'
import { formatCurrency, pluralizeSales } from '@/lib/format'
import { cn } from '@/lib/utils'

interface CollectionsCardProps {
  readonly summary: DashboardSummary
}

const BUCKET_META: Readonly<Record<string, { label: string; colorClass: string }>> = {
  recent: { label: '0 a 7 días', colorClass: 'bg-success' },
  mid: { label: '8 a 30 días', colorClass: 'bg-warning' },
  old: { label: 'Más de 30 días', colorClass: 'bg-destructive' },
}

function getAgeLabel(days: number | null): string {
  if (days === null) return 'Sin fecha'
  if (days === 0) return 'Hoy'
  if (days === 1) return '1 día'
  return `${days} días`
}

function getAgeBadgeClass(days: number | null): string {
  if (days === null || days > 30) {
    return 'bg-destructive/15 text-destructive'
  }
  if (days > 7) {
    return 'bg-warning/20 text-warning-foreground dark:text-warning'
  }
  return 'bg-success/15 text-success'
}

export function CollectionsCard({ summary }: CollectionsCardProps) {
  if (summary.collectionsCount === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Cobranza</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center gap-2 py-8 text-center">
          <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <Receipt className="size-5" />
          </div>
          <p className="text-sm font-medium text-foreground">Sin saldos por cobrar</p>
          <p className="text-xs text-muted-foreground">
            Todas las ventas que ves aquí están pagadas.
          </p>
        </CardContent>
      </Card>
    )
  }

  const getPercent = (amount: number) =>
    summary.collectionsTotal > 0 ? Math.round((amount / summary.collectionsTotal) * 100) : 0

  return (
    <Card>
      <CardHeader className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <CardTitle className="text-base">Cobranza</CardTitle>
        <p className="text-xs text-muted-foreground tabular-nums">
          {formatCurrency(summary.collectionsTotal)} por cobrar en{' '}
          {pluralizeSales(summary.collectionsCount)}
        </p>
      </CardHeader>

      <CardContent className="grid gap-6 lg:grid-cols-5">
        {/* Distribución por antigüedad (2/5) */}
        <div className="space-y-4 lg:col-span-2">
          <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted">
            {summary.buckets.map((bucket) => {
              if (bucket.total <= 0) return null
              const widthPercent =
                summary.collectionsTotal > 0 ? (bucket.total / summary.collectionsTotal) * 100 : 0
              const meta = BUCKET_META[bucket.key]
              return (
                <div
                  key={bucket.key}
                  style={{ width: `${widthPercent}%` }}
                  className={cn('h-full', meta?.colorClass ?? 'bg-primary')}
                  title={`${meta?.label ?? bucket.key}: ${formatCurrency(bucket.total)}`}
                />
              )
            })}
          </div>

          <ul className="space-y-2.5">
            {summary.buckets.map((bucket) => {
              const meta = BUCKET_META[bucket.key]
              return (
                <li key={bucket.key} className="flex items-center gap-3 text-sm">
                  <span
                    className={cn(
                      'size-2.5 shrink-0 rounded-full',
                      meta?.colorClass ?? 'bg-primary',
                    )}
                  />
                  <span className="min-w-0 flex-1 truncate text-foreground">
                    {meta?.label ?? bucket.key}{' '}
                    <span className="text-muted-foreground">· {pluralizeSales(bucket.count)}</span>
                  </span>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {getPercent(bucket.total)}%
                  </span>
                  <span className="w-24 text-right font-medium text-foreground tabular-nums">
                    {formatCurrency(bucket.total)}
                  </span>
                </li>
              )
            })}
          </ul>
        </div>

        {/* Mayores saldos (3/5) */}
        <div className="space-y-2 lg:col-span-3">
          <p className="text-xs font-medium text-muted-foreground">Mayores saldos</p>
          <ul className="divide-y divide-border">
            {summary.topDebts.map((debt) => (
              <li key={debt.sale.id} className="flex items-center gap-3 py-2.5">
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="truncate text-sm font-medium text-foreground">
                    {debt.sale.patientName || 'Sin paciente'}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    {debt.sale.folio && (
                      <span className="font-mono text-xs text-muted-foreground">
                        {debt.sale.folio}
                      </span>
                    )}
                    <Badge className={getAgeBadgeClass(debt.ageDays)}>
                      {getAgeLabel(debt.ageDays)}
                    </Badge>
                  </div>
                </div>

                <span className="shrink-0 text-sm font-semibold text-foreground tabular-nums">
                  {formatCurrency(debt.sale.balanceDue)}
                </span>

                {/* En Fase 8 este botón abrirá directamente el diálogo de abono (`register_payment`). */}
                <Button variant="outline" size="sm" asChild>
                  <Link to={ROUTES.salesHistory}>
                    <HandCoins className="size-3.5" />
                    Cobrar
                  </Link>
                </Button>
              </li>
            ))}
          </ul>

          {summary.collectionsCount > summary.topDebts.length && (
            <div className="pt-1">
              <Link
                to={ROUTES.salesHistory}
                className="text-xs font-medium text-primary hover:underline"
              >
                Ver las {summary.collectionsCount} ventas con saldo →
              </Link>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
