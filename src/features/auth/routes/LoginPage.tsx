import { Lock } from 'lucide-react'
import { BrandMark } from '@/components/shared/BrandMark'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

// Vista de inicio de sesión dentro de `AuthLayout` (≈ `LoginView` en Flutter).
// El formulario real con react-hook-form + zod y errores de Supabase traducidos se construye en Fase 4.
export function LoginPage() {
  return (
    <div className="space-y-6">
      {/* Cabecera visible en móvil/tablet donde el panel de marca lateral se oculta */}
      <div className="flex items-center gap-2.5 lg:hidden">
        <BrandMark size="sm" />
        <span className="text-lg font-bold tracking-tight text-foreground">Optinova</span>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-xl">
              <Lock className="size-4 text-primary" />
              Iniciar sesión
            </CardTitle>
            <Badge variant="outline">Fase 4</Badge>
          </div>
          <CardDescription>
            Ingresa con tu cuenta de Optinova para acceder a tu sucursal.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          El formulario de acceso con <code>react-hook-form</code> + <code>zod</code> y el manejo de
          errores de autenticación se implementarán en la Fase 4.
        </CardContent>
      </Card>
    </div>
  )
}

export { LoginPage as Component }
