import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRepositories } from '@/app/repositories-context'
import type {
  DeleteSaleInput,
  RegisterPaymentInput,
  SaleHistoryFilterBase,
  SaleHistoryFilters,
} from '@/domain'

/** Claves de caché jerárquicas para TanStack Query (≈ familia de providers en Riverpod). */
export const salesHistoryKeys = {
  all: ['sales-history'] as const,
  table: (filters: SaleHistoryFilters) => ['sales-history', 'table', filters] as const,
  counts: (filters: SaleHistoryFilterBase) => ['sales-history', 'counts', filters] as const,
  sellers: () => ['sales-history', 'sellers'] as const,
  activeSellers: () => ['sales-history', 'active-sellers'] as const,
  branches: () => ['sales-history', 'branches'] as const,
  appConfig: () => ['sales-history', 'app-config'] as const,
  details: (saleId: string) => ['sales-history', 'details', saleId] as const,
  payments: (saleId: string) => ['sales-history', 'payments', saleId] as const,
}

export function useSalesHistoryTableQuery(filters: SaleHistoryFilters) {
  const { sales } = useRepositories()

  return useQuery({
    queryKey: salesHistoryKeys.table(filters),
    queryFn: () => sales.searchTable(filters),
    // `keepPreviousData` evita saltos visuales mientras carga la siguiente página o filtro.
    placeholderData: keepPreviousData,
  })
}

export function useSalesHistoryCountsQuery(filters: SaleHistoryFilterBase) {
  const { sales } = useRepositories()

  return useQuery({
    queryKey: salesHistoryKeys.counts(filters),
    queryFn: () => sales.countByStatus(filters),
    placeholderData: keepPreviousData,
  })
}

export function useActiveSellersQuery() {
  const { sales } = useRepositories()

  return useQuery({
    queryKey: salesHistoryKeys.activeSellers(),
    queryFn: () => sales.listSellers(),
    staleTime: 5 * 60 * 1000,
  })
}

export function useSaleSellersQuery(enabled = true) {
  const { sales } = useRepositories()

  return useQuery({
    queryKey: salesHistoryKeys.sellers(),
    queryFn: () => sales.listSaleSellers(),
    enabled,
    staleTime: 5 * 60 * 1000,
  })
}

export function useSalesHistoryBranchesQuery() {
  const { branches } = useRepositories()

  return useQuery({
    queryKey: salesHistoryKeys.branches(),
    queryFn: () => branches.list(),
    staleTime: 5 * 60 * 1000,
  })
}

export function useSalesHistoryAppConfigQuery() {
  const { appConfig } = useRepositories()

  return useQuery({
    queryKey: salesHistoryKeys.appConfig(),
    queryFn: () => appConfig.getAll(),
    staleTime: 5 * 60 * 1000,
  })
}

export function useSaleDetailsQuery(saleId: string | null) {
  const { sales } = useRepositories()

  return useQuery({
    queryKey: salesHistoryKeys.details(saleId ?? ''),
    queryFn: () => sales.getDetails(saleId ?? ''),
    enabled: Boolean(saleId),
  })
}

export function useSalePaymentsQuery(saleId: string | null) {
  const { payments } = useRepositories()

  return useQuery({
    queryKey: salesHistoryKeys.payments(saleId ?? ''),
    queryFn: () => payments.listBySale(saleId ?? ''),
    enabled: Boolean(saleId),
  })
}

export function useRegisterPaymentMutation() {
  const { payments } = useRepositories()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: RegisterPaymentInput) => payments.registerPayment(input),
    onSuccess: async (_data, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: salesHistoryKeys.all }),
        queryClient.invalidateQueries({ queryKey: salesHistoryKeys.payments(variables.saleId) }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['patients'] }),
      ])
    },
  })
}

export function useUpdateSaleDateMutation() {
  const { sales } = useRepositories()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ saleId, date }: { saleId: string; date: string }) =>
      sales.updateDate(saleId, date),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: salesHistoryKeys.all }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['patients'] }),
      ])
    },
  })
}

export function useDeleteSaleMutation() {
  const { sales } = useRepositories()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: DeleteSaleInput) => sales.delete(input),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: salesHistoryKeys.all }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['patients'] }),
      ])
    },
  })
}
