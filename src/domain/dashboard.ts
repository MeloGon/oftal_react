import type { Sale } from './sale'

export type DashboardPeriod = 'today' | 'week' | 'month'
export type DashboardScope = 'mine' | 'branch' | 'all'

export interface KpiTrend {
  readonly total: number
  readonly previousTotal: number
  readonly series: readonly number[]
  readonly count: number
}

export interface DashboardDay {
  readonly date: string
  readonly count: number
  readonly total: number
}

export interface LabeledAmount {
  readonly label: string
  readonly total: number
  readonly count: number
  readonly units: number
  readonly color: string | null
}

export interface CollectionBucket {
  readonly key: string
  readonly count: number
  readonly total: number
}

export interface DashboardDebt {
  readonly sale: Sale
  readonly ageDays: number | null
}

export interface LowStockItem {
  readonly id: string
  readonly brand: string
  readonly model: string
  readonly color: string
  readonly description: string
  readonly code: string
  readonly branch: string
  readonly stock: number
}

export interface DashboardSummary {
  readonly scope: DashboardScope
  readonly branch: string | null
  readonly today: string
  readonly period: DashboardPeriod
  readonly mySales: KpiTrend
  readonly income: KpiTrend | null
  readonly receivable: number
  readonly patients: number
  readonly collectionsTotal: number
  readonly collectionsCount: number
  readonly buckets: readonly CollectionBucket[]
  readonly topDebts: readonly DashboardDebt[]
  readonly lowStockCount: number
  readonly outOfStockCount: number
  readonly lowStock: readonly LowStockItem[]
  readonly topBrands: readonly LabeledAmount[]
  readonly topModels: readonly LabeledAmount[]
  readonly sellerRanking: readonly LabeledAmount[] | null
  readonly salesByDay: readonly DashboardDay[]
  readonly paymentMethods: readonly LabeledAmount[] | null
  readonly expensesMonth: readonly LabeledAmount[] | null
  readonly recentSales: readonly Sale[]
}

export interface ActivityEntry {
  readonly action: string
  readonly entityId: string
  readonly userEmail: string
  readonly detail: Record<string, unknown>
  readonly createdAt: Date
}
