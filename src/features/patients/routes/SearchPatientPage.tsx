import { ComingSoonPage } from '@/components/shared/ComingSoonPage'

export function SearchPatientPage() {
  return (
    <ComingSoonPage
      title="Buscar paciente"
      description="Búsqueda con debounce, paginación y pacientes archivados."
      phase="Fase 6"
      minRole="vendedor"
    />
  )
}

export { SearchPatientPage as Component }
