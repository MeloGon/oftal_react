import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { RepositoriesProvider } from '@/app/RepositoriesProvider'
import type { Expense, ExpenseCategory } from '@/domain'
import type { Repositories } from '@/infrastructure'
import { useAuthStore } from '@/stores/auth-store'
import { createFakeRepositories } from '@/test/fake-repositories'
import { ExpensesPage } from '../routes/ExpensesPage'

const sampleCategories: ExpenseCategory[] = [
  { id: 1, name: 'Servicios', color: '#10B981' },
  { id: 2, name: 'Insumos', color: '#6366F1' },
]

const sampleExpenses: Expense[] = [
  {
    id: 'exp-1',
    date: '2026-12-03',
    categoryId: 1,
    categoryName: 'Servicios',
    categoryColor: '#10B981',
    description: 'Pago de luz',
    amount: 180.5,
    paymentMethod: 'transferencia',
    receipt: 'F001-99',
    branchName: 'Matriz',
    registeredBy: 'Ana Pérez',
    notes: null,
    createdAt: '2026-12-03T10:00:00Z',
  },
  {
    id: 'exp-2',
    date: '2026-12-02',
    categoryId: null,
    categoryName: null,
    categoryColor: null,
    description: 'Caja chica',
    amount: 50,
    paymentMethod: 'efectivo',
    receipt: null,
    branchName: null,
    registeredBy: 'Luis',
    notes: null,
    createdAt: '2026-12-02T09:00:00Z',
  },
]

function renderExpensesPage(repos: Repositories) {
  useAuthStore.setState({
    status: 'authenticated',
    session: { accessToken: 'tok', userId: 'u-1', email: 'ana@optinova.pe', expiresAt: null },
    profile: {
      id: 'u-1',
      name: 'Ana Pérez',
      branchName: 'Matriz',
      role: 'vendedor',
      email: 'ana@optinova.pe',
      canChangeDate: false,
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
      <RepositoriesProvider value={repos}>
        <ExpensesPage />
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

describe('ExpensesPage', () => {
  it('lista egresos con KPIs, valida y crea un egreso nuevo, edita y elimina uno existente', async () => {
    const createExpense = vi.fn(async () => undefined)
    const updateExpense = vi.fn(async () => undefined)
    const deleteExpense = vi.fn(async () => undefined)

    const repos = createFakeRepositories({
      branches: {
        ...createFakeRepositories().branches,
        list: async () => [
          { id: 1, name: 'Matriz', active: true, companyId: 'org-1', companyName: 'Optinova' },
        ],
      },
      expenses: {
        ...createFakeRepositories().expenses,
        searchTable: async () => ({ items: sampleExpenses, total: 2 }),
        listCategories: async () => sampleCategories,
        create: createExpense,
        update: updateExpense,
        delete: deleteExpense,
      },
    })

    renderExpensesPage(repos)

    // KPIs y filas cargadas
    expect(await screen.findByText('Pago de luz')).toBeInTheDocument()
    expect(screen.getByText('S/. 230.50')).toBeInTheDocument()
    expect(screen.getByText('Global')).toBeInTheDocument()

    // Abrir diálogo "Nuevo egreso" y probar validación zod
    fireEvent.click(screen.getByRole('button', { name: 'Nuevo egreso' }))
    expect(await screen.findByRole('heading', { name: 'Nuevo egreso' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Registrar' }))
    expect(await screen.findByText('Ingresa un monto.')).toBeInTheDocument()
    expect(screen.getByText('Describe el gasto.')).toBeInTheDocument()

    // Completar y enviar
    fireEvent.change(screen.getByLabelText('Monto *'), { target: { value: '95.25' } })
    fireEvent.change(screen.getByLabelText('Descripción *'), {
      target: { value: 'Servicio de internet' },
    })
    fireEvent.change(screen.getByLabelText('Comprobante (opcional)'), {
      target: { value: 'B001-44' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Registrar' }))

    await waitFor(() => {
      expect(createExpense).toHaveBeenCalledWith(
        expect.objectContaining({
          amount: 95.25,
          description: 'Servicio de internet',
          receipt: 'B001-44',
          paymentMethod: 'efectivo',
          branchName: null,
          registeredBy: 'Ana Pérez',
        }),
      )
    })

    // Editar "Pago de luz"
    fireEvent.click(screen.getByRole('button', { name: 'Editar egreso Pago de luz' }))
    expect(await screen.findByRole('heading', { name: 'Editar egreso' })).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Descripción *'), {
      target: { value: 'Pago de luz noviembre' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    await waitFor(() => {
      expect(updateExpense).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'exp-1',
          description: 'Pago de luz noviembre',
          amount: 180.5,
        }),
      )
    })

    // Eliminar "Caja chica"
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar egreso Caja chica' }))
    expect(await screen.findByText('¿Eliminar este egreso?')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar egreso' }))

    await waitFor(() => {
      expect(deleteExpense).toHaveBeenCalledWith('exp-2')
    })
  })

  it('permite crear y eliminar categorías desde el diálogo de Categorías', async () => {
    const createCategory = vi.fn(async () => undefined)
    const deleteCategory = vi.fn(async () => undefined)

    const repos = createFakeRepositories({
      expenses: {
        ...createFakeRepositories().expenses,
        searchTable: async () => ({ items: sampleExpenses, total: 2 }),
        listCategories: async () => sampleCategories,
        createCategory,
        deleteCategory,
      },
    })

    renderExpensesPage(repos)

    expect(await screen.findByText('Pago de luz')).toBeInTheDocument()

    // Abrir diálogo de categorías
    fireEvent.click(screen.getByRole('button', { name: 'Categorías' }))
    expect(await screen.findByText('Gestionar categorías')).toBeInTheDocument()
    expect(screen.getByText('Servicios')).toBeInTheDocument()

    // Crear nueva categoría
    fireEvent.click(screen.getByRole('button', { name: 'Nueva categoría' }))
    fireEvent.change(screen.getByLabelText('Nombre *'), {
      target: { value: 'Mantenimiento' },
    })
    fireEvent.click(screen.getByRole('radio', { name: 'Color #EF4444' }))
    fireEvent.click(screen.getByRole('button', { name: 'Agregar' }))

    await waitFor(() => {
      expect(createCategory).toHaveBeenCalledWith({
        name: 'Mantenimiento',
        color: '#EF4444',
      })
    })

    // Eliminar categoría "Insumos"
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar categoría Insumos' }))
    expect(await screen.findByText('¿Eliminar «Insumos»?')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar categoría' }))

    await waitFor(() => {
      expect(deleteCategory).toHaveBeenCalledWith(2)
    })
  })
})
