import { Loader2 } from 'lucide-react'
import { BrandMark } from './BrandMark'

// Pantalla de carga inicial mientras se verifica la sesión (≈ `SplashLayout` en Flutter).
export function SplashScreen() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background text-foreground"
    >
      <BrandMark size="md" />
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin text-primary" />
        <span>Cargando...</span>
      </div>
    </div>
  )
}
