import { ChevronDown, LogOut, Moon, Palette, PanelLeft, Store, Sun } from 'lucide-react'
import { Link } from 'react-router'
import { ROUTES } from '@/app/routes'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Separator } from '@/components/ui/separator'
import { ROLE_LABELS, type UserProfile } from '@/domain'
import { resolveTheme, useThemeStore } from '@/stores/theme-store'

interface TopbarProps {
  readonly title: string
  readonly description?: string
  readonly profile: UserProfile | null
  readonly canAccessAppearance?: boolean
  readonly isRouteLoading?: boolean
  readonly onToggleMenu: () => void
  readonly onLogout: () => void
}

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

// Barra superior fija de 64 px (`h-16`)
// (≈ `AppTopbar` en `oftal_web/lib/shared/layouts/dashboard/app_topbar.dart`).
export function Topbar({
  title,
  description,
  profile,
  canAccessAppearance = true,
  isRouteLoading = false,
  onToggleMenu,
  onLogout,
}: TopbarProps) {
  const mode = useThemeStore((state) => state.mode)
  const toggleLightDark = useThemeStore((state) => state.toggleLightDark)
  const isDark = resolveTheme(mode) === 'dark'

  const roleLabel = profile ? ROLE_LABELS[profile.role] : null

  return (
    <header className="relative flex h-16 shrink-0 items-center gap-3 border-b border-sidebar-border bg-card px-4 md:px-6">
      {/* Indicador sutil cuando se está descargando un chunk de ruta lazy */}
      {isRouteLoading && (
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-0.5 animate-pulse bg-primary"
        />
      )}

      {/* Botón de menú: colapsa en desktop ≥1280px o abre el Sheet en móvil/tablet */}
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        onClick={onToggleMenu}
        aria-label="Alternar menú de navegación"
      >
        <PanelLeft className="size-4" />
      </Button>

      {/* Título y descripción de la pantalla actual */}
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-base leading-tight font-semibold tracking-tight text-foreground md:text-lg">
          {title}
        </h1>
        {description && (
          <p className="hidden truncate text-xs text-muted-foreground md:block">{description}</p>
        )}
      </div>

      {/* Sucursal activa */}
      {profile?.branchName && (
        <div
          title={`Sucursal: ${profile.branchName}`}
          className="hidden h-9 items-center gap-2 rounded-md border border-border px-2.5 sm:flex"
        >
          <span className="flex size-5 items-center justify-center rounded-sm bg-sidebar-accent text-sidebar-accent-foreground">
            <Store className="size-3.5" />
          </span>
          <span className="max-w-36 truncate text-xs font-medium text-foreground">
            {profile.branchName}
          </span>
        </div>
      )}

      {/* Toggle rápido claro/oscuro */}
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={toggleLightDark}
        aria-label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
        title={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
      >
        {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
      </Button>

      <Separator orientation="vertical" className="h-6" />

      {/* Menú de usuario (perfil + apariencia + cerrar sesión) */}
      {profile && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              className="h-10 gap-2.5 px-1.5 lg:pr-2.5"
              aria-label="Menú de usuario"
            >
              <Avatar>
                <AvatarFallback className="bg-sidebar-accent text-xs font-semibold text-sidebar-accent-foreground">
                  {getInitials(profile.name) || 'U'}
                </AvatarFallback>
              </Avatar>
              <div className="hidden flex-col items-start text-left lg:flex">
                <span className="max-w-36 truncate text-xs leading-tight font-semibold text-foreground">
                  {profile.name}
                </span>
                {roleLabel && (
                  <span className="text-[11px] leading-tight text-muted-foreground">
                    {roleLabel}
                  </span>
                )}
              </div>
              <ChevronDown className="hidden size-4 text-muted-foreground lg:block" />
            </Button>
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-1">
                <p className="truncate text-sm font-semibold text-foreground">{profile.name}</p>
                <p className="truncate text-xs text-muted-foreground">{profile.email}</p>
                <p className="text-[11px] text-muted-foreground">
                  {roleLabel}
                  {profile.branchName ? ` · ${profile.branchName}` : ''}
                </p>
              </div>
            </DropdownMenuLabel>
            {canAccessAppearance && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuItem asChild>
                    <Link to={ROUTES.appearance}>
                      <Palette className="size-4" />
                      <span>Apariencia</span>
                    </Link>
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={onLogout}>
              <LogOut className="size-4" />
              <span>Cerrar sesión</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </header>
  )
}
