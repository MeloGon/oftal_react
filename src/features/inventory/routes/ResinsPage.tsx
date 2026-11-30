import { ComingSoonPage } from '@/components/shared/ComingSoonPage'

export function ResinsPage() {
  return (
    <ComingSoonPage
      title="Resinas"
      description="Inventario de resinas, precios y baja de productos."
      phase="Fase 10"
      minRole="admin"
    />
  )
}

export { ResinsPage as Component }
