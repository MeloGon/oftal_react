import type { Sale } from './sale'

export type DashboardPeriod = 'today' | 'week' | 'month'
export type DashboardScope = 'mine' | 'branch' | 'all'

export interface DashboardPeriodMeta {
  readonly value: DashboardPeriod
  readonly label: string
  /** Contra qué se compara (ej. "vs ayer"). */
  readonly compareLabel: string
  /** Dentro de una frase (ej. "en 7 días"). */
  readonly noun: string
  /** Detrás de "de" (ej. "de los últimos 7 días"). */
  readonly ofLabel: string
}

const DASHBOARD_PERIOD_MAP: Readonly<Record<DashboardPeriod, DashboardPeriodMeta>> = {
  today: {
    value: 'today',
    label: 'Hoy',
    compareLabel: 'vs ayer',
    noun: 'hoy',
    ofLabel: 'de hoy',
  },
  week: {
    value: 'week',
    label: '7 días',
    compareLabel: 'vs los 7 días previos',
    noun: 'en 7 días',
    ofLabel: 'de los últimos 7 días',
  },
  month: {
    value: 'month',
    label: 'Mes',
    compareLabel: 'vs el mes anterior',
    noun: 'en el mes',
    ofLabel: 'del mes',
  },
}

export const DASHBOARD_PERIODS: readonly DashboardPeriodMeta[] = [
  DASHBOARD_PERIOD_MAP.today,
  DASHBOARD_PERIOD_MAP.week,
  DASHBOARD_PERIOD_MAP.month,
]

export function getDashboardPeriodMeta(period: DashboardPeriod): DashboardPeriodMeta {
  return DASHBOARD_PERIOD_MAP[period]
}

export interface KpiTrend {
  readonly total: number
  readonly previousTotal: number
  readonly series: readonly number[]
  readonly count: number
}

export interface KpiVariation {
  readonly percent: number
  /** -1 bajó, 0 igual, 1 subió. */
  readonly direction: -1 | 0 | 1
}

/** Cambio porcentual frente al periodo anterior; `null` si no hay base comparable. */
export function getKpiVariation(trend: KpiTrend): KpiVariation | null {
  if (trend.previousTotal <= 0) {
    return null
  }
  const raw = Math.round(((trend.total - trend.previousTotal) / trend.previousTotal) * 100)
  const direction: -1 | 0 | 1 = raw > 0 ? 1 : raw < 0 ? -1 : 0
  return {
    percent: Math.abs(raw),
    direction,
  }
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

/** "OAKLEY MOD-014"; sin marca ni modelo usa la descripción. */
export function getLowStockItemName(item: LowStockItem): string {
  const combined = `${item.brand} ${item.model}`.trim()
  if (combined.length > 0) {
    return combined
  }
  const desc = item.description.trim()
  return desc.length > 0 ? desc : 'Armazón sin nombre'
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

/** "Tus ventas y las de tu cuenta" / "Sucursal MEDILENT" / "Todas las sucursales". */
export function getDashboardScopeLabel(summary: DashboardSummary): string {
  if (summary.scope === 'mine') {
    return 'Tus ventas y las de tu cuenta'
  }
  if (summary.scope === 'branch') {
    return `Sucursal ${summary.branch ?? ''}`.trim()
  }
  return summary.branch ? `Sucursal ${summary.branch}` : 'Todas las sucursales'
}

export interface ActivityEntry {
  readonly action: string
  readonly entityId: string
  readonly userEmail: string
  readonly detail: Record<string, unknown>
  readonly createdAt: Date
}

export interface DashboardSummaryParams {
  readonly branch: string | null
  readonly period: DashboardPeriod
}

/** Contrato de datos del Dashboard (≈ `DashboardRepository` en `oftal_web`). */
export interface DashboardRepository {
  getSummary(params: DashboardSummaryParams): Promise<DashboardSummary>
  getActivity(limit?: number): Promise<ActivityEntry[]>
}
