import { useState } from 'react'
import { AlertTriangle, HandCoins, RefreshCw, Wallet } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  getDashboardPeriodMeta,
  getDashboardScopeLabel,
  getErrorMessage,
  getPaymentMethodLabel,
  hasRole,
  type DashboardPeriod,
} from '@/domain'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/auth-store'
import { CollectionsCard } from '../components/CollectionsCard'
import { DashboardHeader } from '../components/DashboardHeader'
import { DashboardSkeleton } from '../components/DashboardSkeleton'
import { DonutBreakdownCard } from '../components/DonutBreakdownCard'
import { KpiCards } from '../components/KpiCards'
import { LowStockCard, QuickActionsCard } from '../components/QuickActionsAndStock'
import { SellerRankingCard, TopProductsCard } from '../components/RankingsSection'
import { RecentActivityCard } from '../components/RecentActivityCard'
import { RecentSalesCard } from '../components/RecentSalesCard'
import { SalesByDayChart } from '../components/SalesByDayChart'
import {
  useDashboardActivityQuery,
  useDashboardBranchesQuery,
  useDashboardSummaryQuery,
} from '../queries'

// Pantalla principal del Dashboard (≈ `DashboardView` + `DashboardProvider` en `oftal_web`).
//
// Comparativa clave con Flutter/Riverpod:
// - Los filtros de UI (`period`, `branch`) viven en `useState` local.
// - Al cambiar `period` o `branch`, cambia el `queryKey` de `useDashboardSummaryQuery` y
//   TanStack Query dispara el fetch (o devuelve la caché al instante si ya visitaste ese periodo).
// - Con `keepPreviousData`, `isPlaceholderData` indica que estamos mostrando el resumen anterior
//   mientras llega el nuevo: atenuamos la opacidad igual que `AnimatedOpacity` en Flutter.
export function DashboardPage() {
  const profile = useAuthStore((state) => state.profile)
  const isAdmin = hasRole(profile?.role, 'admin')

  const [period, setPeriod] = useState<DashboardPeriod>('today')
  const [branch, setBranch] = useState<string | null>(null)

  const summaryQuery = useDashboardSummaryQuery({ branch, period })
  const activityQuery = useDashboardActivityQuery(isAdmin)
  const branchesQuery = useDashboardBranchesQuery(isAdmin)

  const summary = summaryQuery.data
  const periodMeta = getDashboardPeriodMeta(summary?.period ?? period)

  const handleRetry = () => {
    void summaryQuery.refetch()
    if (isAdmin) {
      void activityQuery.refetch()
    }
  }

  return (
    <div
      className={cn(
        'space-y-4 transition-opacity duration-150',
        summaryQuery.isPlaceholderData && summaryQuery.isFetching && 'opacity-60',
      )}
    >
      <DashboardHeader
        userName={profile?.name}
        scopeLabel={summary ? getDashboardScopeLabel(summary) : 'Cargando tu resumen…'}
        period={period}
        onPeriodChange={setPeriod}
        isAdmin={isAdmin}
        selectedBranch={branch}
        branches={branchesQuery.data ?? []}
        onBranchChange={setBranch}
      />

      {summaryQuery.isError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive"
        >
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="size-4 shrink-0" />
            <span>{getErrorMessage(summaryQuery.error)}</span>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={handleRetry}>
            <RefreshCw className="size-3.5" />
            Reintentar
          </Button>
        </div>
      )}

      {summary ? (
        <>
          <KpiCards summary={summary} />

          {/* Ventas por día (3/5) + Métodos de pago (2/5, solo si el rol lo recibe) */}
          <div className={cn('grid gap-4', summary.paymentMethods !== null && 'lg:grid-cols-5')}>
            <div className={cn(summary.paymentMethods !== null && 'lg:col-span-3')}>
              <SalesByDayChart summary={summary} />
            </div>
            {summary.paymentMethods !== null && (
              <div className="lg:col-span-2">
                <DonutBreakdownCard
                  title={`Métodos de pago ${periodMeta.ofLabel}`}
                  slices={summary.paymentMethods.map((method) => ({
                    key: method.label,
                    label: getPaymentMethodLabel(method.label),
                    value: method.total,
                  }))}
                  emptyIcon={HandCoins}
                  emptyTitle={`Sin pagos ${periodMeta.noun}`}
                  emptyDescription="Aquí verás cómo te pagan cuando se cobre."
                />
              </div>
            )}
          </div>

          <CollectionsCard summary={summary} />

          {/* Ventas recientes (3/5) + Accesos rápidos y Stock bajo (2/5) */}
          <div className="grid gap-4 lg:grid-cols-5">
            <div className="lg:col-span-3">
              <RecentSalesCard summary={summary} />
            </div>
            <div className="flex flex-col gap-4 lg:col-span-2">
              <QuickActionsCard />
              <LowStockCard summary={summary} />
            </div>
          </div>

          {/* Más vendido + Ranking de vendedores (1/1 cuando aplica) */}
          <div className={cn('grid gap-4', summary.sellerRanking !== null && 'lg:grid-cols-2')}>
            <TopProductsCard summary={summary} />
            {summary.sellerRanking !== null && <SellerRankingCard summary={summary} />}
          </div>

          {summary.expensesMonth !== null && (
            <DonutBreakdownCard
              title="Egresos del mes por categoría"
              slices={summary.expensesMonth.map((expense) => ({
                key: expense.label,
                label: expense.label,
                value: expense.total,
                color: expense.color,
              }))}
              emptyIcon={Wallet}
              emptyTitle="Sin egresos este mes"
              emptyDescription="Los gastos que registres en Egresos aparecen aquí."
            />
          )}
        </>
      ) : (
        !summaryQuery.isError && <DashboardSkeleton />
      )}

      {isAdmin && (
        <RecentActivityCard
          entries={activityQuery.data ?? []}
          isPending={activityQuery.isPending}
          error={activityQuery.isError ? activityQuery.error : null}
        />
      )}
    </div>
  )
}

export { DashboardPage as Component }
