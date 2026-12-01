import { z } from 'zod'
import type {
  ActivityEntry,
  DashboardPeriod,
  DashboardScope,
  DashboardSummary,
  KpiTrend,
  LabeledAmount,
  Sale,
} from '@/domain'
import { mapSupabaseError } from '../error-mapper'

// Coerce seguro para columnas `numeric` / `int` de Postgres que pueden venir como número, texto,
// null o simplemente omitidas en el JSONB (p. ej. `kpis.income` no incluye `count`).
// En Zod v4 hace falta `.optional()` explícito para aceptar claves ausentes en un `z.object`.
const numField = z
  .union([z.number(), z.string(), z.null()])
  .optional()
  .transform((val) => {
    if (val === null || val === undefined || val === '') return 0
    const parsed = Number(val)
    return Number.isFinite(parsed) ? parsed : 0
  })

const nullableIntField = z
  .union([z.number(), z.string(), z.null()])
  .optional()
  .transform((val) => {
    if (val === null || val === undefined || val === '') return null
    const parsed = Math.trunc(Number(val))
    return Number.isFinite(parsed) ? parsed : null
  })

// IDs `bigint` en JSONB de RPC pueden llegar como string o número: los normalizamos a string.
const idAsString = z
  .union([z.string(), z.number(), z.null()])
  .optional()
  .transform((val) => (val === null || val === undefined ? '' : String(val)))

const nullableIdAsString = z
  .union([z.string(), z.number(), z.null()])
  .optional()
  .transform((val) => (val === null || val === undefined || val === '' ? null : String(val)))

const kpiTrendSchema = z.object({
  total: numField,
  previous_total: numField,
  count: numField,
  series: z
    .array(
      z.object({
        total: numField,
      }),
    )
    .nullable()
    .optional(),
})

const bucketSchema = z.object({
  key: z.string(),
  count: numField,
  total: numField,
})

const topDebtSchema = z.object({
  id: idAsString,
  folio: z.string().nullable().optional(),
  branch: z.string().nullable().optional(),
  date: z.string().nullable().optional(),
  patient: z.string().nullable().optional(),
  patient_id: nullableIdAsString,
  seller: z.string().nullable().optional(),
  total: numField,
  discount: numField,
  total_with_discount: numField,
  account: numField,
  rest: numField,
  age_days: nullableIntField,
})

const lowStockItemSchema = z.object({
  id: idAsString,
  brand: z.string().nullable().optional(),
  model: z.string().nullable().optional(),
  color: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  code: z.string().nullable().optional(),
  branch: z.string().nullable().optional(),
  stock: numField,
})

const rankedProductSchema = z.object({
  name: z.string().nullable().optional(),
  total: numField,
  units: numField,
})

const sellerRankSchema = z.object({
  name: z.string().nullable().optional(),
  total: numField,
  count: numField,
})

const salesByDaySchema = z.object({
  date: z.string(),
  count: numField,
  total: numField,
})

const paymentMethodSchema = z.object({
  method: z.string().nullable().optional(),
  total: numField,
})

const expenseMonthSchema = z.object({
  category: z.string().nullable().optional(),
  total: numField,
  color: z.string().nullable().optional(),
})

const recentSaleSchema = z.object({
  id: idAsString,
  folio: z.string().nullable().optional(),
  fecha: z.string().nullable().optional(),
  patient: z.string().nullable().optional(),
  seller: z.string().nullable().optional(),
  total: numField,
  rest: numField,
})

const dashboardSummaryRowSchema = z.object({
  scope: z.string().nullable().optional(),
  branch: z.string().nullable().optional(),
  today: z.string().nullable().optional(),
  period: z.string().nullable().optional(),
  kpis: z.object({
    my_sales: kpiTrendSchema,
    income: kpiTrendSchema.nullable().optional(),
    receivable: numField,
    patients: numField,
  }),
  collections: z
    .object({
      total: numField,
      count: numField,
      buckets: z.array(bucketSchema).nullable().optional(),
      top: z.array(topDebtSchema).nullable().optional(),
    })
    .nullable()
    .optional(),
  low_stock: z
    .object({
      count: numField,
      out_count: numField,
      items: z.array(lowStockItemSchema).nullable().optional(),
    })
    .nullable()
    .optional(),
  top_products: z
    .object({
      brands: z.array(rankedProductSchema).nullable().optional(),
      models: z.array(rankedProductSchema).nullable().optional(),
    })
    .nullable()
    .optional(),
  seller_ranking: z.array(sellerRankSchema).nullable().optional(),
  sales_by_day: z.array(salesByDaySchema).nullable().optional(),
  payment_methods: z.array(paymentMethodSchema).nullable().optional(),
  expenses_month: z.array(expenseMonthSchema).nullable().optional(),
  recent_sales: z.array(recentSaleSchema).nullable().optional(),
})

const activityRowSchema = z.object({
  action: z.string().nullable().optional(),
  entity_id: idAsString,
  user_email: z.string().nullable().optional(),
  detail: z.record(z.string(), z.unknown()).nullable().optional(),
  created_at: z.string(),
})

function parseScope(value: string | null | undefined): DashboardScope {
  if (value === 'branch' || value === 'all') return value
  return 'mine'
}

function parsePeriod(value: string | null | undefined): DashboardPeriod {
  if (value === 'week' || value === 'month') return value
  return 'today'
}

function mapTrend(raw: z.infer<typeof kpiTrendSchema>): KpiTrend {
  return {
    total: raw.total,
    previousTotal: raw.previous_total,
    count: Math.trunc(raw.count),
    series: (raw.series ?? []).map((point) => point.total),
  }
}

function mapRankedProducts(
  rows: readonly z.infer<typeof rankedProductSchema>[] | null | undefined,
): LabeledAmount[] {
  return (rows ?? []).map((row) => ({
    label: row.name ?? '',
    total: row.total,
    count: 0,
    units: Math.trunc(row.units),
    color: null,
  }))
}

/** Valida con zod el JSONB devuelto por `rpc('dashboard_summary')` y lo traduce al dominio. */
export function mapDashboardSummaryToDomain(raw: unknown): DashboardSummary {
  const parsed = dashboardSummaryRowSchema.safeParse(raw)
  if (!parsed.success) {
    throw mapSupabaseError(parsed.error, 'El resumen del dashboard recibido no es válido.')
  }

  const row = parsed.data
  const collections = row.collections
  const lowStock = row.low_stock
  const topProducts = row.top_products

  return {
    scope: parseScope(row.scope),
    branch: row.branch ?? null,
    today: row.today ?? '',
    period: parsePeriod(row.period),
    mySales: mapTrend(row.kpis.my_sales),
    income: row.kpis.income ? mapTrend(row.kpis.income) : null,
    receivable: row.kpis.receivable,
    patients: Math.trunc(row.kpis.patients),
    collectionsTotal: collections?.total ?? 0,
    collectionsCount: Math.trunc(collections?.count ?? 0),
    buckets: (collections?.buckets ?? []).map((bucket) => ({
      key: bucket.key,
      count: Math.trunc(bucket.count),
      total: bucket.total,
    })),
    topDebts: (collections?.top ?? []).map((debt) => {
      const sale: Sale = {
        id: debt.id,
        folio: debt.folio ?? '',
        branch: debt.branch ?? '',
        dateLabel: debt.date ?? '',
        updatedDate: debt.date ?? null,
        saleDateIso: debt.date ?? null,
        patientName: debt.patient ?? '',
        patientId: debt.patient_id,
        authorName: debt.seller ?? '',
        total: debt.total,
        discount: debt.discount,
        totalWithDiscount: debt.total_with_discount,
        paidAmount: debt.account,
        balanceDue: debt.rest,
      }
      return { sale, ageDays: debt.age_days }
    }),
    lowStockCount: Math.trunc(lowStock?.count ?? 0),
    outOfStockCount: Math.trunc(lowStock?.out_count ?? 0),
    lowStock: (lowStock?.items ?? []).map((item) => ({
      id: item.id,
      brand: item.brand ?? '',
      model: item.model ?? '',
      color: item.color ?? '',
      description: item.description ?? '',
      code: item.code ?? '',
      branch: item.branch ?? '',
      stock: Math.trunc(item.stock),
    })),
    topBrands: mapRankedProducts(topProducts?.brands),
    topModels: mapRankedProducts(topProducts?.models),
    sellerRanking:
      row.seller_ranking == null
        ? null
        : row.seller_ranking.map((seller) => ({
            label: seller.name ?? '',
            total: seller.total,
            count: Math.trunc(seller.count),
            units: 0,
            color: null,
          })),
    salesByDay: (row.sales_by_day ?? []).map((day) => ({
      date: day.date,
      count: Math.trunc(day.count),
      total: day.total,
    })),
    paymentMethods:
      row.payment_methods == null
        ? null
        : row.payment_methods.map((method) => ({
            label: method.method ?? 'otro',
            total: method.total,
            count: 0,
            units: 0,
            color: null,
          })),
    expensesMonth:
      row.expenses_month == null
        ? null
        : row.expenses_month.map((expense) => ({
            label: expense.category ?? '',
            total: expense.total,
            count: 0,
            units: 0,
            color: expense.color ?? null,
          })),
    recentSales: (row.recent_sales ?? []).map((sale) => ({
      id: sale.id,
      folio: sale.folio ?? '',
      branch: '',
      dateLabel: sale.fecha ?? '',
      updatedDate: sale.fecha ?? null,
      saleDateIso: sale.fecha ?? null,
      patientName: sale.patient ?? '',
      patientId: null,
      authorName: sale.seller ?? '',
      total: sale.total,
      discount: 0,
      totalWithDiscount: sale.total,
      paidAmount: Math.max(0, sale.total - sale.rest),
      balanceDue: sale.rest,
    })),
  }
}

/** Valida con zod el arreglo devuelto por `rpc('dashboard_activity')`. */
export function mapDashboardActivityToDomain(raw: unknown): ActivityEntry[] {
  const parsed = z.array(activityRowSchema).safeParse(raw)
  if (!parsed.success) {
    throw mapSupabaseError(parsed.error, 'La actividad reciente recibida no es válida.')
  }

  return parsed.data.map((row) => ({
    action: row.action ?? '',
    entityId: row.entity_id,
    userEmail: row.user_email ?? '',
    detail: row.detail ?? {},
    createdAt: new Date(row.created_at),
  }))
}
