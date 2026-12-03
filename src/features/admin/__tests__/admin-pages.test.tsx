import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { RepositoriesProvider } from '@/app/RepositoriesProvider'
import { TooltipProvider } from '@/components/ui/tooltip'
import type { UserProfile } from '@/domain'
import { BranchesPage } from '@/features/branches/routes/BranchesPage'
import type { Repositories } from '@/infrastructure'
import { useAuthStore } from '@/stores/auth-store'
import { createFakeRepositories } from '@/test/fake-repositories'
import { AuditLogsPage } from '../routes/AuditLogsPage'
import { FeaturesPage } from '../routes/FeaturesPage'
import { UsersManagementPage } from '../routes/UsersManagementPage'

function openMenu(ariaLabel: string) {
  const trigger = screen.getByRole('button', { name: ariaLabel })
  fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false })
  fireEvent.click(trigger)
}

function renderAdminApp(initialEntries: string[], repos: Repositories, profile: UserProfile) {
  useAuthStore.setState({
    status: 'authenticated',
    session: { accessToken: 'tok', userId: profile.id, email: profile.email, expiresAt: null },
    profile,
    error: null,
  })

  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <RepositoriesProvider value={repos}>
        <TooltipProvider>
          <MemoryRouter initialEntries={initialEntries}>
            <Routes>
              <Route path="/dashboard/settings/features" element={<FeaturesPage />} />
              <Route path="/dashboard/settings/branches" element={<BranchesPage />} />
              <Route path="/dashboard/settings/audit-logs" element={<AuditLogsPage />} />
              <Route
                path="/dashboard/settings/users-management"
                element={<UsersManagementPage />}
              />
            </Routes>
          </MemoryRouter>
        </TooltipProvider>
      </RepositoriesProvider>
    </QueryClientProvider>,
  )
}

afterEach(() => {
  useAuthStore.setState({
    status: 'unauthenticated',
    session: null,
    profile: null,
    error: null,
  })
})

describe('Admin pages (Fase 12)', () => {
  it('FeaturesPage: admin alterna funciones, descuentos por sucursal y permisos de vendedores', async () => {
    const setFeature = vi.fn(async () => undefined)
    const setBranchDiscountAuth = vi.fn(async () => undefined)
    const setVendorChangeDate = vi.fn(async () => undefined)

    const repos = createFakeRepositories({
      branches: {
        ...createFakeRepositories().branches,
        list: async () => [
          { id: 1, name: 'MATRIZ', active: true, companyId: 'org-1', companyName: 'Optinova' },
        ],
      },
      adminSettings: {
        listFeatures: async () => [
          { key: 'feature_change_date', value: true, description: 'Permitir cambio de fecha' },
        ],
        setFeature,
        listBranchesRequiringDiscountAuth: async () => ['MATRIZ'],
        setBranchDiscountAuth,
        listTeamVendors: async () => [
          { id: 'v-1', name: 'Mitzi', branchName: 'MATRIZ', canChangeDate: false },
        ],
        setVendorChangeDate,
      },
    })

    renderAdminApp(['/dashboard/settings/features'], repos, {
      id: 'adm-1',
      name: 'Admin',
      branchName: 'MATRIZ',
      role: 'admin',
      email: 'admin@optinova.pe',
      canChangeDate: true,
    })

    const featureSwitch = await screen.findByRole('switch', { name: 'Permitir cambio de fecha' })
    fireEvent.click(featureSwitch)
    await waitFor(() => {
      expect(setFeature).toHaveBeenCalledWith('feature_change_date', false)
    })

    const discountSwitch = screen.getByRole('switch', {
      name: 'Pedir autorización de supervisor para descuentos en MATRIZ',
    })
    fireEvent.click(discountSwitch)
    await waitFor(() => {
      expect(setBranchDiscountAuth).toHaveBeenCalledWith('MATRIZ', false)
    })

    const vendorSwitch = screen.getByRole('switch', {
      name: 'Permitir cambiar fecha a Mitzi',
    })
    fireEvent.click(vendorSwitch)
    await waitFor(() => {
      expect(setVendorChangeDate).toHaveBeenCalledWith('v-1', true)
    })
  })

  it('BranchesPage: megadmin renombra, cierra sucursal y completa el wizard de Nueva empresa', async () => {
    const updateBranch = vi.fn(async () => undefined)
    const createCompany = vi.fn(async () => undefined)

    const repos = createFakeRepositories({
      branches: {
        ...createFakeRepositories().branches,
        list: async () => [
          { id: 1, name: 'MATRIZ', active: true, companyId: 'org-1', companyName: 'Optinova' },
        ],
        update: updateBranch,
        createCompany,
      },
    })

    renderAdminApp(['/dashboard/settings/branches'], repos, {
      id: 'mega-1',
      name: 'Megadmin',
      branchName: 'MATRIZ',
      role: 'megadmin',
      email: 'mega@optinova.pe',
      canChangeDate: true,
    })

    expect(await screen.findByText('Optinova')).toBeInTheDocument()
    expect(screen.getByText('MATRIZ')).toBeInTheDocument()

    // Renombrar sucursal
    openMenu('Acciones para sucursal MATRIZ')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Renombrar' }))
    fireEvent.change(screen.getByLabelText('Nombre *'), { target: { value: 'sede central' } })
    fireEvent.click(screen.getByRole('button', { name: 'Renombrar' }))

    await waitFor(() => {
      expect(updateBranch).toHaveBeenCalledWith({ id: 1, name: 'SEDE CENTRAL' })
    })

    // Cerrar sucursal
    openMenu('Acciones para sucursal MATRIZ')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Cerrar' }))
    expect(await screen.findByText('¿Cerrar esta sucursal?')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar sucursal' }))

    await waitFor(() => {
      expect(updateBranch).toHaveBeenCalledWith({ id: 1, active: false })
    })

    // Wizard de 3 pasos: Nueva empresa
    fireEvent.click(screen.getByRole('button', { name: 'Nueva empresa' }))
    expect(await screen.findByText('Paso 1 de 3 · La empresa')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Nombre de la empresa *'), {
      target: { value: 'Óptica Sur' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }))

    expect(await screen.findByText('Paso 2 de 3 · Su primera sucursal')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Nombre de la primera sucursal *'), {
      target: { value: 'arequipa' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }))

    expect(await screen.findByText('Paso 3 de 3 · Su administrador')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Nombre *'), { target: { value: 'Carlos Admin' } })
    fireEvent.change(screen.getByLabelText('Correo *'), { target: { value: 'carlos@sur.pe' } })
    fireEvent.change(screen.getByLabelText('Contraseña *'), { target: { value: 'secreta123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Crear empresa' }))

    await waitFor(() => {
      expect(createCompany).toHaveBeenCalledWith({
        name: 'Óptica Sur',
        branch: 'AREQUIPA',
        adminName: 'Carlos Admin',
        adminEmail: 'carlos@sur.pe',
        adminPassword: 'secreta123',
      })
    })
  })

  it('UsersManagementPage y AuditLogsPage: crea usuario, restablece clave, desactiva y navega a auditoría con ?q=', async () => {
    const createUser = vi.fn(async () => undefined)
    const setActive = vi.fn(async () => undefined)
    const resetPassword = vi.fn(async () => undefined)
    const searchAudit = vi.fn(async () => ({
      items: [
        {
          id: 'log-1',
          action: 'delete_sale',
          entity: 'sale',
          entityId: 'F-1001',
          userEmail: 'mitzi@optinova.pe',
          detail: { total: 250 },
          createdAt: new Date('2026-12-03T15:00:00Z'),
        },
      ],
      total: 1,
    }))

    const repos = createFakeRepositories({
      branches: {
        ...createFakeRepositories().branches,
        list: async () => [
          { id: 1, name: 'MATRIZ', active: true, companyId: 'org-1', companyName: 'Optinova' },
        ],
      },
      auditLogs: {
        ...createFakeRepositories().auditLogs,
        search: searchAudit,
        getStats: async () => ({
          total: 42,
          oldest: new Date('2026-08-01T12:00:00Z'),
          pendingCleanup: 5,
        }),
      },
      usersAdmin: {
        list: async () => [
          {
            id: 'mega-1',
            name: 'Kevyn',
            email: 'mega@optinova.pe',
            branchName: 'MATRIZ',
            role: 'megadmin',
            lastSignInAt: new Date('2026-12-03T12:00:00Z'),
            active: true,
          },
          {
            id: 'u-2',
            name: 'Mitzi',
            email: 'mitzi@optinova.pe',
            branchName: 'MATRIZ',
            role: 'vendedor',
            lastSignInAt: null,
            active: true,
          },
        ],
        create: createUser,
        update: async () => undefined,
        setActive,
        resetPassword,
      },
    })

    renderAdminApp(['/dashboard/settings/users-management'], repos, {
      id: 'mega-1',
      name: 'Kevyn',
      branchName: 'MATRIZ',
      role: 'megadmin',
      email: 'mega@optinova.pe',
      canChangeDate: true,
    })

    expect(await screen.findByText('Mitzi')).toBeInTheDocument()
    expect(screen.getByText('(tú)')).toBeInTheDocument()

    // Crear nuevo usuario
    fireEvent.click(screen.getByRole('button', { name: 'Nuevo usuario' }))
    fireEvent.change(screen.getByLabelText('Nombre *'), { target: { value: 'Lucía' } })
    fireEvent.change(screen.getByLabelText('Correo *'), { target: { value: 'lucia@optinova.pe' } })
    fireEvent.change(screen.getByLabelText('Contraseña *'), { target: { value: 'clave123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Crear usuario' }))

    await waitFor(() => {
      expect(createUser).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Lucía',
          email: 'lucia@optinova.pe',
          password: 'clave123',
          role: 'vendedor',
        }),
      )
    })

    // Restablecer contraseña de Mitzi
    openMenu('Acciones para usuario Mitzi')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Restablecer contraseña' }))
    fireEvent.change(screen.getByLabelText('Contraseña nueva *'), { target: { value: 'nueva123' } })
    fireEvent.change(screen.getByLabelText('Confirmar contraseña *'), {
      target: { value: 'otra123' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Restablecer' }))
    expect(await screen.findByText('Las contraseñas no coinciden.')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Confirmar contraseña *'), {
      target: { value: 'nueva123' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Restablecer' }))

    await waitFor(() => {
      expect(resetPassword).toHaveBeenCalledWith('u-2', 'nueva123')
    })

    // Desactivar a Mitzi
    openMenu('Acciones para usuario Mitzi')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Desactivar' }))
    expect(await screen.findByText('¿Desactivar a Mitzi?')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Desactivar usuario' }))

    await waitFor(() => {
      expect(setActive).toHaveBeenCalledWith('u-2', false)
    })

    // Navegar a "Ver auditoría" con ?q=mitzi@optinova.pe
    openMenu('Acciones para usuario Mitzi')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Ver auditoría' }))

    expect(await screen.findByText('Eliminar venta')).toBeInTheDocument()
    expect(screen.getByText('42')).toBeInTheDocument()
    expect(searchAudit).toHaveBeenCalledWith(
      expect.objectContaining({ query: 'mitzi@optinova.pe' }),
    )
  })
})
