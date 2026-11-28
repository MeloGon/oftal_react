import { useEffect, useState } from 'react'
import {
  Bell,
  ChevronDown,
  Eye,
  LogOut,
  Moon,
  Plus,
  Settings,
  Sun,
  Trash2,
  User,
} from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Toaster } from '@/components/ui/sonner'

interface SwatchItem {
  label: string
  className: string
}

const TOKEN_SWATCHES: readonly SwatchItem[] = [
  { label: 'Primary', className: 'bg-primary text-primary-foreground' },
  { label: 'Secondary', className: 'bg-secondary text-secondary-foreground' },
  { label: 'Muted', className: 'bg-muted text-muted-foreground' },
  { label: 'Destructive', className: 'bg-destructive text-destructive-foreground' },
  { label: 'Success', className: 'bg-success text-success-foreground' },
  { label: 'Warning', className: 'bg-warning text-warning-foreground' },
  {
    label: 'Sidebar',
    className: 'bg-sidebar text-sidebar-foreground border border-sidebar-border',
  },
]

const CHART_SWATCHES: readonly SwatchItem[] = [
  { label: 'Chart 1', className: 'bg-chart-1' },
  { label: 'Chart 2', className: 'bg-chart-2' },
  { label: 'Chart 3', className: 'bg-chart-3' },
  { label: 'Chart 4', className: 'bg-chart-4' },
  { label: 'Chart 5', className: 'bg-chart-5' },
]

// Componente función ≈ StatelessWidget; al agregar useState/useEffect pasa a equivaler a StatefulWidget.
export default function App() {
  // useState ≈ campo de estado + setState() en Flutter. Cambiarlo vuelve a ejecutar esta función (re-render).
  const [isDark, setIsDark] = useState(false)
  const [patientName, setPatientName] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)

  // useEffect con [isDark] ≈ didUpdateWidget (se ejecuta al montar y cada vez que cambia `isDark`).
  // En shadcn/Tailwind, el modo oscuro funciona poniendo/quitando la clase `.dark` en <html>.
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark)
  }, [isDark])

  // Manejador de envío de formulario (preventDefault evita que el navegador recargue la página).
  const handleDemoSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmed = patientName.trim()
    if (!trimmed) {
      toast.warning('Ingresa un nombre de paciente para probar el formulario.')
      return
    }
    toast.success(`Paciente "${trimmed}" listo para registrar`, {
      description: 'Toast de prueba usando Sonner con tokens del tema.',
    })
    setPatientName('')
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Toaster ≈ ScaffoldMessenger / overlay de notificaciones en Flutter */}
      <Toaster theme={isDark ? 'dark' : 'light'} richColors position="top-right" />

      {/* Barra superior de prueba */}
      <header className="sticky top-0 z-10 border-b border-border bg-card/80 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <Eye className="size-4" />
            </div>
            <div>
              <h1 className="text-sm leading-tight font-semibold">Optinova — Prueba de Fase 1</h1>
              <p className="text-xs text-muted-foreground">
                Vite + React + TS · Tailwind v4 · shadcn/ui (Radix) · Geist
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Toggle claro/oscuro (en Fase 4 pasará a Zustand + persist) */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsDark((prev) => !prev)}
              aria-label="Cambiar tema claro u oscuro"
            >
              {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
              <span>{isDark ? 'Modo claro' : 'Modo oscuro'}</span>
            </Button>

            {/* DropdownMenu ≈ PopupMenuButton / ShadPopover en Flutter */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="secondary" size="sm">
                  <User className="size-4" />
                  <span>Menú</span>
                  <ChevronDown className="size-3.5 opacity-70" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuLabel>Cuenta demo</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuItem
                    onSelect={() => toast.info('Abriendo configuración de ejemplo')}
                  >
                    <Settings className="size-4" />
                    <span>Configuración</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => toast('Sin notificaciones nuevas')}>
                    <Bell className="size-4" />
                    <span>Notificaciones</span>
                  </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  onSelect={() => toast.error('Acción destructiva de ejemplo')}
                >
                  <LogOut className="size-4" />
                  <span>Cerrar sesión</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        {/* Resumen de tokens de DsColors */}
        <Card>
          <CardHeader>
            <CardTitle>Tokens del tema (DsColors → CSS variables)</CardTitle>
            <CardDescription>
              Comparativa visual en {isDark ? 'modo oscuro' : 'modo claro'} con tipografía Geist y
              radio base de 8 px.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
              {TOKEN_SWATCHES.map((swatch) => (
                // `key` en listas ≈ `ValueKey` de Flutter: identifica cada ítem entre re-renders.
                <div
                  key={swatch.label}
                  className={`flex h-16 items-end rounded-md p-2.5 text-xs font-medium ${swatch.className}`}
                >
                  {swatch.label}
                </div>
              ))}
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-medium text-muted-foreground">Paleta de gráficas</p>
              <div className="grid grid-cols-5 gap-2">
                {CHART_SWATCHES.map((chart) => (
                  <div key={chart.label} className="space-y-1">
                    <div className={`h-6 rounded-sm ${chart.className}`} />
                    <p className="text-xs text-muted-foreground">{chart.label}</p>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Botones, badges y diálogo */}
          <Card>
            <CardHeader>
              <CardTitle>Botones, Badges y Diálogo</CardTitle>
              <CardDescription>Componentes base de shadcn/ui sin estilos a medida.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground">Variantes de botón</p>
                <div className="flex flex-wrap gap-2">
                  <Button>
                    <Plus className="size-4" />
                    Primario
                  </Button>
                  <Button variant="secondary">Secundario</Button>
                  <Button variant="outline">Outline</Button>
                  <Button variant="ghost">Ghost</Button>
                  <Button variant="destructive">
                    <Trash2 className="size-4" />
                    Eliminar
                  </Button>
                  <Button variant="link">Enlace</Button>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground">
                  Badges estándar + estados (success / warning)
                </p>
                <div className="flex flex-wrap gap-2">
                  <Badge>Activo</Badge>
                  <Badge variant="secondary">Borrador</Badge>
                  <Badge variant="outline">Pendiente</Badge>
                  <Badge variant="destructive">Anulado</Badge>
                  <Badge className="bg-success/15 text-success">Pagado</Badge>
                  <Badge className="bg-warning/20 text-warning-foreground dark:text-warning">
                    Abono parcial
                  </Badge>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground">
                  Dialog y notificaciones Sonner
                </p>
                <div className="flex flex-wrap gap-2">
                  {/* Dialog controlado por estado ≈ showDialog() en Flutter */}
                  <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                    <DialogTrigger asChild>
                      <Button variant="outline">Abrir diálogo</Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Confirmar acción de ejemplo</DialogTitle>
                        <DialogDescription>
                          Este diálogo usa Radix UI por debajo (maneja foco, Escape y accesibilidad
                          automáticamente).
                        </DialogDescription>
                      </DialogHeader>
                      <DialogFooter>
                        <DialogClose asChild>
                          <Button variant="outline">Cancelar</Button>
                        </DialogClose>
                        <Button
                          onClick={() => {
                            setDialogOpen(false)
                            toast.success('Acción confirmada desde el diálogo')
                          }}
                        >
                          Confirmar
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>

                  <Button
                    variant="secondary"
                    onClick={() =>
                      toast.success('Venta registrada', {
                        description: 'Recibo #1042 listo para imprimir.',
                      })
                    }
                  >
                    Probar toast
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Tarjeta de formulario controlada */}
          <Card>
            <CardHeader>
              <CardTitle>Inputs y formulario básico</CardTitle>
              <CardDescription>
                En Fase 4+ los formularios reales usarán react-hook-form + zod.
              </CardDescription>
            </CardHeader>
            <form onSubmit={handleDemoSubmit}>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="demo-patient">Nombre del paciente</Label>
                  {/* Input controlado (value + onChange) ≈ TextEditingController en Flutter */}
                  <Input
                    id="demo-patient"
                    placeholder="Ej. María Fernanda López"
                    value={patientName}
                    onChange={(event) => setPatientName(event.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="demo-branch">Sucursal (solo lectura)</Label>
                  <Input id="demo-branch" value="Sucursal Matriz" readOnly />
                </div>
              </CardContent>
              <CardFooter className="mt-4 justify-end gap-2">
                <Button type="button" variant="ghost" onClick={() => setPatientName('')}>
                  Limpiar
                </Button>
                <Button type="submit">Probar envío</Button>
              </CardFooter>
            </form>
          </Card>
        </div>
      </main>
    </div>
  )
}
