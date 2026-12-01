import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

// Skeleton inicial del Dashboard (≈ `_Loading` en `dashboard_view.dart`).
export function DashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Cargando resumen del dashboard" className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Card key={index} className="gap-0 py-0">
            <CardContent className="space-y-3 p-5">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-7 w-36" />
              <Skeleton className="h-3 w-24" />
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardContent className="space-y-4 pt-6">
          <Skeleton className="h-4 w-56" />
          <Skeleton className="h-56 w-full" />
        </CardContent>
      </Card>
    </div>
  )
}
