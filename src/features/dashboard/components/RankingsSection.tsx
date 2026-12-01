import { useState } from 'react'
import { ScanEye, ShoppingCart } from 'lucide-react'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { DashboardSummary } from '@/domain'
import { formatCurrency, formatMonthName, pluralizeSales, pluralizeUnits } from '@/lib/format'

interface RankRow {
  readonly label: string
  readonly value: number
  readonly valueLabel: string
  readonly hint: string
}

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

function RankBars({
  items,
  showAvatars = false,
}: {
  readonly items: readonly RankRow[]
  readonly showAvatars?: boolean
}) {
  const max = Math.max(...items.map((item) => item.value), 1)

  return (
    <ul className="space-y-3.5">
      {items.map((item) => {
        const widthPercent = Math.max(4, Math.round((item.value / max) * 100))
        return (
          <li key={item.label} className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-sm">
              <div className="flex min-w-0 items-center gap-2">
                {showAvatars && (
                  <Avatar size="sm">
                    <AvatarFallback className="bg-sidebar-accent text-[10px] font-semibold text-sidebar-accent-foreground">
                      {getInitials(item.label) || '?'}
                    </AvatarFallback>
                  </Avatar>
                )}
                <span className="truncate font-medium text-foreground">{item.label}</span>
              </div>
              <div className="flex shrink-0 items-baseline gap-2 tabular-nums">
                <span className="font-medium text-foreground">{item.valueLabel}</span>
                <span className="text-xs text-muted-foreground">{item.hint}</span>
              </div>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-300"
                style={{ width: `${widthPercent}%` }}
              />
            </div>
          </li>
        )
      })}
    </ul>
  )
}

interface TopProductsCardProps {
  readonly summary: DashboardSummary
}

export function TopProductsCard({ summary }: TopProductsCardProps) {
  // Estado estrictamente local de UI (`models` vs `brands`): vive en `useState`, no en Zustand.
  const [mode, setMode] = useState<'models' | 'brands'>('models')
  const list = mode === 'brands' ? summary.topBrands : summary.topModels
  const monthLabel = formatMonthName(summary.today)

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <CardTitle className="text-base">
          Más vendido{monthLabel ? ` de ${monthLabel}` : ''}
        </CardTitle>

        <Tabs
          value={mode}
          onValueChange={(value) => {
            if (value === 'models' || value === 'brands') {
              setMode(value)
            }
          }}
        >
          <TabsList>
            <TabsTrigger value="models">Armazones</TabsTrigger>
            <TabsTrigger value="brands">Marcas</TabsTrigger>
          </TabsList>
        </Tabs>
      </CardHeader>

      <CardContent>
        {list.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
            <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <ScanEye className="size-5" />
            </div>
            <p className="text-sm font-medium text-foreground">Aún no hay armazones vendidos</p>
            <p className="text-xs text-muted-foreground">
              Cuando se venda un armazón este mes, aparecerá aquí.
            </p>
          </div>
        ) : (
          <RankBars
            items={list.map((item) => ({
              label: item.label,
              value: item.units,
              valueLabel: pluralizeUnits(item.units),
              hint: formatCurrency(item.total),
            }))}
          />
        )}
      </CardContent>
    </Card>
  )
}

interface SellerRankingCardProps {
  readonly summary: DashboardSummary
}

export function SellerRankingCard({ summary }: SellerRankingCardProps) {
  const sellers = summary.sellerRanking ?? []
  const monthLabel = formatMonthName(summary.today)

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-base">
          Vendedores{monthLabel ? ` de ${monthLabel}` : ''}
        </CardTitle>
      </CardHeader>

      <CardContent>
        {sellers.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
            <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <ShoppingCart className="size-5" />
            </div>
            <p className="text-sm font-medium text-foreground">Aún no hay ventas este mes</p>
            <p className="text-xs text-muted-foreground">
              El ranking aparece con la primera venta del mes.
            </p>
          </div>
        ) : (
          <RankBars
            showAvatars
            items={sellers.map((seller) => ({
              label: seller.label,
              value: seller.total,
              valueLabel: formatCurrency(seller.total),
              hint: pluralizeSales(seller.count),
            }))}
          />
        )}
      </CardContent>
    </Card>
  )
}
