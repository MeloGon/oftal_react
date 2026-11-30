import { Outlet } from 'react-router'
import { BrandMark } from '@/components/shared/BrandMark'

// Layout de autenticación (≈ `AuthLayout` en `oftal_web/lib/shared/layouts/auth/auth_layout.dart`).
// En escritorio (≥1024 px): panel de marca a la izquierda con motivo de lente y formulario (560 px)
// a la derecha. En pantallas angostas solo se muestra el formulario centrado.
// `<Outlet />` equivale al `child` que `ShellRoute` inyecta en Flutter.
export function AuthLayout() {
  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Panel de marca — visible solo en pantallas ≥ 1024px (`lg:flex`) */}
      <aside className="relative hidden flex-1 overflow-hidden bg-sidebar-accent lg:flex">
        {/* Motivo de lente concéntrico (≈ `_LensPainter` en Flutter), usando solo tokens CSS */}
        <svg
          aria-hidden="true"
          viewBox="0 0 600 600"
          className="pointer-events-none absolute top-1/2 -right-40 size-[720px] -translate-y-1/2"
        >
          <circle
            cx="300"
            cy="300"
            r="290"
            fill="none"
            className="stroke-primary/20"
            strokeWidth="1"
          />
          <circle
            cx="300"
            cy="300"
            r="230"
            fill="none"
            className="stroke-primary/25"
            strokeWidth="1"
          />
          <circle cx="300" cy="300" r="170" className="fill-primary/10" />
          <circle cx="300" cy="300" r="110" className="fill-primary/70" />
          <circle cx="300" cy="300" r="50" className="fill-primary" />
        </svg>

        <div className="relative z-10 flex w-full flex-col justify-between p-12">
          <div className="flex items-center gap-3">
            <BrandMark size="md" />
            <span className="text-xl font-bold tracking-tight text-foreground">Optinova</span>
          </div>

          <div className="max-w-md space-y-3">
            <h1 className="text-3xl leading-tight font-semibold tracking-tight text-sidebar-accent-foreground">
              Pacientes, graduaciones y ventas de tus ópticas, en un solo lugar.
            </h1>
            <p className="text-sm text-sidebar-accent-foreground/80">
              Gestión multi-sucursal para recetas, inventario, cobros y reportes.
            </p>
          </div>
        </div>
      </aside>

      {/* Columna del formulario: 560 px fijos en desktop, ancho completo en móvil/tablet */}
      <main className="flex w-full items-center justify-center bg-card p-6 lg:w-[560px] lg:shrink-0 lg:border-l lg:border-border lg:p-12">
        <div className="w-full max-w-sm">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
