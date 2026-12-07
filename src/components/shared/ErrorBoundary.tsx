import { Component, type ErrorInfo, type ReactNode } from 'react'
import { AlertTriangle, Home, RotateCcw } from 'lucide-react'
import { isRouteErrorResponse, Link, useRouteError } from 'react-router'
import { ROUTES } from '@/app/routes'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

interface ErrorFallbackViewProps {
  readonly title: string
  readonly description: string
  readonly details?: string
  readonly onRetry: () => void
  readonly homeLink?: boolean
}

function ErrorFallbackView({
  title,
  description,
  details,
  onRetry,
  homeLink = false,
}: ErrorFallbackViewProps) {
  return (
    <div
      role="alert"
      className="flex min-h-screen items-center justify-center bg-background p-6 text-foreground"
    >
      <Card className="w-full max-w-md text-center">
        <CardHeader className="items-center">
          <div className="mb-2 flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <AlertTriangle className="size-6" aria-hidden="true" />
          </div>
          <CardTitle className="text-xl">{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {details && (
            <p className="rounded-md border border-border bg-muted/50 px-3 py-2 font-mono text-xs break-words text-muted-foreground">
              {details}
            </p>
          )}
          <div className="flex flex-wrap justify-center gap-2">
            <Button type="button" onClick={onRetry}>
              <RotateCcw className="size-4" aria-hidden="true" />
              Reintentar
            </Button>
            {homeLink ? (
              <Button variant="outline" asChild>
                <Link to={ROUTES.dashboard}>
                  <Home className="size-4" aria-hidden="true" />
                  Ir al inicio
                </Link>
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  window.location.assign(ROUTES.dashboard)
                }}
              >
                <Home className="size-4" aria-hidden="true" />
                Ir al inicio
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

interface AppErrorBoundaryProps {
  readonly children: ReactNode
}

interface AppErrorBoundaryState {
  readonly error: Error | null
}

// Límite de error global de React (≈ `ErrorWidget.builder` en Flutter).
// En React los Error Boundaries siguen siendo el único caso donde se usa una clase, porque
// aún no existe un hook equivalente a `getDerivedStateFromError` / `componentDidCatch`.
export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  override state: AppErrorBoundaryState = { error: null }

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return { error }
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[AppErrorBoundary]', error, info.componentStack)
  }

  private readonly handleReset = () => {
    this.setState({ error: null })
  }

  override render() {
    if (this.state.error) {
      return (
        <ErrorFallbackView
          title="Ocurrió un error inesperado"
          description="La aplicación encontró un problema al mostrar esta vista. Puedes reintentar o volver al inicio."
          details={this.state.error.message || undefined}
          onRetry={this.handleReset}
        />
      )
    }
    return this.props.children
  }
}

// Fallback de ruta para React Router (`errorElement` ≈ `errorBuilder` en go_router).
// Captura errores en rutas lazy (p. ej. si se despliega una versión nueva y falla un chunk)
// o excepciones lanzadas durante el render de cualquier pantalla.
export function RouteErrorFallback() {
  const error = useRouteError()

  let title = 'No pudimos cargar esta pantalla'
  let description =
    'Ocurrió un error inesperado al abrir esta vista. Recarga la página o vuelve al inicio.'
  let details: string | undefined

  if (isRouteErrorResponse(error)) {
    title = `Error ${error.status}`
    description = error.statusText || description
  } else if (error instanceof Error) {
    const isChunkError =
      error.message.includes('Failed to fetch dynamically imported module') ||
      error.message.includes('Importing a module script failed')
    if (isChunkError) {
      title = 'Nueva versión disponible'
      description =
        'Se publicó una actualización de la aplicación. Recarga la página para obtener los archivos más recientes.'
    } else {
      details = error.message
    }
  }

  return (
    <ErrorFallbackView
      title={title}
      description={description}
      details={details}
      homeLink
      onRetry={() => {
        window.location.reload()
      }}
    />
  )
}
