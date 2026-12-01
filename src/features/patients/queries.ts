import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRepositories } from '@/app/repositories-context'
import type {
  ApplyPatientLifecycleInput,
  CreatePatientInput,
  CreateReviewInput,
  SearchPatientsTableParams,
  UpdatePatientInput,
  UpdateReviewInput,
} from '@/domain'

export const patientKeys = {
  all: ['patients'] as const,
  lists: () => [...patientKeys.all, 'list'] as const,
  list: (params: SearchPatientsTableParams) => [...patientKeys.lists(), params] as const,
  details: () => [...patientKeys.all, 'detail'] as const,
  detail: (id: string) => [...patientKeys.details(), id] as const,
  reviews: (id: string) => [...patientKeys.detail(id), 'reviews'] as const,
  sales: (id: string, page: number) => [...patientKeys.detail(id), 'sales', page] as const,
  payments: (id: string) => [...patientKeys.detail(id), 'payments'] as const,
  branches: ['patients', 'branches'] as const,
}

export function usePatientsTableQuery(params: SearchPatientsTableParams) {
  const { patients } = useRepositories()

  return useQuery({
    queryKey: patientKeys.list(params),
    queryFn: () => patients.searchTable(params),
    placeholderData: keepPreviousData,
  })
}

export function usePatientDetailQuery(patientId: string) {
  const { patients } = useRepositories()

  return useQuery({
    queryKey: patientKeys.detail(patientId),
    queryFn: () => patients.getById(patientId),
    enabled: patientId.length > 0,
  })
}

export function usePatientReviewsQuery(patientId: string) {
  const { reviews } = useRepositories()

  return useQuery({
    queryKey: patientKeys.reviews(patientId),
    queryFn: () => reviews.listByPatient(patientId),
    enabled: patientId.length > 0,
  })
}

export function usePatientSalesQuery(patientId: string, page: number, pageSize = 10) {
  const { patients } = useRepositories()

  return useQuery({
    queryKey: patientKeys.sales(patientId, page),
    queryFn: () => patients.getSales(patientId, page, pageSize),
    enabled: patientId.length > 0,
    placeholderData: keepPreviousData,
  })
}

export function usePatientPaymentsQuery(patientId: string) {
  const { patients } = useRepositories()

  return useQuery({
    queryKey: patientKeys.payments(patientId),
    queryFn: () => patients.getPayments(patientId),
    enabled: patientId.length > 0,
  })
}

/** Sucursales disponibles para el selector de alta/edición (sin importar de `features/branches`). */
export function usePatientBranchesQuery() {
  const { branches } = useRepositories()

  return useQuery({
    queryKey: patientKeys.branches,
    queryFn: () => branches.list(),
  })
}

export function useCreatePatientMutation() {
  const { patients } = useRepositories()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreatePatientInput) => patients.create(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: patientKeys.lists() })
    },
  })
}

export function useUpdatePatientMutation() {
  const { patients } = useRepositories()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: UpdatePatientInput) => patients.update(input),
    onSuccess: async (_data, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: patientKeys.lists() }),
        queryClient.invalidateQueries({ queryKey: patientKeys.detail(variables.id) }),
      ])
    },
  })
}

export function useResolvePatientLifecycleMutation() {
  const { patients } = useRepositories()

  return useMutation({
    mutationFn: (patientId: string) => patients.resolveLifecycle(patientId),
  })
}

export function useApplyPatientLifecycleMutation() {
  const { patients } = useRepositories()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: ApplyPatientLifecycleInput) => patients.applyLifecycle(input),
    onSuccess: async (_data, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: patientKeys.lists() }),
        queryClient.invalidateQueries({ queryKey: patientKeys.detail(variables.id) }),
      ])
    },
  })
}

export function useRestorePatientMutation() {
  const { patients } = useRepositories()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (patientId: string) => patients.restore(patientId),
    onSuccess: async (_data, patientId) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: patientKeys.lists() }),
        queryClient.invalidateQueries({ queryKey: patientKeys.detail(patientId) }),
      ])
    },
  })
}

export function useCreateReviewMutation() {
  const { reviews } = useRepositories()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateReviewInput) => reviews.create(input),
    onSuccess: async (_data, variables) => {
      await queryClient.invalidateQueries({ queryKey: patientKeys.reviews(variables.patientId) })
    },
  })
}

export function useUpdateReviewMutation(patientId: string) {
  const { reviews } = useRepositories()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: UpdateReviewInput) => reviews.update(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: patientKeys.reviews(patientId) })
    },
  })
}

export function useDeleteReviewMutation(patientId: string) {
  const { reviews } = useRepositories()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (reviewId: string) => reviews.delete(reviewId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: patientKeys.reviews(patientId) })
    },
  })
}
