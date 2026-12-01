import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useRepositories } from '@/app/repositories-context'
import type { DashboardSummaryParams } from '@/domain'

// Query keys centralizadas del Dashboard (≈ claves de caché por familia en Riverpod).
export const dashboardKeys = {
  all: ['dashboard'] as const,
  summary: (params: DashboardSummaryParams) => [...dashboardKeys.all, 'summary', params] as const,
  activity: (limit: number) => [...dashboardKeys.all, 'activity', limit] as const,
  branchOptions: ['dashboard', 'branches'] as const,
}

/**
 * Resumen del dashboard por periodo y sucursal (≈ `DashboardProvider.load()` en Flutter).
 *
 * `placeholderData: keepPreviousData` reemplaza dos cosas que Flutter hacía a mano:
 * 1. Mantiene visible el resumen anterior mientras llega el nuevo (para atenuarlo con opacidad).
 * 2. TanStack Query descarta respuestas viejas automáticamente (ya no hace falta `_lastRequest++`).
 */
export function useDashboardSummaryQuery(params: DashboardSummaryParams) {
  const { dashboard } = useRepositories()

  return useQuery({
    queryKey: dashboardKeys.summary(params),
    queryFn: () => dashboard.getSummary(params),
    placeholderData: keepPreviousData,
  })
}

/**
 * Actividad reciente de auditoría (solo `admin` o superior; `enabled: false` evita disparar la RPC
 * para vendedores y supervisores, donde el servidor la rechazaría).
 */
export function useDashboardActivityQuery(enabled: boolean, limit = 8) {
  const { dashboard } = useRepositories()

  return useQuery({
    queryKey: dashboardKeys.activity(limit),
    queryFn: () => dashboard.getActivity(limit),
    enabled,
  })
}

/**
 * Lista de sucursales para el filtro del header (solo `admin+`).
 * Usa `repositories.branches` directamente para respetar la regla `features/A` no importa de `features/B`.
 */
export function useDashboardBranchesQuery(enabled: boolean) {
  const { branches } = useRepositories()

  return useQuery({
    queryKey: dashboardKeys.branchOptions,
    queryFn: () => branches.list(),
    enabled,
  })
}
