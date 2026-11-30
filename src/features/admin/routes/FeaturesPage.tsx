import { ComingSoonPage } from '@/components/shared/ComingSoonPage'

export function FeaturesPage() {
  return (
    <ComingSoonPage
      title="Funcionalidades"
      description="Configuración de la sucursal y permisos de vendedores."
      phase="Fase 12"
      minRole="supervisor"
    />
  )
}

export { FeaturesPage as Component }
