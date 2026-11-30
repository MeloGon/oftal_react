import { useParams } from 'react-router'
import { ComingSoonPage } from '@/components/shared/ComingSoonPage'

export function SellerSalesPage() {
  // `useParams()` ≈ `state.pathParameters['name']` en go_router.
  const { name } = useParams()

  return (
    <ComingSoonPage
      title="Ventas del vendedor"
      description="Detalle de ventas realizadas por el vendedor en el mes elegido."
      phase="Fase 11"
      minRole="admin"
      detailLabel={name ? `name = ${decodeURIComponent(name)}` : undefined}
    />
  )
}

export { SellerSalesPage as Component }
