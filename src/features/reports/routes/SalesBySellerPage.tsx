import { ComingSoonPage } from '@/components/shared/ComingSoonPage'

export function SalesBySellerPage() {
  return (
    <ComingSoonPage
      title="Ventas por vendedor"
      description="Resumen mensual de ventas agrupadas por vendedor."
      phase="Fase 11"
      minRole="admin"
    />
  )
}

export { SalesBySellerPage as Component }
