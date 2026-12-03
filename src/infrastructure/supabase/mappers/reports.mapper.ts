import { z } from 'zod'
import {
  normalizeHexColor,
  type DailyPayment,
  type Expense,
  type PaymentsReportData,
  type PaymentType,
  type Sale,
  type SellerAggregate,
  type SellerSalesDetail,
} from '@/domain'
import { mapSupabaseError } from '../error-mapper'

const numField = z
  .union([z.number(), z.string(), z.null()])
  .optional()
  .transform((val) => {
    if (val === null || val === undefined || val === '') return 0
    const parsed = Number(val)
    return Number.isFinite(parsed) ? parsed : 0
  })

const nullableNumField = z
  .union([z.number(), z.string(), z.null()])
  .optional()
  .transform((val) => {
    if (val === null || val === undefined || val === '') return null
    const parsed = Number(val)
    return Number.isFinite(parsed) ? parsed : null
  })

const optionalIdField = z
  .union([z.string(), z.number(), z.null()])
  .optional()
  .transform((val) => {
    if (val === null || val === undefined) return null
    const text = String(val).trim()
    return text.length > 0 ? text : null
  })

const dailyPaymentItemSchema = z.object({
  id: optionalIdField,
  sale_id: z.union([z.string(), z.number()]).transform((v) => String(v)),
  amount: numField,
  date: z.string().nullable().optional(),
  payment_method: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
  type: z.string().nullable().optional(),
  patient_name: z.string().nullable().optional(),
  folio: z.string().nullable().optional(),
  branch: z.string().nullable().optional(),
  sale_total: nullableNumField,
  sale_rest: nullableNumField,
})

const reportExpenseItemSchema = z.object({
  id: optionalIdField,
  date: z.string().nullable().optional(),
  category_id: nullableNumField,
  category_name: z.string().nullable().optional(),
  category_color: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  amount: numField,
  payment_method: z.string().nullable().optional(),
  receipt: z.string().nullable().optional(),
  branch: z.string().nullable().optional(),
  registered_by: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
})

const paymentsReportSchema = z.object({
  payments: z.array(dailyPaymentItemSchema).optional().default([]),
  expenses: z.array(reportExpenseItemSchema).optional().default([]),
})

const sellerAggregateItemSchema = z.object({
  name: z.string().nullable().optional(),
  sales_count: numField,
  total: numField,
  account: numField,
  rest: numField,
})

const salesBySellerSummarySchema = z.object({
  sellers: z.array(sellerAggregateItemSchema).optional().default([]),
})

const sellerDetailSaleItemSchema = z.object({
  id: z.union([z.string(), z.number()]).transform((v) => String(v)),
  folio: z.string().nullable().optional(),
  branch: z.string().nullable().optional(),
  date: z.string().nullable().optional(),
  patient_name: z.string().nullable().optional(),
  patient_id: optionalIdField,
  seller_name: z.string().nullable().optional(),
  total: numField,
  discount: numField,
  total_with_discount: numField,
  account: numField,
  rest: numField,
})

const salesBySellerDetailSchema = z.object({
  sales: z.array(sellerDetailSaleItemSchema).optional().default([]),
  total_count: numField,
  total: numField,
  account: numField,
  rest: numField,
})

function normalizePaymentType(value: string | null | undefined): PaymentType {
  return value === 'nueva_venta' ? 'nueva_venta' : 'abono_saldo'
}

export function mapPaymentsReportToDomain(raw: unknown): PaymentsReportData {
  const parsed = paymentsReportSchema.safeParse(raw)
  if (!parsed.success) {
    throw mapSupabaseError(
      parsed.error,
      'El reporte de ingresos y egresos no tiene el formato esperado.',
    )
  }

  const payments: DailyPayment[] = parsed.data.payments.map((p) => ({
    id: p.id,
    saleId: p.sale_id,
    amount: p.amount,
    paymentDate: p.date ?? '',
    paymentMethod: p.payment_method ?? null,
    notes: p.notes ?? null,
    createdAt: null,
    patientName: p.patient_name ?? null,
    saleFolio: p.folio ?? null,
    branchName: p.branch ?? null,
    paymentType: normalizePaymentType(p.type),
    saleTotal: p.sale_total,
    balanceDue: p.sale_rest,
  }))

  const expenses: Expense[] = parsed.data.expenses.map((e, index) => ({
    id: e.id ?? `report-expense-${index}`,
    date: e.date ?? '',
    categoryId: e.category_id === null ? null : Math.trunc(e.category_id),
    categoryName: e.category_name?.trim() || null,
    categoryColor: e.category_color?.trim() ? normalizeHexColor(e.category_color) : null,
    description: e.description ?? '',
    amount: e.amount,
    paymentMethod: e.payment_method ?? 'efectivo',
    receipt: e.receipt?.trim() || null,
    branchName: e.branch?.trim() || null,
    registeredBy: e.registered_by?.trim() || null,
    notes: e.notes?.trim() || null,
    createdAt: null,
  }))

  return { payments, expenses }
}

export function mapSalesBySellerSummaryToDomain(raw: unknown): SellerAggregate[] {
  const parsed = salesBySellerSummarySchema.safeParse(raw)
  if (!parsed.success) {
    throw mapSupabaseError(
      parsed.error,
      'El resumen de ventas por vendedor no tiene el formato esperado.',
    )
  }

  return parsed.data.sellers.map((s) => ({
    name: s.name ?? '',
    salesCount: Math.trunc(s.sales_count),
    total: s.total,
    paidAmount: s.account,
    balanceDue: s.rest,
  }))
}

export function mapSalesBySellerDetailToDomain(raw: unknown): SellerSalesDetail {
  const parsed = salesBySellerDetailSchema.safeParse(raw)
  if (!parsed.success) {
    throw mapSupabaseError(
      parsed.error,
      'El detalle de ventas del vendedor no tiene el formato esperado.',
    )
  }

  const sales: Sale[] = parsed.data.sales.map((s) => ({
    id: s.id,
    folio: s.folio ?? '',
    branch: s.branch ?? '',
    dateLabel: s.date ?? '',
    updatedDate: s.date ?? null,
    saleDateIso: s.date ?? null,
    patientName: s.patient_name ?? '',
    patientId: s.patient_id,
    authorName: s.seller_name ?? '',
    total: s.total,
    discount: s.discount,
    totalWithDiscount: s.total_with_discount || s.total,
    paidAmount: s.account,
    balanceDue: s.rest,
  }))

  return {
    sales,
    totalCount: Math.trunc(parsed.data.total_count),
    total: parsed.data.total,
    paidAmount: parsed.data.account,
    balanceDue: parsed.data.rest,
  }
}
