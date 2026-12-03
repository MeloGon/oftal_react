import type { DailyPayment, Expense } from './finance'
import type { Sale } from './sale'

export type ReportPeriodFilter = 'day' | 'month' | 'range'

export interface PaymentsReportParams {
  /** Fecha inicial `yyyy-MM-dd` (inclusiva). */
  readonly from: string
  /** Fecha final `yyyy-MM-dd` (inclusiva). */
  readonly to: string
  readonly branch?: string | null
}

export interface PaymentsReportData {
  readonly payments: DailyPayment[]
  readonly expenses: Expense[]
}

export interface SellerAggregate {
  readonly name: string
  readonly salesCount: number
  readonly total: number
  readonly paidAmount: number
  readonly balanceDue: number
}

export interface SalesBySellerSummaryParams {
  readonly from: string
  readonly to: string
  readonly branch?: string | null
}

export interface SalesBySellerDetailParams {
  readonly from: string
  readonly to: string
  readonly sellerName: string
  readonly branch?: string | null
  readonly page: number
  readonly pageSize: number
}

export interface SellerSalesDetail {
  readonly sales: Sale[]
  readonly totalCount: number
  readonly total: number
  readonly paidAmount: number
  readonly balanceDue: number
}

/** Contrato de reportes gerenciales (`payments_report`, `sales_by_seller_summary/detail`). */
export interface ReportsRepository {
  getPaymentsReport(params: PaymentsReportParams): Promise<PaymentsReportData>
  getSalesBySellerSummary(params: SalesBySellerSummaryParams): Promise<SellerAggregate[]>
  getSalesBySellerDetail(params: SalesBySellerDetailParams): Promise<SellerSalesDetail>
}
