import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRepositories } from '@/app/repositories-context'
import type {
  Mount,
  MountInventoryFilters,
  Resin,
  ResinInventoryFilters,
  SaveMountInput,
  SaveResinInput,
  UpdateMountInput,
  UpdateResinInput,
} from '@/domain'
import { useAuthStore } from '@/stores/auth-store'

export const inventoryKeys = {
  all: ['inventory'] as const,
  mounts: () => ['inventory', 'mounts'] as const,
  mountsTable: (filters: MountInventoryFilters) =>
    ['inventory', 'mounts', 'table', filters] as const,
  mountsCounts: (filters: { query?: string; branch?: string | null }) =>
    ['inventory', 'mounts', 'counts', filters] as const,
  resins: () => ['inventory', 'resins'] as const,
  resinsTable: (filters: ResinInventoryFilters) =>
    ['inventory', 'resins', 'table', filters] as const,
  resinsCounts: (filters: { query?: string }) =>
    ['inventory', 'resins', 'counts', filters] as const,
  branches: () => ['inventory', 'branches'] as const,
}

function mountAuditDetail(input: SaveMountInput): Record<string, unknown> {
  return {
    marca: input.brand,
    modelo: input.model,
    color: input.color,
    precio: input.price,
    existencias: input.stock,
    sucursal: input.branchName,
  }
}

function resinAuditDetail(input: {
  description: string | null
  design: string | null
  line: string | null
  material: string | null
  technology: string | null
  price: number | null
  quantity: number | null
}): Record<string, unknown> {
  return {
    descripcion: input.description,
    diseno: input.design,
    linea: input.line,
    material: input.material,
    tecnologia: input.technology,
    precio: input.price,
    cantidad: input.quantity,
  }
}

export function useInventoryBranchesQuery() {
  const { branches } = useRepositories()

  return useQuery({
    queryKey: inventoryKeys.branches(),
    queryFn: () => branches.list(),
    staleTime: 5 * 60 * 1000,
  })
}

export function useMountsInventoryQuery(filters: MountInventoryFilters) {
  const { mounts } = useRepositories()

  return useQuery({
    queryKey: inventoryKeys.mountsTable(filters),
    queryFn: () => mounts.listInventory(filters),
    placeholderData: keepPreviousData,
  })
}

export function useMountsStockCountsQuery(filters: { query?: string; branch?: string | null }) {
  const { mounts } = useRepositories()

  return useQuery({
    queryKey: inventoryKeys.mountsCounts(filters),
    queryFn: () => mounts.countByStock(filters),
    placeholderData: keepPreviousData,
  })
}

export function useCreateMountMutation() {
  const { mounts, auditLogs } = useRepositories()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: SaveMountInput) => mounts.create(input),
    onSuccess: async (created, input) => {
      const userEmail = useAuthStore.getState().profile?.email ?? ''
      void auditLogs
        .log({
          action: 'create_mount',
          entity: 'mount',
          entityId: created.id,
          userEmail,
          detail: mountAuditDetail(input),
        })
        .catch(() => undefined)

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: inventoryKeys.mounts() }),
        queryClient.invalidateQueries({ queryKey: ['sell'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      ])
    },
  })
}

export function useUpdateMountMutation() {
  const { mounts, auditLogs } = useRepositories()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: UpdateMountInput) => mounts.update(input),
    onSuccess: async (_data, input) => {
      const userEmail = useAuthStore.getState().profile?.email ?? ''
      void auditLogs
        .log({
          action: 'update_mount',
          entity: 'mount',
          entityId: input.id,
          userEmail,
          detail: mountAuditDetail(input),
        })
        .catch(() => undefined)

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: inventoryKeys.mounts() }),
        queryClient.invalidateQueries({ queryKey: ['sell'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      ])
    },
  })
}

export function useRemoveMountMutation() {
  const { mounts, auditLogs } = useRepositories()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (mount: Mount) => mounts.remove(mount.id),
    onSuccess: async (outcome, mount) => {
      const userEmail = useAuthStore.getState().profile?.email ?? ''
      void auditLogs
        .log({
          action: outcome === 'archived' ? 'archive_mount' : 'delete_mount',
          entity: 'mount',
          entityId: mount.id,
          userEmail,
          detail: mountAuditDetail(mount),
        })
        .catch(() => undefined)

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: inventoryKeys.mounts() }),
        queryClient.invalidateQueries({ queryKey: ['sell'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      ])
    },
  })
}

export function useResinsInventoryQuery(filters: ResinInventoryFilters) {
  const { resins } = useRepositories()

  return useQuery({
    queryKey: inventoryKeys.resinsTable(filters),
    queryFn: () => resins.listInventory(filters),
    placeholderData: keepPreviousData,
  })
}

export function useResinsStockCountsQuery(filters: { query?: string }) {
  const { resins } = useRepositories()

  return useQuery({
    queryKey: inventoryKeys.resinsCounts(filters),
    queryFn: () => resins.countByStock(filters),
    placeholderData: keepPreviousData,
  })
}

export function useCreateResinMutation() {
  const { resins, auditLogs } = useRepositories()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: SaveResinInput) => resins.create(input),
    onSuccess: async (created, input) => {
      const userEmail = useAuthStore.getState().profile?.email ?? ''
      void auditLogs
        .log({
          action: 'create_resin',
          entity: 'resin',
          entityId: String(created.id),
          userEmail,
          detail: resinAuditDetail(input),
        })
        .catch(() => undefined)

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: inventoryKeys.resins() }),
        queryClient.invalidateQueries({ queryKey: ['sell'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      ])
    },
  })
}

export function useUpdateResinMutation() {
  const { resins, auditLogs } = useRepositories()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: UpdateResinInput) => resins.update(input),
    onSuccess: async (_data, input) => {
      const userEmail = useAuthStore.getState().profile?.email ?? ''
      void auditLogs
        .log({
          action: 'update_resin',
          entity: 'resin',
          entityId: String(input.id),
          userEmail,
          detail: resinAuditDetail(input),
        })
        .catch(() => undefined)

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: inventoryKeys.resins() }),
        queryClient.invalidateQueries({ queryKey: ['sell'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      ])
    },
  })
}

export function useRemoveResinMutation() {
  const { resins, auditLogs } = useRepositories()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (resin: Resin) => resins.remove(resin.id),
    onSuccess: async (outcome, resin) => {
      const userEmail = useAuthStore.getState().profile?.email ?? ''
      void auditLogs
        .log({
          action: outcome === 'archived' ? 'archive_resin' : 'delete_resin',
          entity: 'resin',
          entityId: String(resin.id),
          userEmail,
          detail: resinAuditDetail(resin),
        })
        .catch(() => undefined)

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: inventoryKeys.resins() }),
        queryClient.invalidateQueries({ queryKey: ['sell'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      ])
    },
  })
}
