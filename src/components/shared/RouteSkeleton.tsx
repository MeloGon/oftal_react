import { Skeleton } from '@/components/ui/skeleton'

// Skeleton que se muestra mientras carga el chunk JS de una ruta lazy (code-splitting).
export function RouteSkeleton() {
  return (
    <div aria-busy="true" aria-label="Cargando pantalla" className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Skeleton className="h-28 rounded-lg" />
        <Skeleton className="h-28 rounded-lg" />
        <Skeleton className="h-28 rounded-lg" />
        <Skeleton className="h-28 rounded-lg" />
      </div>
      <Skeleton className="h-64 rounded-lg" />
    </div>
  )
}
