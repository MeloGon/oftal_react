import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { RepositoriesProvider } from '@/app/RepositoriesProvider'
import { appRoutes } from '@/app/router'
import { TooltipProvider } from '@/components/ui/tooltip'
import type { ModulePermissionOverride, OrganizationSummary, UserProfile } from '@/domain'
import { useAuthStore } from '@/stores/auth-store'
import { createFakeRepositories } from '@/test/fake-repositories'
import { RolePermissionsPage } from '../routes/RolePermissionsPage'

function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
}

const megadminProfile: UserProfile = {
  id: 'u-mega',
  name: 'Ana Megadmin',
  branchName: 'Matriz',
  organizationId: 'org-1',
  role: 'megadmin',
  email: 'mega@optinova.pe',
  canChangeDate: true,
}

const vendorProfile: UserProfile = {
  id: 'u-vend',
  name: 'Luis Vendedor',
  branchName: 'Matriz',
  organizationId: 'org-1',
  role: 'vendedor',
  email: 'luis@optinova.pe',
  canChangeDate: false,
}

beforeEach(() => {
  window.matchMedia = vi.fn().mockImplementation((query: string) => {
    const minMatch = /\(min-width:\s*(\d+)px\)/.exec(query)
    const minWidth = minMatch?.[1] ? Number(minMatch[1]) : null
    return {
      matches: minWidth !== null ? 1440 >= minWidth : false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }
  })

  useAuthStore.setState({
    status: 'authenticated',
    session: {
      accessToken: 'token',
      userId: megadminProfile.id,
      email: megadminProfile.email,
      expiresAt: null,
    },
    profile: megadminProfile,
  })
})

describe('RolePermissionsPage y guards dinámicos', () => {
  it('permite a megadmin activar, desactivar y restablecer módulos por empresa', async () => {
    const orgs: OrganizationSummary[] = [
      { id: 'org-1', name: 'Óptica Central' },
      { id: 'org-2', name: 'Visión Sur' },
    ]
    let overridesByOrg: Record<string, ModulePermissionOverride[]> = {
      'org-1': [{ organizationId: 'org-1', role: 'vendedor', module: 'expenses', enabled: false }],
      'org-2': [],
    }

    const setPermission = vi.fn(
      async (input: {
        organizationId: string
        role: 'vendedor' | 'supervisor' | 'admin'
        module: ModulePermissionOverride['module']
        enabled: boolean
      }) => {
        const list = (overridesByOrg[input.organizationId] ?? []).filter(
          (item) => !(item.role === input.role && item.module === input.module),
        )
        list.push({
          organizationId: input.organizationId,
          role: input.role,
          module: input.module,
          enabled: input.enabled,
        })
        overridesByOrg = { ...overridesByOrg, [input.organizationId]: list }
      },
    )

    const resetOrganization = vi.fn(async (organizationId: string) => {
      overridesByOrg = { ...overridesByOrg, [organizationId]: [] }
    })

    const repos = createFakeRepositories({
      modulePermissions: {
        listOrganizations: vi.fn(async () => orgs),
        listOverrides: vi.fn(async (orgId?: string) =>
          orgId ? (overridesByOrg[orgId] ?? []) : [],
        ),
        setPermission,
        resetOrganization,
      },
    })

    const queryClient = createTestQueryClient()
    render(
      <RepositoriesProvider value={repos}>
        <QueryClientProvider client={queryClient}>
          <TooltipProvider>
            <RolePermissionsPage />
          </TooltipProvider>
        </QueryClientProvider>
      </RepositoriesProvider>,
    )

    // Carga la empresa del perfil con 1 permiso personalizado (`vendedor:expenses = false`).
    expect(await screen.findByText('1 personalizado')).toBeInTheDocument()

    const expensesVendorSwitch = screen.getByRole('switch', {
      name: 'Acceso de Vendedor a Egresos',
    })
    expect(expensesVendorSwitch).toHaveAttribute('data-state', 'unchecked')

    // Otorgamos Ingresos y egresos al rol Vendedor.
    const paymentsVendorSwitch = screen.getByRole('switch', {
      name: 'Acceso de Vendedor a Ingresos y egresos',
    })
    expect(paymentsVendorSwitch).toHaveAttribute('data-state', 'unchecked')
    fireEvent.click(paymentsVendorSwitch)

    await waitFor(() => {
      expect(setPermission).toHaveBeenCalledWith({
        organizationId: 'org-1',
        role: 'vendedor',
        module: 'payments_report',
        enabled: true,
      })
    })
    expect(await screen.findByText('2 personalizados')).toBeInTheDocument()

    // Restablecer por defecto confirma en AlertDialog y limpia los overrides.
    fireEvent.click(screen.getByRole('button', { name: 'Restablecer por defecto' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Restablecer' }))

    await waitFor(() => {
      expect(resetOrganization).toHaveBeenCalledWith('org-1')
    })
    expect(await screen.findByText('Valores por defecto')).toBeInTheDocument()
  })

  it('respeta los overrides en el sidebar y redirige sin bucles si dashboard está desactivado', async () => {
    useAuthStore.setState({
      status: 'authenticated',
      session: {
        accessToken: 'token',
        userId: vendorProfile.id,
        email: vendorProfile.email,
        expiresAt: null,
      },
      profile: vendorProfile,
    })

    const overrides: ModulePermissionOverride[] = [
      // Desactivamos Dashboard y Egresos, pero habilitamos Ingresos y egresos para vendedor.
      { organizationId: 'org-1', role: 'vendedor', module: 'dashboard', enabled: false },
      { organizationId: 'org-1', role: 'vendedor', module: 'expenses', enabled: false },
      { organizationId: 'org-1', role: 'vendedor', module: 'payments_report', enabled: true },
    ]

    const repos = createFakeRepositories({
      modulePermissions: {
        listOrganizations: vi.fn(async () => [{ id: 'org-1', name: 'Óptica Central' }]),
        listOverrides: vi.fn(async () => overrides),
        setPermission: vi.fn(async () => undefined),
        resetOrganization: vi.fn(async () => undefined),
      },
    })

    const router = createMemoryRouter(appRoutes, {
      initialEntries: ['/dashboard'],
    })
    const queryClient = createTestQueryClient()

    render(
      <RepositoriesProvider value={repos}>
        <QueryClientProvider client={queryClient}>
          <TooltipProvider>
            <RouterProvider router={router} />
          </TooltipProvider>
        </QueryClientProvider>
      </RepositoriesProvider>,
    )

    // Al estar Dashboard desactivado, redirige al primer módulo permitido (`/dashboard/search-patient`).
    await waitFor(
      () => {
        expect(router.state.location.pathname).toBe('/dashboard/search-patient')
      },
      { timeout: 10_000 },
    )

    // En la navegación lateral aparece "Ingresos y egresos" y no aparece "Egresos" ni "Dashboard".
    expect(screen.getByRole('link', { name: 'Ingresos y egresos' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Egresos' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Dashboard' })).not.toBeInTheDocument()
  }, 15_000)
})
