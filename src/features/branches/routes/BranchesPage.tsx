import { BranchesPreviewCard } from '../components/BranchesPreviewCard'

// Ruta `/dashboard/settings/branches` (rol mínimo: admin).
// Reutiliza la tarjeta de referencia creada en Fase 2; en Fase 12 se amplía con edición y cierre.
export function BranchesPage() {
  return (
    <div className="space-y-4">
      <BranchesPreviewCard />
    </div>
  )
}

export { BranchesPage as Component }
