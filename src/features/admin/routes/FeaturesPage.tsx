import { useState } from 'react'
import { SlidersHorizontal, Users } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { getErrorMessage, hasRole } from '@/domain'
import { useAuthStore } from '@/stores/auth-store'
import {
  useAdminBranchesQuery,
  useAppFeaturesQuery,
  useDiscountAuthBranchesQuery,
  useSetAppFeatureMutation,
  useSetBranchDiscountAuthMutation,
  useSetVendorChangeDateMutation,
  useTeamVendorsQuery,
} from '../queries'

function SectionSkeletons() {
  return (
    <Card className="gap-0 overflow-hidden py-0">
      <div className="divide-y divide-border">
        {Array.from({ length: 2 }).map((_, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4 p-5">
            <Skeleton className="h-4 w-64" />
            <Skeleton className="h-5 w-9 rounded-full" />
          </div>
        ))}
      </div>
    </Card>
  )
}

/**
 * Pantalla de Funcionalidades (≈ `FeaturesView` en `oftal_web`, rol mínimo: supervisor).
 * - `Funciones generales` (`app_config`): solo `admin+`.
 * - `Descuentos` (`sucursal_config`): `admin+` ve todas las sucursales abiertas; `supervisor` solo la suya.
 * - `Permisos de vendedores` (`list_team_vendors`): permiso individual para cambiar fechas de ventas.
 */
export function FeaturesPage() {
  const profile = useAuthStore((state) => state.profile)
  const isAdmin = hasRole(profile?.role, 'admin')

  const featuresQuery = useAppFeaturesQuery(isAdmin)
  const discountBranchesQuery = useDiscountAuthBranchesQuery()
  const vendorsQuery = useTeamVendorsQuery()
  const branchesQuery = useAdminBranchesQuery(isAdmin)

  const setFeature = useSetAppFeatureMutation()
  const setBranchDiscountAuth = useSetBranchDiscountAuthMutation()
  const setVendorChangeDate = useSetVendorChangeDateMutation()

  // Clave del interruptor que se está guardando para deshabilitar solo ese switch.
  const [savingKey, setSavingKey] = useState<string | null>(null)

  const features = featuresQuery.data ?? []
  const authBranches = new Set(discountBranchesQuery.data ?? [])
  const vendors = vendorsQuery.data ?? []

  const ownBranch = profile?.branchName?.trim() ?? ''
  const visibleBranches = isAdmin
    ? (branchesQuery.data ?? []).filter((b) => b.active).map((b) => b.name)
    : ownBranch
      ? [ownBranch]
      : []

  const runToggle = async (key: string, action: () => Promise<void>) => {
    setSavingKey(key)
    try {
      await action()
    } catch (err) {
      toast.error('No se pudo guardar', { description: getErrorMessage(err) })
    } finally {
      setSavingKey(null)
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* 1. Funciones generales (solo admin+) */}
      {isAdmin && (
        <section className="space-y-3">
          <h2 className="text-base font-semibold text-foreground">Funciones generales</h2>

          {featuresQuery.isError && (
            <div
              role="alert"
              className="rounded-lg border border-destructive/40 bg-destructive/10 p-3.5 text-sm text-destructive"
            >
              {getErrorMessage(featuresQuery.error)}
            </div>
          )}

          {featuresQuery.isPending ? (
            <SectionSkeletons />
          ) : features.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center gap-2 py-8 text-center">
                <SlidersHorizontal className="size-6 text-muted-foreground" />
                <p className="text-sm font-medium text-foreground">Sin funciones</p>
                <p className="text-xs text-muted-foreground">
                  Todavía no hay interruptores configurados.
                </p>
              </CardContent>
            </Card>
          ) : (
            <Card className="gap-0 overflow-hidden py-0">
              <div className="divide-y divide-border">
                {features.map((feature) => {
                  const label = feature.description || feature.key
                  const key = `f:${feature.key}`
                  return (
                    <div
                      key={feature.key}
                      className="flex items-center justify-between gap-4 px-5 py-4"
                    >
                      <span className="text-sm text-foreground">{label}</span>
                      <Switch
                        aria-label={label}
                        checked={feature.value}
                        disabled={savingKey === key}
                        onCheckedChange={(checked) => {
                          void runToggle(key, () =>
                            setFeature.mutateAsync({ key: feature.key, value: checked }),
                          )
                        }}
                      />
                    </div>
                  )
                })}
              </div>
            </Card>
          )}
        </section>
      )}

      {/* 2. Descuentos por sucursal */}
      <section className="space-y-3">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-foreground">Descuentos</h2>
          <p className="text-sm text-muted-foreground">
            Si está activado, un vendedor necesita el correo y la contraseña de un supervisor para
            dar un descuento. Si está apagado, el vendedor descuenta directo.
          </p>
        </div>

        {discountBranchesQuery.isError && (
          <div
            role="alert"
            className="rounded-lg border border-destructive/40 bg-destructive/10 p-3.5 text-sm text-destructive"
          >
            {getErrorMessage(discountBranchesQuery.error)}
          </div>
        )}

        {discountBranchesQuery.isPending || (isAdmin && branchesQuery.isPending) ? (
          <SectionSkeletons />
        ) : (
          <Card className="gap-0 overflow-hidden py-0">
            <div className="divide-y divide-border">
              {visibleBranches.map((branchName) => {
                const key = `b:${branchName}`
                const checked = authBranches.has(branchName)
                return (
                  <div
                    key={branchName}
                    className="flex items-center justify-between gap-4 px-5 py-4"
                  >
                    <p className="text-sm text-foreground">
                      <span>Pedir autorización de supervisor para descuentos</span>
                      <span className="text-muted-foreground"> · {branchName}</span>
                    </p>
                    <Switch
                      aria-label={`Pedir autorización de supervisor para descuentos en ${branchName}`}
                      checked={checked}
                      disabled={savingKey === key}
                      onCheckedChange={(next) => {
                        void runToggle(key, () =>
                          setBranchDiscountAuth.mutateAsync({ branchName, value: next }),
                        )
                      }}
                    />
                  </div>
                )
              })}
            </div>
          </Card>
        )}
      </section>

      {/* 3. Permisos de vendedores */}
      <section className="space-y-3">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-foreground">Permisos de vendedores</h2>
          <p className="text-sm text-muted-foreground">
            Quién puede cambiar la fecha de una venta en Historial de ventas.
          </p>
        </div>

        {vendorsQuery.isError && (
          <div
            role="alert"
            className="rounded-lg border border-destructive/40 bg-destructive/10 p-3.5 text-sm text-destructive"
          >
            {getErrorMessage(vendorsQuery.error)}
          </div>
        )}

        {vendorsQuery.isPending ? (
          <SectionSkeletons />
        ) : vendors.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center gap-2 py-8 text-center">
              <Users className="size-6 text-muted-foreground" />
              <p className="text-sm font-medium text-foreground">Sin vendedores</p>
              <p className="text-xs text-muted-foreground">No hay vendedores a tu cargo todavía.</p>
            </CardContent>
          </Card>
        ) : (
          <Card className="gap-0 overflow-hidden py-0">
            <div className="divide-y divide-border">
              {vendors.map((vendor) => {
                const key = `v:${vendor.id}`
                return (
                  <div
                    key={vendor.id}
                    className="flex items-center justify-between gap-4 px-5 py-4"
                  >
                    <p className="text-sm text-foreground">
                      <span>{vendor.name || 'Sin nombre'}</span>
                      {vendor.branchName && (
                        <span className="text-muted-foreground"> · {vendor.branchName}</span>
                      )}
                    </p>
                    <Switch
                      aria-label={`Permitir cambiar fecha a ${vendor.name}`}
                      checked={vendor.canChangeDate}
                      disabled={savingKey === key}
                      onCheckedChange={(next) => {
                        void runToggle(key, () =>
                          setVendorChangeDate.mutateAsync({ vendorId: vendor.id, value: next }),
                        )
                      }}
                    />
                  </div>
                )
              })}
            </div>
          </Card>
        )}
      </section>
    </div>
  )
}

export { FeaturesPage as Component }
