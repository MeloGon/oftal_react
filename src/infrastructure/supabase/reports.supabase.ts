import type {
  PaymentsReportData,
  PaymentsReportParams,
  ReportsRepository,
  SalesBySellerDetailParams,
  SalesBySellerSummaryParams,
  SellerAggregate,
  SellerSalesDetail,
} from '@/domain'
import { getSupabaseClient } from './client'
import { mapSupabaseError } from './error-mapper'
import {
  mapPaymentsReportToDomain,
  mapSalesBySellerDetailToDomain,
  mapSalesBySellerSummaryToDomain,
} from './mappers/reports.mapper'

/**
 * Implementación Supabase de `ReportsRepository` (≈ `PaymentRemoteDataSource.getPaymentsReport`
 * + `SalesBySellerRemoteDataSource` en Flutter).
 */
export const supabaseReportsRepository: ReportsRepository = {
  async getPaymentsReport({
    from,
    to,
    branch = null,
  }: PaymentsReportParams): Promise<PaymentsReportData> {
    const client = getSupabaseClient()
    // El servidor aplica la sucursal según el rol (supervisor solo ve la suya; admin elige o todas).
    const { data, error } = await client.rpc('payments_report', {
      p_from: from,
      p_to: to,
      p_branch: branch,
    })

    if (error) {
      throw mapSupabaseError(error, 'No se pudo cargar el reporte de ingresos y egresos.')
    }

    return mapPaymentsReportToDomain(data)
  },

  async getSalesBySellerSummary({
    from,
    to,
    branch = null,
  }: SalesBySellerSummaryParams): Promise<SellerAggregate[]> {
    const client = getSupabaseClient()
    const { data, error } = await client.rpc('sales_by_seller_summary', {
      p_from: from,
      p_to: to,
      p_branch: branch,
    })

    if (error) {
      throw mapSupabaseError(error, 'No se pudo cargar el resumen de ventas por vendedor.')
    }

    return mapSalesBySellerSummaryToDomain(data)
  },

  async getSalesBySellerDetail({
    from,
    to,
    sellerName,
    branch = null,
    page,
    pageSize,
  }: SalesBySellerDetailParams): Promise<SellerSalesDetail> {
    const client = getSupabaseClient()
    const { data, error } = await client.rpc('sales_by_seller_detail', {
      p_from: from,
      p_to: to,
      p_seller_name: sellerName,
      p_branch: branch,
      p_page: page,
      p_page_size: pageSize,
    })

    if (error) {
      throw mapSupabaseError(error, 'No se pudo cargar el detalle de ventas del vendedor.')
    }

    return mapSalesBySellerDetailToDomain(data)
  },
}
