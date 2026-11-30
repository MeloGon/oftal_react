import { Construction } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ROLE_LABELS, type UserRole } from '@/domain'

interface ComingSoonPageProps {
  readonly title: string
  readonly description: string
  readonly phase: string
  readonly minRole: UserRole
  readonly detailLabel?: string
}

// Pantalla marcador de posición para las rutas ya conectadas al router en Fase 3
// que se implementarán en Fases 4–12. Cada una vive en su propio módulo lazy para
// verificar desde ya el code-splitting por ruta en el build de Vite.
export function ComingSoonPage({
  title,
  description,
  phase,
  minRole,
  detailLabel,
}: ComingSoonPageProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Construction className="size-4 text-muted-foreground" />
            <CardTitle>{title}</CardTitle>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="secondary">Rol mínimo: {ROLE_LABELS[minRole]}</Badge>
            <Badge variant="outline">{phase}</Badge>
          </div>
        </div>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2 text-sm text-muted-foreground">
        {detailLabel && (
          <p className="font-medium text-foreground">Parámetro de ruta: {detailLabel}</p>
        )}
        <p>
          Esta ruta ya está registrada con code-splitting (<code>lazy</code>) y protegida por los
          guards de sesión y rol. Su vista completa se construirá en la {phase.toLowerCase()}.
        </p>
      </CardContent>
    </Card>
  )
}
