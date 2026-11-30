import { ComingSoonPage } from '@/components/shared/ComingSoonPage'

export function AppearancePage() {
  return (
    <ComingSoonPage
      title="Apariencia"
      description="Selector de modo claro, oscuro o según el sistema."
      phase="Fase 4"
      minRole="vendedor"
    />
  )
}

export { AppearancePage as Component }
