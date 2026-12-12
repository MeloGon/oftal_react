import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { RepositoriesProvider } from '@/app/RepositoriesProvider'
import { TooltipProvider } from '@/components/ui/tooltip'
import type { Branch, ManagedSeller, ModulePermissionOverride, UserProfile } from '@/domain'
import { useAuthStore } from '@/stores/auth-store'
import { createFakeRepositories } from '@/test/fake-repositories'
import { OrganizationDetailPage } from '../routes/OrganizationDetailPage'
import { OrganizationsPage } from '../routes/OrganizationsPage'

const megadminProfile: UserProfile = {
  id: 'u-mega',
  name: 'Ana Megadmin',
  branchName: 'MATRIZ',
  organizationId: 'org-1',
  role: 'megadmin',
  email: 'mega@optinova.pe',
  canChangeDate: true,
}

afterEach(() => {
  useAuthStore.setState({
    status: 'unauthenticated',
    session: null,
    profile: null,
    error: null,
  })
})

describe('Hub de Empresas (OrganizationsPage + OrganizationDetailPage)', () => {
  it('muestra el resumen de empresas, entra al detalle y permite gestionar Sucursales, Vendedores y Permisos', async () => {
    useAuthStore.setState({
      status: 'authenticated',
      session: {
        accessToken: 'tok',
        userId: megadminProfile.id,
        email: megadminProfile.email,
        expiresAt: null,
      },
      profile: megadminProfile,
    })

    let branches: Branch[] = [
      {
        id: 1,
        name: 'MATRIZ',
        active: true,
        companyId: 'org-1',
        companyName: 'Inversiones Oftalvision',
      },
      {
        id: 2,
        name: 'SUR',
        active: true,
        companyId: 'org-2',
        companyName: 'Óptica del Sur',
      },
    ]

    let sellers: ManagedSeller[] = [
      {
        id: 10,
        name: 'Mitzi',
        active: true,
        companyId: 'org-1',
        companyName: 'Inversiones Oftalvision',
      },
      {
        id: 11,
        name: 'Carlos',
        active: true,
        companyId: 'org-2',
        companyName: 'Óptica del Sur',
      },
    ]

    let overrides: ModulePermissionOverride[] = [
      { organizationId: 'org-1', role: 'vendedor', module: 'expenses', enabled: false },
    ]

    const createBranch = vi.fn(async (input: { name: string; companyId?: string }) => {
      branches = [
        ...branches,
        {
          id: 99,
          name: input.name,
          active: true,
          companyId: input.companyId ?? 'org-1',
          companyName: 'Inversiones Oftalvision',
        },
      ]
    })

    const updateSeller = vi.fn(async (input: { id: number; active?: boolean }) => {
      sellers = sellers.map((s) =>
        s.id === input.id ? { ...s, active: input.active ?? s.active } : s,
      )
    })

    const setPermission = vi.fn(
      async (input: {
        organizationId: string
        role: 'vendedor' | 'supervisor' | 'admin'
        module: ModulePermissionOverride['module']
        enabled: boolean
      }) => {
        overrides = [
          ...overrides.filter(
            (o) =>
              !(
                o.organizationId === input.organizationId &&
                o.role === input.role &&
                o.module === input.module
              ),
          ),
          input,
        ]
      },
    )

    const repos = createFakeRepositories({
      branches: {
        list: vi.fn(async () => branches),
        create: createBranch,
        update: vi.fn(async () => undefined),
        createCompany: vi.fn(async () => undefined),
      },
      sellers: {
        list: vi.fn(async () => sellers),
        create: vi.fn(async () => undefined),
        update: updateSeller,
      },
      modulePermissions: {
        listOrganizations: vi.fn(async () => [
          { id: 'org-1', name: 'Inversiones Oftalvision' },
          { id: 'org-2', name: 'Óptica del Sur' },
        ]),
        listOverrides: vi.fn(async (orgId?: string) =>
          orgId ? overrides.filter((item) => item.organizationId === orgId) : overrides,
        ),
        setPermission,
        resetOrganization: vi.fn(async () => undefined),
      },
    })

    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    })

    render(
      <QueryClientProvider client={queryClient}>
        <RepositoriesProvider value={repos}>
          <TooltipProvider>
            <MemoryRouter initialEntries={['/dashboard/settings/organizations']}>
              <Routes>
                <Route path="/dashboard/settings/organizations" element={<OrganizationsPage />} />
                <Route
                  path="/dashboard/settings/organizations/:orgId"
                  element={<OrganizationDetailPage />}
                />
              </Routes>
            </MemoryRouter>
          </TooltipProvider>
        </RepositoriesProvider>
      </QueryClientProvider>,
    )

    // Nivel 1: muestra ambas empresas y las métricas de org-1.
    expect(await screen.findByText('Inversiones Oftalvision')).toBeInTheDocument()
    expect(screen.getByText('Óptica del Sur')).toBeInTheDocument()
    expect(screen.getByText('1 permiso personalizado')).toBeInTheDocument()

    // Entrar al detalle de Inversiones Oftalvision.
    fireEvent.click(screen.getByRole('link', { name: /Inversiones Oftalvision/i }))

    // Nivel 2 · Tab 1 (Sucursales): ve solo MATRIZ (no SUR) y crea sucursal en org-1.
    expect(await screen.findByText('MATRIZ')).toBeInTheDocument()
    expect(screen.queryByText('SUR')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Nueva sucursal' }))
    fireEvent.change(await screen.findByLabelText('Nombre *'), { target: { value: 'Norte' } })
    fireEvent.click(screen.getByRole('button', { name: 'Crear sucursal' }))

    await waitFor(() => {
      expect(createBranch).toHaveBeenCalledWith({ name: 'NORTE', companyId: 'org-1' })
    })

    // Tab 2 (Vendedores): ve solo Mitzi (no Carlos) y puede desactivarla.
    const sellersTab = screen.getByRole('tab', { name: /Vendedores/i })
    fireEvent.mouseDown(sellersTab)
    fireEvent.click(sellersTab)

    expect(await screen.findByText('Mitzi')).toBeInTheDocument()
    expect(screen.queryByText('Carlos')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('switch', { name: 'Estado activo de Mitzi' }))
    await waitFor(() => {
      expect(updateSeller).toHaveBeenCalledWith({ id: 10, active: false })
    })

    // Tab 3 (Permisos por rol): muestra matriz de org-1 y guarda cambio.
    const permsTab = screen.getByRole('tab', { name: /Permisos por rol/i })
    fireEvent.mouseDown(permsTab)
    fireEvent.click(permsTab)

    const reportSwitch = await screen.findByRole('switch', {
      name: 'Acceso de Vendedor a Ingresos y egresos',
    })
    fireEvent.click(reportSwitch)

    await waitFor(() => {
      expect(setPermission).toHaveBeenCalledWith({
        organizationId: 'org-1',
        role: 'vendedor',
        module: 'payments_report',
        enabled: true,
      })
    })
  })
})
