import { ComingSoonPage } from '@/components/shared/ComingSoonPage'

export function PaymentsReportPage() {
  return (
    <ComingSoonPage
      title="Ingresos y egresos"
      description="Reporte consolidado de pagos recibidos y gastos por periodo."
      phase="Fase 11"
      minRole="supervisor"
    />
  )
}

export { PaymentsReportPage as Component }
