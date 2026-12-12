import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { RepositoriesProvider } from '@/app/RepositoriesProvider'
import { TooltipProvider } from '@/components/ui/tooltip'
import type { ManagedSeller, UserProfile } from '@/domain'
import { SalesHistoryPage } from '@/features/sales-history/routes/SalesHistoryPage'
import { useAuthStore } from '@/stores/auth-store'
import { createFakeRepositories } from '@/test/fake-repositories'
import { SellersPage } from '../routes/SellersPage'

function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
}

const adminProfile: UserProfile = {
  id: 'u-admin',
  name: 'Admin Óptica',
  branchName: 'Matriz',
  organizationId: 'org-1',
  role: 'admin',
  email: 'admin@optinova.pe',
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

describe('SellersPage y filtro de vendedores activos en Historial', () => {
  it('permite crear, renombrar y activar/desactivar vendedores', async () => {
    useAuthStore.setState({
      status: 'authenticated',
      session: {
        accessToken: 'tok',
        userId: adminProfile.id,
        email: adminProfile.email,
        expiresAt: null,
      },
      profile: adminProfile,
    })

    let sellers: ManagedSeller[] = [
      { id: 1, name: 'Mitzi', active: true, companyId: 'org-1', companyName: 'Óptica Central' },
      { id: 2, name: 'Erika', active: false, companyId: 'org-1', companyName: 'Óptica Central' },
    ]

    const create = vi.fn(async (input: { name: string }) => {
      sellers = [
        ...sellers,
        {
          id: 3,
          name: input.name,
          active: true,
          companyId: 'org-1',
          companyName: 'Óptica Central',
        },
      ]
    })

    const update = vi.fn(async (input: { id: number; name?: string; active?: boolean }) => {
      sellers = sellers.map((s) =>
        s.id === input.id
          ? { ...s, name: input.name ?? s.name, active: input.active ?? s.active }
          : s,
      )
    })

    const repos = createFakeRepositories({
      sellers: {
        list: vi.fn(async () => sellers),
        create,
        update,
      },
    })

    render(
      <QueryClientProvider client={createTestQueryClient()}>
        <RepositoriesProvider value={repos}>
          <TooltipProvider>
            <SellersPage />
          </TooltipProvider>
        </RepositoriesProvider>
      </QueryClientProvider>,
    )

    expect(await screen.findByText('Mitzi')).toBeInTheDocument()
    expect(screen.getByText('1 activos')).toBeInTheDocument()
    expect(screen.getByText('1 inactivos')).toBeInTheDocument()

    // Desactivar a Mitzi
    const mitziSwitch = screen.getByRole('switch', { name: 'Estado activo de Mitzi' })
    expect(mitziSwitch).toHaveAttribute('data-state', 'checked')
    fireEvent.click(mitziSwitch)

    await waitFor(() => {
      expect(update).toHaveBeenCalledWith({ id: 1, active: false })
    })
    expect(await screen.findByText('0 activos')).toBeInTheDocument()

    // Crear nuevo vendedor
    fireEvent.click(screen.getByRole('button', { name: 'Nuevo vendedor' }))
    const input = await screen.findByLabelText('Nombre del vendedor')
    fireEvent.change(input, { target: { value: 'Pamela' } })
    fireEvent.click(screen.getByRole('button', { name: 'Crear vendedor' }))

    await waitFor(() => {
      expect(create).toHaveBeenCalledWith({ name: 'Pamela', companyId: 'org-1' })
    })
    expect(await screen.findByText('Pamela')).toBeInTheDocument()
  })

  it('en Historial de ventas carga solo vendedores activos por defecto y consulta históricos al activar el switch', async () => {
    useAuthStore.setState({
      status: 'authenticated',
      session: {
        accessToken: 'tok',
        userId: adminProfile.id,
        email: adminProfile.email,
        expiresAt: null,
      },
      profile: adminProfile,
    })

    const listSellers = vi.fn(async () => [
      { id: 1, name: 'Mitzi' },
      { id: 2, name: 'Erika' },
    ])
    const listSaleSellers = vi.fn(async () => [
      { name: 'Mitzi', salesCount: 120 },
      { name: 'Vendedor Antiguo', salesCount: 5 },
    ])

    const repos = createFakeRepositories({
      sales: {
        ...createFakeRepositories().sales,
        listSellers,
        listSaleSellers,
      },
    })

    render(
      <QueryClientProvider client={createTestQueryClient()}>
        <RepositoriesProvider value={repos}>
          <TooltipProvider>
            <MemoryRouter>
              <SalesHistoryPage />
            </MemoryRouter>
          </TooltipProvider>
        </RepositoriesProvider>
      </QueryClientProvider>,
    )

    await waitFor(() => {
      expect(listSellers).toHaveBeenCalledTimes(1)
    })
    // Por defecto NO consulta `sale_sellers()` para evitar cargar históricos innecesariamente.
    expect(listSaleSellers).not.toHaveBeenCalled()

    // Al activar "Históricos" dispara la consulta de vendedores históricos.
    const historicalSwitch = screen.getByRole('switch', { name: 'Incluir vendedores históricos' })
    fireEvent.click(historicalSwitch)

    await waitFor(() => {
      expect(listSaleSellers).toHaveBeenCalledTimes(1)
    })
  })

  it('muestra selector de empresa para megadmin y filtra los vendedores por la empresa seleccionada', async () => {
    const megadminProfile: UserProfile = {
      ...adminProfile,
      id: 'u-mega',
      role: 'megadmin',
      organizationId: 'org-1',
    }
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

    const repos = createFakeRepositories({
      modulePermissions: {
        listOrganizations: vi.fn(async () => [
          { id: 'org-1', name: 'Inversiones Oftalvision' },
          { id: 'org-2', name: 'Óptica Sur' },
        ]),
        listOverrides: vi.fn(async () => []),
        setPermission: vi.fn(async () => undefined),
        resetOrganization: vi.fn(async () => undefined),
      },
      sellers: {
        list: vi.fn(async () => [
          {
            id: 1,
            name: 'Mitzi',
            active: true,
            companyId: 'org-1',
            companyName: 'Inversiones Oftalvision',
          },
          {
            id: 2,
            name: 'Carlos',
            active: true,
            companyId: 'org-2',
            companyName: 'Óptica Sur',
          },
        ]),
        create: vi.fn(async () => undefined),
        update: vi.fn(async () => undefined),
      },
    })

    render(
      <QueryClientProvider client={createTestQueryClient()}>
        <RepositoriesProvider value={repos}>
          <TooltipProvider>
            <SellersPage />
          </TooltipProvider>
        </RepositoriesProvider>
      </QueryClientProvider>,
    )

    // Muestra el selector de empresa con la organización activa y filtra solo sus vendedores.
    expect(await screen.findByLabelText('Seleccionar empresa')).toBeInTheDocument()
    expect(screen.getByText('Mitzi')).toBeInTheDocument()
    expect(screen.queryByText('Carlos')).not.toBeInTheDocument()
  })
})
