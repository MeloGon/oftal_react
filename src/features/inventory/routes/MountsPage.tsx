import { ComingSoonPage } from '@/components/shared/ComingSoonPage'

export function MountsPage() {
  return (
    <ComingSoonPage
      title="Armazones"
      description="Inventario de armazones, stock y baja de productos."
      phase="Fase 10"
      minRole="admin"
    />
  )
}

export { MountsPage as Component }
