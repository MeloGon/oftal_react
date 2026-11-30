import { ComingSoonPage } from '@/components/shared/ComingSoonPage'

export function SellPage() {
  return (
    <ComingSoonPage
      title="Nueva venta"
      description="Wizard de 3 pasos: paciente, productos y cobro con recibo PDF."
      phase="Fase 7"
      minRole="vendedor"
    />
  )
}

export { SellPage as Component }
