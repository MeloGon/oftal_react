import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart'
import type { DashboardSummary } from '@/domain'
import { formatCurrency, formatWeekdayDay, pluralizeSales } from '@/lib/format'

interface SalesByDayChartProps {
  readonly summary: DashboardSummary
}

const salesChartConfig = {
  total: {
    label: 'Ventas',
    color: 'var(--chart-1)',
  },
} satisfies ChartConfig

export function SalesByDayChart({ summary }: SalesByDayChartProps) {
  const days = summary.salesByDay
  const totalCount = days.reduce((acc, day) => acc + day.count, 0)
  const totalAmount = days.reduce((acc, day) => acc + day.total, 0)

  const chartData = days.map((day, index) => {
    const isLast = index === days.length - 1
    let label: string
    if (isLast) {
      label = 'Hoy'
    } else if (days.length > 7) {
      label = String(Number.parseInt(day.date.slice(8, 10), 10) || day.date)
    } else {
      label = formatWeekdayDay(day.date)
    }

    return {
      label,
      total: day.total,
      count: day.count,
    }
  })

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <CardTitle className="text-base">
          {summary.period === 'month' ? 'Ventas del mes' : 'Ventas de los últimos 7 días'}
        </CardTitle>
        <p className="text-xs text-muted-foreground tabular-nums">
          {pluralizeSales(totalCount)} · {formatCurrency(totalAmount)}
        </p>
      </CardHeader>

      <CardContent>
        <ChartContainer config={salesChartConfig} className="aspect-auto h-56 w-full">
          <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              interval="preserveStartEnd"
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={56}
              tickFormatter={(value: number) =>
                value >= 1000
                  ? `${(value / 1000).toFixed(value % 1000 === 0 ? 0 : 1)}k`
                  : `${value}`
              }
            />
            <ChartTooltip
              cursor={{ fill: 'var(--muted)', opacity: 0.4 }}
              content={
                <ChartTooltipContent
                  formatter={(value) => (
                    <span className="font-mono font-medium tabular-nums">
                      {formatCurrency(Number(value))}
                    </span>
                  )}
                />
              }
            />
            <Bar dataKey="total" fill="var(--color-total)" radius={[4, 4, 0, 0]} maxBarSize={36} />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
