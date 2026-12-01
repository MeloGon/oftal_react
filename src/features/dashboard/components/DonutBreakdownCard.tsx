import type { LucideIcon } from 'lucide-react'
import { Cell, Pie, PieChart } from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart'
import { formatCurrency } from '@/lib/format'

const CHART_PALETTE = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
] as const

export interface DonutSlice {
  readonly key: string
  readonly label: string
  readonly value: number
  /** Color opcional desde BD (ej. categoría de egresos `#RRGGBB`); si falta usa `--chart-1..5`. */
  readonly color?: string | null
}

interface DonutBreakdownCardProps {
  readonly title: string
  readonly slices: readonly DonutSlice[]
  readonly emptyIcon: LucideIcon
  readonly emptyTitle: string
  readonly emptyDescription: string
}

function isValidHexColor(value: string | null | undefined): value is string {
  return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value.trim())
}

// Composición delgada sobre shadcn Chart + Recharts PieChart reutilizada por
// "Métodos de pago" y "Egresos del mes por categoría".
export function DonutBreakdownCard({
  title,
  slices,
  emptyIcon: EmptyIcon,
  emptyTitle,
  emptyDescription,
}: DonutBreakdownCardProps) {
  const nonZeroSlices = slices.filter((slice) => slice.value > 0)
  const total = nonZeroSlices.reduce((acc, slice) => acc + slice.value, 0)

  if (nonZeroSlices.length === 0 || total <= 0) {
    return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle className="text-base">{title}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center gap-2 py-8 text-center">
          <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <EmptyIcon className="size-5" />
          </div>
          <p className="text-sm font-medium text-foreground">{emptyTitle}</p>
          <p className="text-xs text-muted-foreground">{emptyDescription}</p>
        </CardContent>
      </Card>
    )
  }

  const coloredSlices = nonZeroSlices.map((slice, index) => ({
    ...slice,
    fill: isValidHexColor(slice.color)
      ? slice.color
      : (CHART_PALETTE[index % CHART_PALETTE.length] ?? 'var(--chart-1)'),
  }))

  const chartConfig: ChartConfig = Object.fromEntries(
    coloredSlices.map((slice) => [
      slice.key,
      {
        label: slice.label,
        color: slice.fill,
      },
    ]),
  )

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <CardTitle className="text-base">{title}</CardTitle>
        <span className="text-xs font-medium text-muted-foreground tabular-nums">
          {formatCurrency(total)}
        </span>
      </CardHeader>

      <CardContent className="flex flex-col items-center gap-5 sm:flex-row">
        <ChartContainer config={chartConfig} className="aspect-square size-44 shrink-0">
          <PieChart>
            <ChartTooltip
              content={
                <ChartTooltipContent
                  hideLabel
                  formatter={(value, name) => (
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-muted-foreground">{String(name)}</span>
                      <span className="font-mono font-medium tabular-nums">
                        {formatCurrency(Number(value))}
                      </span>
                    </div>
                  )}
                />
              }
            />
            <Pie
              data={coloredSlices}
              dataKey="value"
              nameKey="label"
              innerRadius={48}
              outerRadius={72}
              paddingAngle={2}
              strokeWidth={0}
            >
              {coloredSlices.map((slice) => (
                <Cell key={slice.key} fill={slice.fill} />
              ))}
            </Pie>
          </PieChart>
        </ChartContainer>

        <ul className="w-full min-w-0 flex-1 space-y-2.5">
          {coloredSlices.map((slice) => {
            const percent = Math.round((slice.value / total) * 100)
            return (
              <li key={slice.key} className="flex items-center gap-2.5 text-sm">
                <span
                  aria-hidden="true"
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: slice.fill }}
                />
                <span className="min-w-0 flex-1 truncate text-foreground">{slice.label}</span>
                <span className="text-xs text-muted-foreground tabular-nums">{percent}%</span>
                <span className="shrink-0 font-medium text-foreground tabular-nums">
                  {formatCurrency(slice.value)}
                </span>
              </li>
            )
          })}
        </ul>
      </CardContent>
    </Card>
  )
}
