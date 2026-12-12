import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRepositories } from '@/app/repositories-context'
import type {
  AuditLogSearchFilters,
  CreateBranchInput,
  CreateCompanyInput,
  CreateManagedUserInput,
  CreateSellerInput,
  SetRoleModulePermissionInput,
  UpdateBranchInput,
  UpdateManagedUserInput,
  UpdateSellerInput,
} from '@/domain'
import { modulePermissionsKeys } from '@/hooks/use-module-permissions'

export const adminKeys = {
  all: ['admin'] as const,
  features: () => ['admin', 'features'] as const,
  discountBranches: () => ['admin', 'discount-branches'] as const,
  teamVendors: () => ['admin', 'team-vendors'] as const,
  branches: () => ['admin', 'branches'] as const,
  auditSearch: (filters: AuditLogSearchFilters) => ['admin', 'audit', 'search', filters] as const,
  auditStats: () => ['admin', 'audit', 'stats'] as const,
  users: () => ['admin', 'users'] as const,
  sellers: () => ['admin', 'sellers'] as const,
}

export function useAppFeaturesQuery(enabled: boolean) {
  const { adminSettings } = useRepositories()

  return useQuery({
    queryKey: adminKeys.features(),
    queryFn: () => adminSettings.listFeatures(),
    enabled,
  })
}

export function useDiscountAuthBranchesQuery() {
  const { adminSettings } = useRepositories()

  return useQuery({
    queryKey: adminKeys.discountBranches(),
    queryFn: () => adminSettings.listBranchesRequiringDiscountAuth(),
  })
}

export function useTeamVendorsQuery() {
  const { adminSettings } = useRepositories()

  return useQuery({
    queryKey: adminKeys.teamVendors(),
    queryFn: () => adminSettings.listTeamVendors(),
  })
}

export function useAdminBranchesQuery(enabled = true) {
  const { branches } = useRepositories()

  return useQuery({
    queryKey: adminKeys.branches(),
    queryFn: () => branches.list(),
    enabled,
    staleTime: 5 * 60 * 1000,
  })
}

export function useSetAppFeatureMutation() {
  const { adminSettings } = useRepositories()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ key, value }: { key: string; value: boolean }) =>
      adminSettings.setFeature(key, value),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: adminKeys.features() }),
        queryClient.invalidateQueries({ queryKey: ['sales-history'] }),
      ])
    },
  })
}

export function useSetBranchDiscountAuthMutation() {
  const { adminSettings } = useRepositories()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ branchName, value }: { branchName: string; value: boolean }) =>
      adminSettings.setBranchDiscountAuth(branchName, value),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: adminKeys.discountBranches() }),
        queryClient.invalidateQueries({ queryKey: ['sell'] }),
      ])
    },
  })
}

export function useSetVendorChangeDateMutation() {
  const { adminSettings } = useRepositories()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ vendorId, value }: { vendorId: string; value: boolean }) =>
      adminSettings.setVendorChangeDate(vendorId, value),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: adminKeys.teamVendors() })
    },
  })
}

export function useAuditLogsSearchQuery(filters: AuditLogSearchFilters) {
  const { auditLogs } = useRepositories()

  return useQuery({
    queryKey: adminKeys.auditSearch(filters),
    queryFn: () => auditLogs.search(filters),
    placeholderData: keepPreviousData,
  })
}

export function useAuditLogsStatsQuery() {
  const { auditLogs } = useRepositories()

  return useQuery({
    queryKey: adminKeys.auditStats(),
    queryFn: () => auditLogs.getStats(),
  })
}

export function useManagedUsersQuery() {
  const { usersAdmin } = useRepositories()

  return useQuery({
    queryKey: adminKeys.users(),
    queryFn: () => usersAdmin.list(),
  })
}

export function useCreateManagedUserMutation() {
  const { usersAdmin } = useRepositories()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateManagedUserInput) => usersAdmin.create(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: adminKeys.users() })
    },
  })
}

export function useUpdateManagedUserMutation() {
  const { usersAdmin } = useRepositories()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: UpdateManagedUserInput) => usersAdmin.update(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: adminKeys.users() })
    },
  })
}

export function useSetManagedUserActiveMutation() {
  const { usersAdmin } = useRepositories()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ userId, active }: { userId: string; active: boolean }) =>
      usersAdmin.setActive(userId, active),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: adminKeys.users() })
    },
  })
}

export function useResetManagedUserPasswordMutation() {
  const { usersAdmin } = useRepositories()

  return useMutation({
    mutationFn: ({ userId, newPassword }: { userId: string; newPassword: string }) =>
      usersAdmin.resetPassword(userId, newPassword),
  })
}

export function usePermissionOrganizationsQuery() {
  const { modulePermissions } = useRepositories()

  return useQuery({
    queryKey: modulePermissionsKeys.organizations(),
    queryFn: () => modulePermissions.listOrganizations(),
    staleTime: 5 * 60 * 1000,
  })
}

export function useOrganizationModuleOverridesQuery(organizationId: string | null) {
  const { modulePermissions } = useRepositories()

  return useQuery({
    queryKey: modulePermissionsKeys.byOrganization(organizationId ?? ''),
    queryFn: () => modulePermissions.listOverrides(organizationId ?? undefined),
    enabled: Boolean(organizationId),
  })
}

export function useAllModuleOverridesQuery() {
  const { modulePermissions } = useRepositories()

  return useQuery({
    queryKey: [...modulePermissionsKeys.all, 'list-all'] as const,
    queryFn: () => modulePermissions.listOverrides(),
  })
}

export function useSetRoleModulePermissionMutation() {
  const { modulePermissions } = useRepositories()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: SetRoleModulePermissionInput) => modulePermissions.setPermission(input),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: modulePermissionsKeys.all }),
        queryClient.invalidateQueries({ queryKey: adminKeys.all }),
      ])
    },
  })
}

export function useResetRoleModulePermissionsMutation() {
  const { modulePermissions } = useRepositories()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (organizationId: string) => modulePermissions.resetOrganization(organizationId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: modulePermissionsKeys.all }),
        queryClient.invalidateQueries({ queryKey: adminKeys.all }),
      ])
    },
  })
}

export function useManagedSellersQuery() {
  const { sellers } = useRepositories()

  return useQuery({
    queryKey: adminKeys.sellers(),
    queryFn: () => sellers.list(),
  })
}

export function useCreateSellerMutation() {
  const { sellers } = useRepositories()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateSellerInput) => sellers.create(input),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: adminKeys.sellers() }),
        queryClient.invalidateQueries({ queryKey: ['sell'] }),
        queryClient.invalidateQueries({ queryKey: ['sales-history'] }),
      ])
    },
  })
}

export function useUpdateSellerMutation() {
  const { sellers } = useRepositories()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: UpdateSellerInput) => sellers.update(input),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: adminKeys.sellers() }),
        queryClient.invalidateQueries({ queryKey: ['sell'] }),
        queryClient.invalidateQueries({ queryKey: ['sales-history'] }),
      ])
    },
  })
}

export function useCreateAdminBranchMutation() {
  const { branches } = useRepositories()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateBranchInput) => branches.create(input),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: adminKeys.branches() }),
        queryClient.invalidateQueries({ queryKey: ['branches'] }),
      ])
    },
  })
}

export function useUpdateAdminBranchMutation() {
  const { branches } = useRepositories()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: UpdateBranchInput) => branches.update(input),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: adminKeys.branches() }),
        queryClient.invalidateQueries({ queryKey: ['branches'] }),
      ])
    },
  })
}

export function useCreateAdminCompanyMutation() {
  const { branches } = useRepositories()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateCompanyInput) => branches.createCompany(input),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: modulePermissionsKeys.organizations() }),
        queryClient.invalidateQueries({ queryKey: adminKeys.branches() }),
        queryClient.invalidateQueries({ queryKey: ['branches'] }),
        queryClient.invalidateQueries({ queryKey: adminKeys.sellers() }),
        queryClient.invalidateQueries({ queryKey: adminKeys.users() }),
      ])
    },
  })
}
