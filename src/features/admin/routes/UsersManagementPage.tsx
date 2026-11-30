import { ComingSoonPage } from '@/components/shared/ComingSoonPage'

export function UsersManagementPage() {
  return (
    <ComingSoonPage
      title="Usuarios"
      description="Alta, edición, desactivación y restablecimiento de contraseñas de usuarios."
      phase="Fase 12"
      minRole="megadmin"
    />
  )
}

export { UsersManagementPage as Component }
