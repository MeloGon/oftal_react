import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRepositories } from '@/app/repositories-context'
import type { CreateBranchInput, CreateCompanyInput, UpdateBranchInput } from '@/domain'

/**
 * Claves de caché jerárquicas (query keys) para esta feature.
 * Equivalente a la identidad de un provider en Riverpod: invalidar `branchKeys.all`
 * refresca automáticamente cualquier query que dependa de sucursales.
 */
export const branchKeys = {
  all: ['branches'] as const,
  list: () => [...branchKeys.all, 'list'] as const,
}

/**
 * Patrón de referencia para lecturas del servidor (`useQuery` ≈ `FutureProvider` en Riverpod).
 * Nota: la feature nunca importa Supabase; pide el repositorio vía `useRepositories()`.
 */
export function useBranchesQuery() {
  const { branches } = useRepositories()

  return useQuery({
    queryKey: branchKeys.list(),
    queryFn: () => branches.list(),
  })
}

/**
 * Patrón de referencia para escrituras (`useMutation` + `invalidateQueries` ≈ llamar a un método
 * en un `AsyncNotifier` seguido de `ref.invalidate(branchesProvider)`).
 */
export function useCreateBranchMutation() {
  const { branches } = useRepositories()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateBranchInput) => branches.create(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: branchKeys.all })
    },
  })
}

export function useUpdateBranchMutation() {
  const { branches } = useRepositories()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: UpdateBranchInput) => branches.update(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: branchKeys.all })
    },
  })
}

export function useCreateCompanyMutation() {
  const { branches } = useRepositories()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateCompanyInput) => branches.createCompany(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: branchKeys.all })
    },
  })
}
