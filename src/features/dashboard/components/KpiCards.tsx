import {
  HandCoins,
  Minus,
  Receipt,
  ShoppingCart,
  TrendingDown,
  TrendingUp,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import {
  getDashboardPeriodMeta,
  getKpiVariation,
  type DashboardSummary,
  type KpiVariation,
} from '@/domain'
import { formatCurrency, pluralizeSales } from '@/lib/format'
import { cn } from '@/lib/utils'

interface KpiCardsProps {
  readonly summary: DashboardSummary
}

type KpiTone = 'primary' | 'success' | 'warning' | 'info'

const TONE_ICON_STYLES: Readonly<Record<KpiTone, string>> = {
  primary: 'bg-sidebar-accent text-sidebar-accent-foreground',
  success: 'bg-success/15 text-success',
  warning: 'bg-warning/20 text-warning-foreground dark:text-warning',
  info: 'bg-chart-1/15 text-chart-1',
}

const TONE_STROKE_STYLES: Readonly<Record<KpiTone, string>> = {
  primary: 'stroke-primary',
  success: 'stroke-success',
  warning: 'stroke-warning',
  info: 'stroke-chart-1',
}

interface StatCardProps {
  readonly label: string
  readonly value: string
  readonly caption: string
  readonly icon: LucideIcon
  readonly tone?: KpiTone
  readonly variation?: KpiVariation | null
  readonly compareLabel?: string
  readonly series?: readonly number[]
}

/** Mini sparkline SVG puro para no añadir overhead de ResizeObserver dentro de cada tarjeta KPI. */
function MiniSparkline({
  series,
  tone,
}: {
  readonly series: readonly number[]
  readonly tone: KpiTone
}) {
  if (series.length < 2) return null

  const width = 88
  const height = 28
  const pad = 2
  const max = Math.max(...series)
  const min = Math.min(...series)
  const range = max - min || 1

  const points = series
    .map((val, index) => {
      const x = pad + (index / (series.length - 1)) * (width - pad * 2)
      const y = height - pad - ((val - min) / range) * (height - pad * 2)
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')

  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${width} ${height}`}
      className="h-7 w-22 shrink-0 overflow-visible"
    >
      <polyline
        fill="none"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
        className={TONE_STROKE_STYLES[tone]}
      />
    </svg>
  )
}

function KpiCard({
  label,
  value,
  caption,
  icon: Icon,
  tone = 'primary',
  variation,
  compareLabel,
  series,
}: StatCardProps) {
  return (
    <Card className="gap-0 py-0">
      <CardContent className="flex h-full flex-col justify-between gap-3 p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-muted-foreground">{label}</span>
          <span
            className={cn(
              'flex size-8 shrink-0 items-center justify-center rounded-md',
              TONE_ICON_STYLES[tone],
            )}
          >
            <Icon className="size-4" />
          </span>
        </div>

        <div className="flex items-end justify-between gap-3">
          <p className="text-2xl font-bold tracking-tight text-foreground tabular-nums">{value}</p>
          {series && series.length >= 2 && <MiniSparkline series={series} tone={tone} />}
        </div>

        <div className="space-y-1">
          {variation && compareLabel && (
            <div className="flex items-center gap-1.5 text-xs">
              <span
                className={cn(
                  'inline-flex items-center gap-0.5 font-semibold tabular-nums',
                  variation.direction > 0
                    ? 'text-success'
                    : variation.direction < 0
                      ? 'text-destructive'
                      : 'text-muted-foreground',
                )}
              >
                {variation.direction > 0 ? (
                  <TrendingUp className="size-3.5" />
                ) : variation.direction < 0 ? (
                  <TrendingDown className="size-3.5" />
                ) : (
                  <Minus className="size-3.5" />
                )}
                {variation.direction > 0 ? '+' : variation.direction < 0 ? '−' : ''}
                {variation.percent}%
              </span>
              <span className="text-muted-foreground">{compareLabel}</span>
            </div>
          )}
          <p className="text-xs text-muted-foreground">{caption}</p>
        </div>
      </CardContent>
    </Card>
  )
}

export function KpiCards({ summary }: KpiCardsProps) {
  const periodMeta = getDashboardPeriodMeta(summary.period)

  return (
    <div
      className={cn(
        'grid gap-3 sm:grid-cols-2',
        summary.income !== null ? 'xl:grid-cols-4' : 'xl:grid-cols-3',
      )}
    >
      <KpiCard
        label="Mis ventas"
        value={formatCurrency(summary.mySales.total)}
        icon={ShoppingCart}
        tone="primary"
        caption={`${pluralizeSales(summary.mySales.count)} a tu nombre ${periodMeta.noun}`}
        variation={getKpiVariation(summary.mySales)}
        compareLabel={periodMeta.compareLabel}
        series={summary.mySales.series}
      />

      {summary.income !== null && (
        <KpiCard
          label="Ingresos"
          value={formatCurrency(summary.income.total)}
          icon={HandCoins}
          tone="success"
          caption={`Pagos cobrados ${periodMeta.noun}`}
          variation={getKpiVariation(summary.income)}
          compareLabel={periodMeta.compareLabel}
          series={summary.income.series}
        />
      )}

      {/* Fotos de hoy: no cambian con el periodo, por eso no llevan variación */}
      <KpiCard
        label="Saldo por cobrar"
        value={formatCurrency(summary.receivable)}
        icon={Receipt}
        tone="warning"
        caption="En las ventas que ves aquí"
      />

      <KpiCard
        label="Pacientes"
        value={String(summary.patients)}
        icon={Users}
        tone="info"
        caption={
          summary.scope === 'all' && summary.branch === null
            ? 'En todas las sucursales'
            : 'En la sucursal'
        }
      />
    </div>
  )
}
