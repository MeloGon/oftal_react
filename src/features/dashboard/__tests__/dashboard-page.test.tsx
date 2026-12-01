import { QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { RepositoriesProvider } from '@/app/RepositoriesProvider'
import {
  AppException,
  type ActivityEntry,
  type AuthRepository,
  type Branch,
  type BranchesRepository,
  type DashboardRepository,
  type DashboardSummary,
  type UserProfile,
  type UserRole,
} from '@/domain'
import type { Repositories } from '@/infrastructure'
import { createAppQueryClient } from '@/lib/query-client'
import { useAuthStore } from '@/stores/auth-store'
import { DashboardPage } from '../routes/DashboardPage'

function makeProfile(role: UserRole): UserProfile {
  return {
    id: 'user-1',
    name: 'Ana Pérez',
    branchName: 'Matriz',
    role,
    email: 'ana@optinova.pe',
    canChangeDate: false,
  }
}

function makeSummary(overrides: Partial<DashboardSummary> = {}): DashboardSummary {
  return {
    scope: 'all',
    branch: null,
    today: '2026-11-30',
    period: 'today',
    mySales: {
      total: 1250,
      previousTotal: 1000,
      series: [500, 750, 1250],
      count: 3,
    },
    income: {
      total: 2400,
      previousTotal: 2000,
      series: [1200, 2400],
      count: 5,
    },
    receivable: 450,
    patients: 84,
    collectionsTotal: 450,
    collectionsCount: 1,
    buckets: [{ key: 'recent', count: 1, total: 450 }],
    topDebts: [
      {
        sale: {
          id: '101',
          folio: 'V-000101',
          branch: 'Matriz',
          dateLabel: '2026-11-29',
          updatedDate: '2026-11-29',
          saleDateIso: '2026-11-29',
          patientName: 'Carlos Ruiz',
          patientId: '50',
          authorName: 'Ana Pérez',
          total: 650,
          discount: 0,
          totalWithDiscount: 650,
          paidAmount: 200,
          balanceDue: 450,
        },
        ageDays: 1,
      },
    ],
    lowStockCount: 1,
    outOfStockCount: 1,
    lowStock: [
      {
        id: '999',
        brand: 'OAKLEY',
        model: 'MOD-014',
        color: 'Negro',
        description: '',
        code: 'OK-14',
        branch: 'Matriz',
        stock: 1,
      },
    ],
    topBrands: [{ label: 'OAKLEY', total: 900, count: 0, units: 3, color: null }],
    topModels: [{ label: 'OAKLEY MOD-014', total: 600, count: 0, units: 2, color: null }],
    sellerRanking: [{ label: 'Ana Pérez', total: 1890, count: 3, units: 0, color: null }],
    salesByDay: [
      { date: '2026-11-29', count: 2, total: 800 },
      { date: '2026-11-30', count: 3, total: 1250 },
    ],
    paymentMethods: [{ label: 'yape', total: 1400, count: 0, units: 0, color: null }],
    expensesMonth: [{ label: 'Alquiler', total: 700, count: 0, units: 0, color: '#1f6fe5' }],
    recentSales: [
      {
        id: '101',
        folio: 'V-000101',
        branch: 'Matriz',
        dateLabel: '2026-11-30',
        updatedDate: '2026-11-30',
        saleDateIso: '2026-11-30',
        patientName: 'Carlos Ruiz',
        patientId: '50',
        authorName: 'Ana Pérez',
        total: 650,
        discount: 0,
        totalWithDiscount: 650,
        paidAmount: 200,
        balanceDue: 450,
      },
    ],
    ...overrides,
  }
}

const noopAuthRepo: AuthRepository = {
  async signIn() {
    throw new Error('No usado')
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
    throw new Error('No usado')
  },
  async verifyCredentials() {
    return false
  },
}

function makeBranchesRepo(items: Branch[] = []): BranchesRepository {
  return {
    async list() {
      return items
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
}

function renderDashboard(dashboardRepo: DashboardRepository, branches: Branch[] = []) {
  const queryClient = createAppQueryClient({ notifyOnError: false })
  const fakeRepos: Repositories = {
    auth: noopAuthRepo,
    branches: makeBranchesRepo(branches),
    dashboard: dashboardRepo,
  }

  return render(
    <RepositoriesProvider value={fakeRepos}>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <DashboardPage />
        </MemoryRouter>
      </QueryClientProvider>
    </RepositoriesProvider>,
  )
}

beforeEach(() => {
  useAuthStore.setState({
    status: 'authenticated',
    session: null,
    profile: makeProfile('admin'),
    error: null,
  })
})

describe('DashboardPage', () => {
  it('muestra KPIs, gráficas, cobranza, stock bajo y actividad para admin, y recarga al cambiar periodo', async () => {
    const getSummary = vi.fn(async ({ period }) => makeSummary({ period }))
    const activityEntries: ActivityEntry[] = [
      {
        action: 'create_sale',
        entityId: '101',
        userEmail: 'ana@optinova.pe',
        detail: { folio: 'V-000101', creado_por_nombre: 'Ana', vendedor: 'Ana' },
        createdAt: new Date('2026-11-30T15:00:00Z'),
      },
    ]
    const getActivity = vi.fn(async () => activityEntries)

    renderDashboard({ getSummary, getActivity }, [
      { id: 1, name: 'Matriz', active: true, companyId: 'org-1', companyName: 'Optinova' },
    ])

    // KPIs y variación
    expect(await screen.findByText('S/. 1,250.00')).toBeInTheDocument()
    expect(screen.getByText('+25%')).toBeInTheDocument()
    expect(screen.getByText('Ingresos')).toBeInTheDocument()
    expect(screen.getByText('S/. 2,400.00')).toBeInTheDocument()

    // Secciones de admin
    expect(screen.getByText('Cobranza')).toBeInTheDocument()
    expect(screen.getAllByText('OAKLEY MOD-014').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText('Vendedores de noviembre')).toBeInTheDocument()
    expect(screen.getByText('Egresos del mes por categoría')).toBeInTheDocument()
    expect(
      await screen.findByText(/Ana registró la venta V-000101 \(vendedor: Ana\)/),
    ).toBeInTheDocument()

    // Cambiar de periodo a "Mes" dispara nueva consulta con period='month'
    const monthTab = screen.getByRole('tab', { name: 'Mes' })
    fireEvent.mouseDown(monthTab)
    fireEvent.click(monthTab)

    await waitFor(() => {
      expect(getSummary).toHaveBeenCalledWith({ branch: null, period: 'month' })
    })
  })

  it('oculta secciones restringidas y no consulta dashboard_activity para vendedor', async () => {
    useAuthStore.setState({ profile: makeProfile('vendedor') })

    const getSummary = vi.fn(async () =>
      makeSummary({
        scope: 'mine',
        branch: 'Matriz',
        income: null,
        paymentMethods: null,
        sellerRanking: null,
        expensesMonth: null,
      }),
    )
    const getActivity = vi.fn(async () => [])

    renderDashboard({ getSummary, getActivity })

    expect(await screen.findByText('Tus ventas y las de tu cuenta')).toBeInTheDocument()
    expect(screen.queryByText('Ingresos')).not.toBeInTheDocument()
    expect(screen.queryByText('Actividad reciente')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Filtrar por sucursal')).not.toBeInTheDocument()
    expect(getActivity).not.toHaveBeenCalled()
  })

  it('muestra alerta de error y permite reintentar cuando dashboard_summary falla', async () => {
    let attempts = 0
    const getSummary = vi.fn(async () => {
      attempts += 1
      if (attempts === 1) {
        throw new AppException({
          kind: 'server',
          message: 'Error temporal del servidor.',
        })
      }
      return makeSummary()
    })

    renderDashboard({ getSummary, getActivity: vi.fn(async () => []) })

    expect(await screen.findByText('Error temporal del servidor.')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByText('S/. 1,250.00')).toBeInTheDocument()
  })
})
