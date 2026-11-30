import { ComingSoonPage } from '@/components/shared/ComingSoonPage'

export function AuditLogsPage() {
  return (
    <ComingSoonPage
      title="Auditoría"
      description="Historial de cambios en ventas, pagos y catálogo con estadísticas."
      phase="Fase 12"
      minRole="admin"
    />
  )
}

export { AuditLogsPage as Component }
