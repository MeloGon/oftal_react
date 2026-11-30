import { ComingSoonPage } from '@/components/shared/ComingSoonPage'

export function DashboardPage() {
  return (
    <ComingSoonPage
      title="Dashboard"
      description="Resumen de ventas, pacientes y actividad reciente de tu sucursal."
      phase="Fase 5"
      minRole="vendedor"
    />
  )
}

export { DashboardPage as Component }
