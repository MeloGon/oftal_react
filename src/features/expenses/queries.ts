import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRepositories } from '@/app/repositories-context'
import type {
  CreateExpenseCategoryInput,
  CreateExpenseInput,
  ExpenseTableFilters,
  UpdateExpenseInput,
} from '@/domain'

/** Claves de caché jerárquicas para TanStack Query (≈ providers de Egresos en Riverpod). */
export const expensesKeys = {
  all: ['expenses'] as const,
  table: (filters: ExpenseTableFilters) => ['expenses', 'table', filters] as const,
  categories: () => ['expenses', 'categories'] as const,
  branches: () => ['expenses', 'branches'] as const,
}

export function useExpensesTableQuery(filters: ExpenseTableFilters) {
  const { expenses } = useRepositories()

  return useQuery({
    queryKey: expensesKeys.table(filters),
    queryFn: () => expenses.searchTable(filters),
    // Mantiene la tabla anterior atenuada mientras llega la nueva página/filtro.
    placeholderData: keepPreviousData,
  })
}

export function useExpenseCategoriesQuery() {
  const { expenses } = useRepositories()

  return useQuery({
    queryKey: expensesKeys.categories(),
    queryFn: () => expenses.listCategories(),
    staleTime: 5 * 60 * 1000,
  })
}

export function useExpensesBranchesQuery() {
  const { branches } = useRepositories()

  return useQuery({
    queryKey: expensesKeys.branches(),
    queryFn: () => branches.list(),
    staleTime: 5 * 60 * 1000,
  })
}

export function useCreateExpenseMutation() {
  const { expenses } = useRepositories()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateExpenseInput) => expenses.create(input),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: expensesKeys.all }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      ])
    },
  })
}

export function useUpdateExpenseMutation() {
  const { expenses } = useRepositories()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: UpdateExpenseInput) => expenses.update(input),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: expensesKeys.all }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      ])
    },
  })
}

export function useDeleteExpenseMutation() {
  const { expenses } = useRepositories()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => expenses.delete(id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: expensesKeys.all }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      ])
    },
  })
}

export function useCreateExpenseCategoryMutation() {
  const { expenses } = useRepositories()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateExpenseCategoryInput) => expenses.createCategory(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: expensesKeys.categories() })
    },
  })
}

export function useDeleteExpenseCategoryMutation() {
  const { expenses } = useRepositories()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number) => expenses.deleteCategory(id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: expensesKeys.categories() }),
        queryClient.invalidateQueries({ queryKey: expensesKeys.all }),
      ])
    },
  })
}
