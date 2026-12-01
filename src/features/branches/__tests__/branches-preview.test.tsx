import { QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { RepositoriesProvider } from '@/app/RepositoriesProvider'
import {
  AppException,
  type AuthRepository,
  type Branch,
  type BranchesRepository,
  type CreateBranchInput,
  type DashboardRepository,
  type UpdateBranchInput,
} from '@/domain'
import type { Repositories } from '@/infrastructure'
import { createAppQueryClient } from '@/lib/query-client'
import { BranchesPreviewCard } from '../components/BranchesPreviewCard'

// Repositorio falso en memoria: demuestra que los hooks de TanStack Query y la UI de React
// NO dependen en absoluto de Supabase.
function createInMemoryBranchesRepository(initial: Branch[]): BranchesRepository {
  let items = [...initial]
  let nextId = items.reduce((max, item) => Math.max(max, item.id), 0) + 1

  return {
    async list() {
      return [...items]
    },
    async create(input: CreateBranchInput) {
      items = [
        ...items,
        {
          id: nextId++,
          name: input.name,
          active: true,
          companyId: input.companyId ?? 'org-demo',
          companyName: 'Óptica Demo',
        },
      ]
    },
    async update(input: UpdateBranchInput) {
      items = items.map((branch) =>
        branch.id === input.id
          ? {
              ...branch,
              name: input.name ?? branch.name,
              active: input.active ?? branch.active,
            }
          : branch,
      )
    },
    async createCompany() {
      return undefined
    },
  }
}

const noopAuthRepository: AuthRepository = {
  async signIn() {
    throw new Error('No implementado en este test')
  },
  async signOut() {
    return undefined
  },
  async getCurrentSession() {
    return null
  },
  onSessionChange() {
    return () => undefined
  },
  async getProfile() {
    throw new Error('No implementado en este test')
  },
  async verifyCredentials() {
    return false
  },
}

const noopDashboardRepository: DashboardRepository = {
  async getSummary() {
    throw new Error('No implementado en este test')
  },
  async getActivity() {
    return []
  },
}

function renderWithFakeRepositories(branchesRepository: BranchesRepository) {
  const queryClient = createAppQueryClient({ notifyOnError: false })
  const fakeRepositories: Repositories = {
    auth: noopAuthRepository,
    branches: branchesRepository,
    dashboard: noopDashboardRepository,
  }

  return render(
    <RepositoriesProvider value={fakeRepositories}>
      <QueryClientProvider client={queryClient}>
        <BranchesPreviewCard />
      </QueryClientProvider>
    </RepositoriesProvider>,
  )
}

describe('features/branches — patrón de referencia con repositorio en memoria', () => {
  it('lista sucursales y al crear una nueva invalida la caché y actualiza la UI', async () => {
    const repo = createInMemoryBranchesRepository([
      {
        id: 1,
        name: 'Sucursal Matriz',
        active: true,
        companyId: 'org-demo',
        companyName: 'Óptica Demo',
      },
      {
        id: 2,
        name: 'Sucursal Sur',
        active: false,
        companyId: 'org-demo',
        companyName: 'Óptica Demo',
      },
    ])

    renderWithFakeRepositories(repo)

    // Estado inicial de carga (`isPending`).
    expect(screen.getByText('Cargando sucursales...')).toBeInTheDocument()

    // Datos cargados desde el repositorio en memoria.
    expect(await screen.findByText('Sucursal Matriz')).toBeInTheDocument()
    expect(screen.getByText('Sucursal Sur')).toBeInTheDocument()
    expect(screen.getByText('Activa')).toBeInTheDocument()
    expect(screen.getByText('Inactiva')).toBeInTheDocument()

    // Crear nueva sucursal -> dispara `useMutation` + `invalidateQueries` -> re-fetch automático.
    const input = screen.getByLabelText('Nombre de la nueva sucursal')
    fireEvent.change(input, { target: { value: 'Sucursal Norte' } })
    fireEvent.click(screen.getByRole('button', { name: 'Crear' }))

    expect(await screen.findByText('Sucursal Norte')).toBeInTheDocument()
    await waitFor(() => {
      expect(input).toHaveValue('')
    })
  })

  it('valida el formulario con zod antes de llamar al repositorio', async () => {
    const repo = createInMemoryBranchesRepository([])
    renderWithFakeRepositories(repo)

    expect(await screen.findByText('No hay sucursales registradas.')).toBeInTheDocument()

    const input = screen.getByLabelText('Nombre de la nueva sucursal')
    fireEvent.change(input, { target: { value: 'A' } })
    fireEvent.click(screen.getByRole('button', { name: 'Crear' }))

    expect(
      await screen.findByText('El nombre de la sucursal debe tener al menos 2 caracteres.'),
    ).toBeInTheDocument()
  })

  it('muestra el mensaje de error si el repositorio falla', async () => {
    const failingRepo: BranchesRepository = {
      async list() {
        throw new AppException({
          kind: 'server',
          message: 'No se pudieron cargar las sucursales.',
        })
      },
      async create() {
        return undefined
      },
      async update() {
        return undefined
      },
      async createCompany() {
        return undefined
      },
    }

    renderWithFakeRepositories(failingRepo)

    expect(await screen.findByText('No se pudieron cargar las sucursales.')).toBeInTheDocument()
  })
})
