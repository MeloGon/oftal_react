import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRepositories } from '@/app/repositories-context'
import type {
  AuthorizeDiscountInput,
  CreatePatientInput,
  CreateSaleInput,
  SearchMountsForSaleParams,
  SearchResinsForSaleParams,
} from '@/domain'

export const sellKeys = {
  all: ['sell'] as const,
  patients: (query: string) => [...sellKeys.all, 'patients', query] as const,
  patientReviews: (patientId: string) => [...sellKeys.all, 'patient-reviews', patientId] as const,
  mounts: (params: SearchMountsForSaleParams) => [...sellKeys.all, 'mounts', params] as const,
  resins: (params: SearchResinsForSaleParams) => [...sellKeys.all, 'resins', params] as const,
  sellers: ['sell', 'sellers'] as const,
  branches: ['sell', 'branches'] as const,
  discountAuthBranches: ['sell', 'discount-auth-branches'] as const,
}

export function useSellPatientsQuery(query: string, enabled: boolean) {
  const { patients } = useRepositories()

  return useQuery({
    queryKey: sellKeys.patients(query),
    queryFn: () => patients.searchTable({ query, page: 1, pageSize: 20, archived: false }),
    enabled,
    placeholderData: keepPreviousData,
  })
}

export function useSellPatientReviewsQuery(patientId: string | null) {
  const { reviews } = useRepositories()

  return useQuery({
    queryKey: sellKeys.patientReviews(patientId ?? ''),
    queryFn: () => reviews.listByPatient(patientId ?? ''),
    enabled: Boolean(patientId),
  })
}

export function useSellMountsQuery(params: SearchMountsForSaleParams, enabled: boolean) {
  const { mounts } = useRepositories()

  return useQuery({
    queryKey: sellKeys.mounts(params),
    queryFn: () => mounts.searchForSale(params),
    enabled,
    placeholderData: keepPreviousData,
  })
}

export function useSellResinsQuery(params: SearchResinsForSaleParams, enabled: boolean) {
  const { resins } = useRepositories()

  return useQuery({
    queryKey: sellKeys.resins(params),
    queryFn: () => resins.searchForSale(params),
    enabled,
    placeholderData: keepPreviousData,
  })
}

export function useSellSellersQuery() {
  const { sales } = useRepositories()

  return useQuery({
    queryKey: sellKeys.sellers,
    queryFn: () => sales.listSellers(),
  })
}

export function useSellBranchesQuery() {
  const { branches } = useRepositories()

  return useQuery({
    queryKey: sellKeys.branches,
    queryFn: () => branches.list(),
  })
}

export function useDiscountAuthBranchesQuery() {
  const { sales } = useRepositories()

  return useQuery({
    queryKey: sellKeys.discountAuthBranches,
    queryFn: () => sales.getBranchesRequiringDiscountAuth(),
  })
}

export function useAuthorizeDiscountMutation() {
  const { sales } = useRepositories()

  return useMutation({
    mutationFn: (input: AuthorizeDiscountInput) => sales.authorizeDiscount(input),
  })
}

export function useCreateSaleMutation() {
  const { sales } = useRepositories()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateSaleInput) => sales.create(input),
    onSuccess: async () => {
      // Invalidamos dashboard, catálogos (por descuento de stock) y listas de pacientes.
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['patients'] }),
        queryClient.invalidateQueries({ queryKey: sellKeys.all }),
      ])
    },
  })
}

/** Alta rápida de paciente desde Paso 1 (usa `repositories.patients`, sin importar de `features/patients`). */
export function useCreateQuickPatientMutation() {
  const { patients } = useRepositories()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreatePatientInput) => patients.create(input),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['patients'] }),
        queryClient.invalidateQueries({ queryKey: sellKeys.all }),
      ])
    },
  })
}
