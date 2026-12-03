import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { RepositoriesProvider } from '@/app/RepositoriesProvider'
import { appRoutes } from '@/app/router'
import { ROUTES } from '@/app/routes'
import { TooltipProvider } from '@/components/ui/tooltip'
import type { AuthSession, UserProfile, UserRole } from '@/domain'
import { useAuthStore } from '@/stores/auth-store'
import { useThemeStore } from '@/stores/theme-store'
import { useUiStore } from '@/stores/ui-store'
import { createFakeRepositories } from '@/test/fake-repositories'

function makeSession(): AuthSession {
  return {
    accessToken: 'test-token',
    userId: 'user-1',
    email: 'ana@optinova.test',
    expiresAt: null,
  }
}

function makeProfile(role: UserRole): UserProfile {
  return {
    id: 'user-1',
    name: 'Ana Pérez',
    branchName: 'Sucursal Matriz',
    role,
    email: 'ana@optinova.test',
    canChangeDate: false,
  }
}

function mockViewport(width: number) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => {
    const minMatch = /\(min-width:\s*(\d+)px\)/.exec(query)
    const minWidth = minMatch?.[1] ? Number(minMatch[1]) : null
    const matches = minWidth !== null ? width >= minWidth : false

    return {
      matches,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }
  })
}

const stubRepositories = createFakeRepositories({
  patients: {
    ...createFakeRepositories().patients,
    async getById(id) {
      return {
        archived: false,
        patient: {
          id,
          name: `PACIENTE ${id}`,
          branch: 'Sucursal Matriz',
          registerDate: '2026-11-30',
          birthDate: '',
          phone: '999111222',
          secondaryPhone: '',
          observations: '',
          gender: '',
        },
      }
    },
  },
})

function renderAtRoute(initialPath: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const router = createMemoryRouter(appRoutes, {
    initialEntries: [initialPath],
  })

  render(
    <RepositoriesProvider value={stubRepositories}>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <RouterProvider router={router} />
        </TooltipProvider>
      </QueryClientProvider>
    </RepositoriesProvider>,
  )

  return { router, queryClient }
}

const originalSignOut = useAuthStore.getState().signOut

beforeEach(() => {
  mockViewport(1440)
  document.documentElement.classList.remove('dark')
  useThemeStore.setState({ mode: 'light' })
  useUiStore.setState({ sidebarCollapsed: false })
  useAuthStore.setState({
    status: 'unauthenticated',
    session: null,
    profile: null,
    error: null,
    signOut: originalSignOut,
  })
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('router, guards y DashboardLayout', () => {
  it('muestra SplashScreen en `/` mientras la sesión está en checking', () => {
    useAuthStore.setState({ status: 'checking', session: null, profile: null })
    renderAtRoute(ROUTES.splash)
    expect(screen.getByText('Cargando...')).toBeInTheDocument()
  })

  it('redirige `/` y `/dashboard/expenses` a `/auth/login` si no hay sesión', async () => {
    const { router } = renderAtRoute(ROUTES.expenses)

    await waitFor(
      () => {
        expect(router.state.location.pathname).toBe(ROUTES.login)
      },
      { timeout: 5000 },
    )
    expect(await screen.findByRole('heading', { name: 'Inicia sesión' })).toBeInTheDocument()
  })

  it('redirige `/auth/login` a `/dashboard` si el usuario ya está autenticado', async () => {
    useAuthStore.setState({
      status: 'authenticated',
      session: makeSession(),
      profile: makeProfile('vendedor'),
    })

    const { router } = renderAtRoute(ROUTES.login)

    await waitFor(
      () => {
        expect(router.state.location.pathname).toBe(ROUTES.dashboard)
      },
      { timeout: 5000 },
    )
    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument()
  })

  it('redirige `/dashboard/settings` a `/dashboard`', async () => {
    useAuthStore.setState({
      status: 'authenticated',
      session: makeSession(),
      profile: makeProfile('admin'),
    })

    const { router } = renderAtRoute(ROUTES.settings)

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(ROUTES.dashboard)
    })
  })

  it('bloquea rutas por rol con RequireRole y permite acceso cuando el rol alcanza', async () => {
    useAuthStore.setState({
      status: 'authenticated',
      session: makeSession(),
      profile: makeProfile('vendedor'),
    })

    const { router: vendorRouter } = renderAtRoute(ROUTES.resins)
    await waitFor(() => {
      expect(vendorRouter.state.location.pathname).toBe(ROUTES.dashboard)
    })

    // Ahora probamos con megadmin entrando a gestión de usuarios
    useAuthStore.setState({
      status: 'authenticated',
      session: makeSession(),
      profile: makeProfile('megadmin'),
    })

    const { router: megadminRouter } = renderAtRoute(ROUTES.usersManagement)
    await waitFor(() => {
      expect(megadminRouter.state.location.pathname).toBe(ROUTES.usersManagement)
    })
    expect(await screen.findByRole('heading', { name: 'Usuarios' })).toBeInTheDocument()
  })

  it('renderiza rutas con parámetros dinámicos (`:id`) y página 404 para rutas desconocidas', async () => {
    useAuthStore.setState({
      status: 'authenticated',
      session: makeSession(),
      profile: makeProfile('vendedor'),
    })

    renderAtRoute(ROUTES.patientDetail('90071992547409931'))
    expect(await screen.findByText('PACIENTE 90071992547409931')).toBeInTheDocument()

    renderAtRoute('/ruta/que/no/existe')
    expect(screen.getByText('Página no encontrada')).toBeInTheDocument()
  })

  it('muestra solo las secciones permitidas en el sidebar, colapsa el menú y alterna el tema', async () => {
    useAuthStore.setState({
      status: 'authenticated',
      session: makeSession(),
      profile: makeProfile('vendedor'),
    })

    renderAtRoute(ROUTES.dashboard)

    await screen.findByRole('heading', { name: 'Dashboard' })

    // Vendedor ve Buscar paciente pero NO Resinas ni Usuarios
    expect(screen.getByRole('link', { name: 'Buscar paciente' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Resinas' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Usuarios' })).not.toBeInTheDocument()

    // Toggle de tema añade `.dark` a <html>
    const themeButton = screen.getByRole('button', { name: 'Cambiar a modo oscuro' })
    fireEvent.click(themeButton)
    expect(document.documentElement.classList.contains('dark')).toBe(true)

    // Colapsar menú en desktop ≥1280px actualiza el store de UI
    const collapseButton = screen.getByRole('button', { name: 'Colapsar menú' })
    fireEvent.click(collapseButton)
    expect(useUiStore.getState().sidebarCollapsed).toBe(true)
  })

  it('abre el sidebar como Sheet en móvil (<768 px) y navega cerrándolo', async () => {
    mockViewport(390)
    useAuthStore.setState({
      status: 'authenticated',
      session: makeSession(),
      profile: makeProfile('vendedor'),
    })

    const { router } = renderAtRoute(ROUTES.dashboard)
    await screen.findByRole('heading', { name: 'Dashboard' })

    // En móvil la barra lateral no está montada hasta abrir el menú
    expect(screen.queryByRole('link', { name: 'Egresos' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Alternar menú de navegación' }))
    const expensesLink = await screen.findByRole('link', { name: 'Egresos' })
    fireEvent.click(expensesLink)

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(ROUTES.expenses)
    })
  })
})
