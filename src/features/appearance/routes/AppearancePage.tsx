import { Check, Monitor, Moon, Sun, type LucideIcon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { resolveTheme, useThemeStore, type ThemeMode } from '@/stores/theme-store'

interface ThemeOption {
  readonly value: ThemeMode
  readonly label: string
  readonly description: string
  readonly icon: LucideIcon
}

const THEME_OPTIONS: readonly ThemeOption[] = [
  {
    value: 'light',
    label: 'Claro',
    description: 'Fondo luminoso, ideal para consultorios con buena iluminación.',
    icon: Sun,
  },
  {
    value: 'dark',
    label: 'Oscuro',
    description: 'Menor brillo en pantalla, más cómodo en ambientes tenues.',
    icon: Moon,
  },
  {
    value: 'system',
    label: 'Sistema',
    description: 'Sigue automáticamente la preferencia de tu dispositivo.',
    icon: Monitor,
  },
]

const SAMPLE_SALES = [
  { id: 'V-000851', total: 'S/. 1,250.00' },
  { id: 'V-000852', total: 'S/. 840.00' },
  { id: 'V-000853', total: 'S/. 2,780.50' },
] as const

// Pantalla de Apariencia (≈ `AppearanceView` en Flutter, simplificada a tema claro/oscuro/sistema
// según decisión de diseño del proyecto).
export function AppearancePage() {
  // Selectores individuales en Zustand ≈ `ref.watch(provider.select(...))` en Riverpod.
  const mode = useThemeStore((state) => state.mode)
  const setMode = useThemeStore((state) => state.setMode)
  const resolved = resolveTheme(mode)

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Selector principal de tema */}
      <Card>
        <CardHeader>
          <CardTitle>Tema de la interfaz</CardTitle>
          <CardDescription>
            Elige cómo se ve Optinova en este navegador. Tu preferencia se guarda automáticamente.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div role="radiogroup" aria-label="Modo de tema" className="grid gap-3 sm:grid-cols-3">
            {THEME_OPTIONS.map((option) => {
              const Icon = option.icon
              const selected = mode === option.value

              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setMode(option.value)}
                  className={cn(
                    'flex cursor-pointer flex-col items-start gap-2 rounded-lg border p-4 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    selected
                      ? 'border-primary bg-sidebar-accent/70 text-foreground'
                      : 'border-border bg-card text-foreground hover:bg-accent/50',
                  )}
                >
                  <div className="flex w-full items-center justify-between">
                    <span
                      className={cn(
                        'flex size-8 items-center justify-center rounded-md',
                        selected
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted text-muted-foreground',
                      )}
                    >
                      <Icon className="size-4" />
                    </span>
                    {selected && (
                      <span className="flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                        <Check className="size-3" />
                      </span>
                    )}
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold">{option.label}</p>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {option.description}
                    </p>
                  </div>
                </button>
              )
            })}
          </div>

          <p className="text-xs text-muted-foreground">
            Tema activo ahora:{' '}
            <span className="font-medium text-foreground">
              {resolved === 'dark' ? 'Oscuro' : 'Claro'}
            </span>
            {mode === 'system' ? ' (detectado del sistema operativo)' : ''}.
          </p>
        </CardContent>
      </Card>

      {/* Vista previa rápida (≈ sección "Muestras" de `appearance_view.dart`) */}
      <Card>
        <CardHeader>
          <CardTitle>Vista previa</CardTitle>
          <CardDescription>
            Revisa cómo lucen botones, etiquetas, montos y listas con el tema seleccionado.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button">Registrar venta</Button>
            <Button type="button" variant="secondary">
              Cancelar
            </Button>
            <Input
              aria-label="Campo de muestra"
              placeholder="Busca por nombre o DNI"
              className="w-56"
              readOnly
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <Badge className="bg-success/15 text-success">Pagado</Badge>
            <Badge className="bg-warning/20 text-warning-foreground dark:text-warning">
              Con saldo
            </Badge>
            <Badge variant="outline">Pendiente</Badge>
            <Badge variant="destructive">Anulado</Badge>
            <Badge>Seleccionado</Badge>
          </div>

          <div className="flex flex-wrap items-baseline gap-6">
            <span className="text-2xl font-bold tracking-tight tabular-nums">S/. 4,870.50</span>
            <span className="text-sm font-medium text-destructive tabular-nums">−S/. 124.00</span>
            <div className="flex items-center gap-3 font-mono text-sm font-semibold">
              <span>-1.25</span>
              <span>+0.50</span>
              <span>180°</span>
            </div>
          </div>

          <div className="divide-y divide-border overflow-hidden rounded-md border border-border">
            {SAMPLE_SALES.map((sale) => (
              <div key={sale.id} className="flex items-center justify-between px-4 py-2.5 text-sm">
                <span className="font-mono text-xs text-muted-foreground">{sale.id}</span>
                <span className="font-medium tabular-nums">{sale.total}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export { AppearancePage as Component }
