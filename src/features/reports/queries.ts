import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useRepositories } from '@/app/repositories-context'
import type {
  PaymentsReportParams,
  SalesBySellerDetailParams,
  SalesBySellerSummaryParams,
} from '@/domain'

export const reportsKeys = {
  all: ['reports'] as const,
  paymentsReport: (params: PaymentsReportParams) => ['reports', 'payments', params] as const,
  salesBySellerSummary: (params: SalesBySellerSummaryParams) =>
    ['reports', 'sales-by-seller', 'summary', params] as const,
  salesBySellerDetail: (params: SalesBySellerDetailParams) =>
    ['reports', 'sales-by-seller', 'detail', params] as const,
  branches: () => ['reports', 'branches'] as const,
  saleDetails: (saleId: string) => ['reports', 'sale-details', saleId] as const,
  salePayments: (saleId: string) => ['reports', 'sale-payments', saleId] as const,
}

export function usePaymentsReportQuery(params: PaymentsReportParams) {
  const { reports } = useRepositories()

  return useQuery({
    queryKey: reportsKeys.paymentsReport(params),
    queryFn: () => reports.getPaymentsReport(params),
    placeholderData: keepPreviousData,
  })
}

export function useSalesBySellerSummaryQuery(params: SalesBySellerSummaryParams) {
  const { reports } = useRepositories()

  return useQuery({
    queryKey: reportsKeys.salesBySellerSummary(params),
    queryFn: () => reports.getSalesBySellerSummary(params),
    placeholderData: keepPreviousData,
  })
}

export function useSalesBySellerDetailQuery(params: SalesBySellerDetailParams) {
  const { reports } = useRepositories()

  return useQuery({
    queryKey: reportsKeys.salesBySellerDetail(params),
    queryFn: () => reports.getSalesBySellerDetail(params),
    enabled: params.sellerName.trim().length > 0,
    placeholderData: keepPreviousData,
  })
}

export function useReportsBranchesQuery(enabled = true) {
  const { branches } = useRepositories()

  return useQuery({
    queryKey: reportsKeys.branches(),
    queryFn: () => branches.list(),
    enabled,
    staleTime: 5 * 60 * 1000,
  })
}

export function useReportSaleDetailsQuery(saleId: string | null) {
  const { sales } = useRepositories()

  return useQuery({
    queryKey: reportsKeys.saleDetails(saleId ?? ''),
    queryFn: () => sales.getDetails(saleId ?? ''),
    enabled: Boolean(saleId),
  })
}

export function useReportSalePaymentsQuery(saleId: string | null) {
  const { payments } = useRepositories()

  return useQuery({
    queryKey: reportsKeys.salePayments(saleId ?? ''),
    queryFn: () => payments.listBySale(saleId ?? ''),
    enabled: Boolean(saleId),
  })
}
