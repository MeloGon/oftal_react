import { PanelLeft, PanelLeftClose, X } from 'lucide-react'
import { NavLink, useLocation } from 'react-router'
import { BrandMark } from '@/components/shared/BrandMark'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import { isNavItemActive, type NavItem, type NavSection } from './dashboard-nav'

interface SidebarProps {
  readonly sections: readonly NavSection[]
  readonly collapsed?: boolean
  /** `true` cuando se renderiza dentro del Sheet móvil/tablet. */
  readonly overlay?: boolean
  readonly onToggle: () => void
  readonly onNavigate?: () => void
}

// Navegación principal lateral: 256 px (`w-64`) expandida o 64 px (`w-16`) solo íconos
// (≈ `AppSidebar` en `oftal_web/lib/shared/layouts/dashboard/app_sidebar.dart`).
export function Sidebar({
  sections,
  collapsed = false,
  overlay = false,
  onToggle,
  onNavigate,
}: SidebarProps) {
  const { pathname } = useLocation()
  const isCollapsed = collapsed && !overlay

  const toggleIcon = overlay ? (
    <X className="size-4 shrink-0" />
  ) : isCollapsed ? (
    <PanelLeft className="size-4 shrink-0" />
  ) : (
    <PanelLeftClose className="size-4 shrink-0" />
  )

  const toggleLabel = overlay ? 'Cerrar menú' : isCollapsed ? 'Expandir menú' : 'Colapsar menú'

  return (
    <aside
      aria-label="Barra lateral"
      className={cn(
        'flex h-full shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-200 ease-out',
        isCollapsed ? 'w-16' : 'w-64',
        overlay && 'w-full border-r-0',
      )}
    >
      {/* Cabecera de marca (64 px, alineada con el Topbar) */}
      <div
        className={cn(
          'flex h-16 shrink-0 items-center border-b border-sidebar-border',
          isCollapsed ? 'justify-center px-0' : 'gap-2.5 px-4',
        )}
      >
        <BrandMark size="sm" />
        {!isCollapsed && (
          <span className="truncate text-base font-bold tracking-tight text-foreground">
            Optinova
          </span>
        )}
      </div>

      {/* Lista scrollable de secciones e ítems */}
      <nav aria-label="Navegación principal" className="flex-1 overflow-y-auto px-2.5 py-3">
        {sections.map((section, sectionIndex) => (
          <div key={section.title} className={cn(sectionIndex > 0 && 'mt-3')}>
            {isCollapsed ? (
              sectionIndex > 0 && <Separator className="my-2.5 bg-sidebar-border" />
            ) : (
              <p className="mb-1.5 px-2.5 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                {section.title}
              </p>
            )}

            <ul className="space-y-0.5">
              {section.items.map((item) => (
                <li key={item.path}>
                  <SidebarLink
                    item={item}
                    active={isNavItemActive(item, pathname)}
                    collapsed={isCollapsed}
                    onNavigate={onNavigate}
                  />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      {/* Pie con botón para colapsar / expandir / cerrar */}
      <div className="shrink-0 border-t border-sidebar-border p-2.5">
        {isCollapsed ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="w-full text-muted-foreground hover:text-foreground"
                onClick={onToggle}
                aria-label={toggleLabel}
              >
                {toggleIcon}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right">{toggleLabel}</TooltipContent>
          </Tooltip>
        ) : (
          <Button
            type="button"
            variant="ghost"
            className="w-full justify-start gap-2.5 px-2.5 font-medium text-sidebar-foreground hover:text-foreground"
            onClick={onToggle}
          >
            {toggleIcon}
            <span className="truncate">{toggleLabel}</span>
          </Button>
        )}
      </div>
    </aside>
  )
}

interface SidebarLinkProps {
  readonly item: NavItem
  readonly active: boolean
  readonly collapsed: boolean
  readonly onNavigate?: () => void
}

function SidebarLink({ item, active, collapsed, onNavigate }: SidebarLinkProps) {
  const Icon = item.icon

  // `NavLink` genera un `<a>` nativo con navegación SPA (sin recargar la página)
  // y añade `aria-current="page"` automáticamente (≈ `context.go(item.path)` en go_router).
  const link = (
    <NavLink
      to={item.path}
      end={item.exact}
      onClick={onNavigate}
      aria-label={collapsed ? item.label : undefined}
      className={cn(
        'relative flex h-9 items-center rounded-md text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring',
        collapsed ? 'justify-center px-0' : 'gap-2.5 px-2.5',
        active
          ? 'bg-sidebar-accent font-semibold text-sidebar-accent-foreground'
          : 'font-medium text-sidebar-foreground hover:bg-accent/60 hover:text-foreground',
      )}
    >
      {/* Indicador lateral de 3 px del ítem activo (igual que `AppSidebar` en Flutter) */}
      {active && (
        <span
          aria-hidden="true"
          className="absolute top-1.5 bottom-1.5 -left-2.5 w-[3px] rounded-r-full bg-sidebar-primary"
        />
      )}
      <Icon
        className={cn(
          'size-[18px] shrink-0',
          active ? 'text-sidebar-accent-foreground' : 'text-muted-foreground',
        )}
      />
      {!collapsed && <span className="truncate">{item.label}</span>}
    </NavLink>
  )

  if (!collapsed) {
    return link
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      <TooltipContent side="right">{item.label}</TooltipContent>
    </Tooltip>
  )
}
