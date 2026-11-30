import { ComingSoonPage } from '@/components/shared/ComingSoonPage'

export function SalesHistoryPage() {
  return (
    <ComingSoonPage
      title="Historial de ventas"
      description="Listado con filtros por vendedor, detalle, abonos, cambio de fecha y anulación."
      phase="Fase 8"
      minRole="vendedor"
    />
  )
}

export { SalesHistoryPage as Component }
