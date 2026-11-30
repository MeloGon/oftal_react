import { useParams } from 'react-router'
import { ComingSoonPage } from '@/components/shared/ComingSoonPage'

export function PatientDetailPage() {
  // `useParams()` ≈ `state.pathParameters['id']` en go_router.
  const { id } = useParams()

  return (
    <ComingSoonPage
      title="Ficha del paciente"
      description="Datos personales, revisiones/recetas, ventas y pagos del paciente."
      phase="Fase 6"
      minRole="vendedor"
      detailLabel={id ? `id = ${id}` : undefined}
    />
  )
}

export { PatientDetailPage as Component }
