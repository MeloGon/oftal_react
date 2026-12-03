import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { RepositoriesProvider } from '@/app/RepositoriesProvider'
import type { Mount, Resin } from '@/domain'
import type { Repositories } from '@/infrastructure'
import { useAuthStore } from '@/stores/auth-store'
import { createFakeRepositories } from '@/test/fake-repositories'
import { MountsPage } from '../routes/MountsPage'
import { ResinsPage } from '../routes/ResinsPage'

const sampleMounts: Mount[] = [
  {
    id: '12345678901234567',
    brand: 'Ray-Ban',
    model: 'RB2140',
    color: 'Negro',
    description: 'Acetato',
    price: 380,
    branchName: 'Matriz',
    barcode: '7501234567890',
    stock: 2,
  },
  {
    id: '12345678901234568',
    brand: 'Oakley',
    model: 'OX8046',
    color: 'Azul',
    description: '',
    price: 420,
    branchName: '',
    barcode: '',
    stock: 0,
  },
]

const sampleResins: Resin[] = [
  {
    id: '90071992547409911',
    description: 'Monofocal AR',
    design: 'Esférico',
    line: 'Premium',
    material: 'CR-39',
    technology: 'BlueCut',
    text: 'Monofocal AR Esférico Premium CR-39 BlueCut',
    quantity: 1,
    price: 180,
    internalPrice: 90,
  },
]

function renderWithProviders(ui: React.ReactElement, repos: Repositories) {
  useAuthStore.setState({
    status: 'authenticated',
    session: { accessToken: 'tok', userId: 'adm-1', email: 'admin@optinova.pe', expiresAt: null },
    profile: {
      id: 'adm-1',
      name: 'Admin',
      branchName: 'Matriz',
      role: 'admin',
      email: 'admin@optinova.pe',
      canChangeDate: true,
    },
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
      <RepositoriesProvider value={repos}>{ui}</RepositoriesProvider>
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

describe('Inventory pages (MountsPage & ResinsPage)', () => {
  it('MountsPage: filtra por stock, valida y crea, edita y archiva armazón con auditoría', async () => {
    const createMount = vi.fn(async (input) => ({ id: '99999999999999999', ...input }))
    const updateMount = vi.fn(async () => undefined)
    const removeMount = vi.fn(async () => 'archived' as const)
    const auditLog = vi.fn(async () => undefined)

    const repos = createFakeRepositories({
      auditLogs: { ...createFakeRepositories().auditLogs, log: auditLog },
      branches: {
        ...createFakeRepositories().branches,
        list: async () => [
          { id: 1, name: 'Matriz', active: true, companyId: 'org-1', companyName: 'Optinova' },
        ],
      },
      mounts: {
        ...createFakeRepositories().mounts,
        listInventory: async (filters) => {
          const filtered = sampleMounts.filter((m) => {
            if (filters.stock === 'out') return m.stock === 0
            if (filters.stock === 'low') return m.stock >= 1 && m.stock <= 2
            return true
          })
          return { items: filtered, total: filtered.length }
        },
        countByStock: async () => ({ all: 2, low: 1, out: 1 }),
        create: createMount,
        update: updateMount,
        remove: removeMount,
      },
    })

    renderWithProviders(<MountsPage />, repos)

    expect(await screen.findByText('Ray-Ban RB2140')).toBeInTheDocument()
    expect(screen.getByText('Oakley OX8046')).toBeInTheDocument()

    // Filtrar por "Agotados"
    const outTab = screen.getByRole('tab', { name: /Agotados/i })
    fireEvent.mouseDown(outTab)
    fireEvent.click(outTab)

    await waitFor(() => {
      expect(screen.queryByText('Ray-Ban RB2140')).not.toBeInTheDocument()
    })

    // Crear nuevo armazón con validación zod
    fireEvent.click(screen.getByRole('button', { name: 'Nuevo armazón' }))
    expect(await screen.findByRole('heading', { name: 'Nuevo armazón' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Registrar' }))
    expect(await screen.findByText('Ingresa la marca.')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Marca *'), { target: { value: 'Vogue' } })
    fireEvent.change(screen.getByLabelText('Modelo *'), { target: { value: 'VO5235' } })
    fireEvent.change(screen.getByLabelText('Precio *'), { target: { value: '290.5' } })
    fireEvent.change(screen.getByLabelText('Existencias *'), { target: { value: '5' } })
    fireEvent.click(screen.getByRole('button', { name: 'Registrar' }))

    await waitFor(() => {
      expect(createMount).toHaveBeenCalledWith(
        expect.objectContaining({
          brand: 'Vogue',
          model: 'VO5235',
          price: 290.5,
          stock: 5,
        }),
      )
    })

    // Editar y eliminar (archivado) Oakley OX8046
    fireEvent.click(screen.getByRole('button', { name: 'Editar armazón Oakley OX8046' }))
    expect(await screen.findByRole('heading', { name: 'Editar armazón' })).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Existencias *'), { target: { value: '4' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    await waitFor(() => {
      expect(updateMount).toHaveBeenCalledWith(
        expect.objectContaining({ id: '12345678901234568', stock: 4 }),
      )
    })

    fireEvent.click(screen.getByRole('button', { name: 'Eliminar armazón Oakley OX8046' }))
    expect(await screen.findByText('¿Eliminar este armazón?')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar armazón' }))

    await waitFor(() => {
      expect(removeMount).toHaveBeenCalledWith('12345678901234568')
      expect(auditLog).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'archive_mount',
          entity: 'mount',
          entityId: '12345678901234568',
        }),
      )
    })
  })

  it('ResinsPage: lista resinas, crea concatenando texto de búsqueda, edita y elimina con auditoría', async () => {
    const createResin = vi.fn(async (input) => ({ id: '90071992547409950', ...input }))
    const updateResin = vi.fn(async () => undefined)
    const removeResin = vi.fn(async () => 'deleted' as const)
    const auditLog = vi.fn(async () => undefined)

    const repos = createFakeRepositories({
      auditLogs: { ...createFakeRepositories().auditLogs, log: auditLog },
      resins: {
        ...createFakeRepositories().resins,
        listInventory: async () => ({ items: sampleResins, total: 1 }),
        countByStock: async () => ({ all: 1, low: 1, out: 0 }),
        create: createResin,
        update: updateResin,
        remove: removeResin,
      },
    })

    renderWithProviders(<ResinsPage />, repos)

    expect(await screen.findByText('Monofocal AR')).toBeInTheDocument()
    expect(screen.getByText('Esférico / Premium')).toBeInTheDocument()
    expect(screen.getByText('CR-39 / BlueCut')).toBeInTheDocument()

    // Crear nueva resina
    fireEvent.click(screen.getByRole('button', { name: 'Nueva resina' }))
    expect(await screen.findByRole('heading', { name: 'Nueva resina' })).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Descripción *'), {
      target: { value: 'Progresivo Digital' },
    })
    fireEvent.change(screen.getByLabelText('Diseño'), { target: { value: 'Progresivo' } })
    fireEvent.change(screen.getByLabelText('Material'), { target: { value: 'Policarbonato' } })
    fireEvent.change(screen.getByLabelText('Precio *'), { target: { value: '520' } })
    fireEvent.change(screen.getByLabelText('Precio interno'), { target: { value: '260' } })
    fireEvent.change(screen.getByLabelText('Cantidad *'), { target: { value: '10' } })
    fireEvent.click(screen.getByRole('button', { name: 'Registrar' }))

    await waitFor(() => {
      expect(createResin).toHaveBeenCalledWith(
        expect.objectContaining({
          description: 'Progresivo Digital',
          text: 'Progresivo Digital Progresivo Policarbonato',
          price: 520,
          internalPrice: 260,
          quantity: 10,
        }),
      )
    })

    // Editar y eliminar Monofocal AR
    fireEvent.click(screen.getByRole('button', { name: 'Editar resina Monofocal AR' }))
    expect(await screen.findByRole('heading', { name: 'Editar resina' })).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Cantidad *'), { target: { value: '8' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    await waitFor(() => {
      expect(updateResin).toHaveBeenCalledWith(
        expect.objectContaining({ id: '90071992547409911', quantity: 8 }),
      )
    })

    fireEvent.click(screen.getByRole('button', { name: 'Eliminar resina Monofocal AR' }))
    expect(await screen.findByText('¿Eliminar esta resina?')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar resina' }))

    await waitFor(() => {
      expect(removeResin).toHaveBeenCalledWith('90071992547409911')
      expect(auditLog).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'delete_resin',
          entity: 'resin',
          entityId: '90071992547409911',
        }),
      )
    })
  })
})
