import { AlertTriangle } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

interface MissingConfigScreenProps {
  readonly issues: readonly string[]
}

// Pantalla equivalente al fallback de `AppEnviroment.isConfigured` en `main.dart`.
export function MissingConfigScreen({ issues }: MissingConfigScreenProps) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4 text-foreground">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <div className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="size-5 shrink-0" />
            <CardTitle>Falta configuración de entorno</CardTitle>
          </div>
          <CardDescription>
            No se encontraron las variables requeridas para conectar con el backend. Sin ellas la
            aplicación no se conecta a ninguna base de datos por seguridad.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <div className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-destructive">
            <ul className="list-disc space-y-1 pl-4">
              {issues.map((issue) => (
                <li key={issue}>{issue}</li>
              ))}
            </ul>
          </div>

          <div className="space-y-2 text-muted-foreground">
            <p className="font-medium text-foreground">Cómo configurarlo en local:</p>
            <ol className="list-decimal space-y-1 pl-5">
              <li>
                Copia <code className="rounded bg-muted px-1 py-0.5">.env.example</code> como{' '}
                <code className="rounded bg-muted px-1 py-0.5">.env.local</code> en la raíz de{' '}
                <code className="rounded bg-muted px-1 py-0.5">oftal_react</code>.
              </li>
              <li>
                Rellena <code className="rounded bg-muted px-1 py-0.5">VITE_SUPABASE_URL</code> y{' '}
                <code className="rounded bg-muted px-1 py-0.5">VITE_SUPABASE_PUBLISHABLE_KEY</code>{' '}
                con las credenciales de dev (nunca uses{' '}
                <code className="rounded bg-muted px-1 py-0.5">service_role</code>).
              </li>
              <li>
                Reinicia <code className="rounded bg-muted px-1 py-0.5">pnpm dev</code>.
              </li>
            </ol>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
