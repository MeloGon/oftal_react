import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { RepositoriesProvider } from '@/app/RepositoriesProvider'
import { TooltipProvider } from '@/components/ui/tooltip'
import type { Payment, Sale, SaleItem, UserProfile } from '@/domain'
import type { Repositories } from '@/infrastructure'
import { useAuthStore } from '@/stores/auth-store'
import { createFakeRepositories } from '@/test/fake-repositories'
import { SalesHistoryPage } from '../routes/SalesHistoryPage'

const firstSale: Sale = {
  id: 'sale-1',
  folio: 'F-1001',
  branch: 'Matriz',
  dateLabel: '2026-11-30',
  updatedDate: '2026-11-30',
  saleDateIso: '2026-11-30',
  patientName: 'María López',
  patientId: '90071992547409931',
  authorName: 'Mitzi',
  total: 500,
  discount: 50,
  totalWithDiscount: 450,
  paidAmount: 200,
  balanceDue: 250,
}

const secondSale: Sale = {
  id: 'sale-2',
  folio: 'F-1002',
  branch: 'Norte',
  dateLabel: '2026-11-29',
  updatedDate: '2026-11-29',
  saleDateIso: '2026-11-29',
  patientName: 'Carlos Pérez',
  patientId: '90071992547409932',
  authorName: 'Luis',
  total: 300,
  discount: 0,
  totalWithDiscount: 300,
  paidAmount: 300,
  balanceDue: 0,
}

const sampleSales: Sale[] = [firstSale, secondSale]

const sampleItems: SaleItem[] = [
  {
    id: '176374891234567890',
    saleId: 'sale-1',
    folioSale: 'F-1001',
    dateLabel: '2026-11-30',
    updatedDate: '2026-11-30',
    patientName: 'María López',
    resinId: null,
    description: null,
    design: null,
    line: null,
    material: null,
    technology: null,
    serie: null,
    text: null,
    quantity: null,
    price: null,
    mountId: '12345678901234567',
    mount: null,
    mountBrand: 'Ray-Ban',
    mountModel: 'RB5228',
    mountColor: 'Negro',
    mountQuantity: '1',
    mountPrice: 500,
    mountText: null,
  },
]

const samplePayments: Payment[] = [
  {
    id: 10,
    saleId: 'sale-1',
    amount: 200,
    paymentDate: '2026-11-30',
    paymentMethod: 'yape',
    registeredBy: 'u-1',
    registeredByName: 'Mitzi',
    notes: null,
    createdAt: null,
    paymentType: 'nueva_venta',
  },
]

function openRowMenu(ariaLabel: string) {
  const trigger = screen.getByRole('button', { name: ariaLabel })
  fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false })
  fireEvent.click(trigger)
}

function renderPage(repos: Repositories, profile: UserProfile) {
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
          <MemoryRouter initialEntries={['/dashboard/sales-history']}>
            <SalesHistoryPage />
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

describe('SalesHistoryPage', () => {
  it('filtra ventas, muestra detalle con ítems/pagos, registra abono, cambia fecha y elimina como supervisor', async () => {
    const searchTable = vi.fn(async (filters) => {
      const filtered = sampleSales.filter((s) => {
        if (filters.status === 'balance') return s.balanceDue > 0
        if (filters.status === 'paid') return s.balanceDue === 0
        if (filters.query) {
          const q = filters.query.toLowerCase()
          return s.patientName.toLowerCase().includes(q) || s.folio.toLowerCase().includes(q)
        }
        return true
      })
      return { items: filtered, total: filtered.length }
    })
    const registerPayment = vi.fn(async () => undefined)
    const updateDate = vi.fn(async () => undefined)
    const deleteSale = vi.fn(async () => undefined)

    const repos = createFakeRepositories({
      branches: {
        ...createFakeRepositories().branches,
        list: async () => [
          { id: 1, name: 'Matriz', active: true, companyId: 'org-1', companyName: 'Optinova' },
        ],
      },
      appConfig: {
        getAll: async () => ({ feature_change_date: 'true' }),
      },
      sales: {
        ...createFakeRepositories().sales,
        searchTable,
        countByStatus: async () => ({ all: 2, balance: 1, paid: 1 }),
        listSaleSellers: async () => [{ name: 'Mitzi', salesCount: 12 }],
        getDetails: async () => sampleItems,
        updateDate,
        delete: deleteSale,
      },
      payments: {
        listBySale: async () => samplePayments,
        registerPayment,
      },
    })

    renderPage(repos, {
      id: 'sup-1',
      name: 'Ana Supervisor',
      branchName: 'Matriz',
      role: 'supervisor',
      email: 'ana@optinova.pe',
      canChangeDate: false,
    })

    // Carga inicial con ambas ventas
    expect(await screen.findByText('María López')).toBeInTheDocument()
    expect(screen.getByText('Carlos Pérez')).toBeInTheDocument()

    // Filtrar por estado "Con saldo" (Radix Tabs responde a mouseDown + click)
    const balanceTab = screen.getByRole('tab', { name: /Con saldo/i })
    fireEvent.mouseDown(balanceTab)
    fireEvent.click(balanceTab)

    await waitFor(() => {
      expect(screen.queryByText('Carlos Pérez')).not.toBeInTheDocument()
    })

    // Abrir detalle de la venta F-1001
    fireEvent.click(screen.getByRole('button', { name: 'Ver detalle de venta F-1001' }))
    expect(await screen.findByText('Ray-Ban RB5228')).toBeInTheDocument()
    expect(screen.getByText('Yape')).toBeInTheDocument()

    // Desde el detalle, pasar a Registrar pago
    fireEvent.click(screen.getByRole('button', { name: 'Registrar pago' }))
    expect(await screen.findByText('Registrar abono')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Importe *'), { target: { value: '100' } })
    fireEvent.click(screen.getByRole('radio', { name: 'Tarjeta' }))
    fireEvent.click(screen.getByRole('button', { name: /Registrar S\/\. 100\.00/i }))

    await waitFor(() => {
      expect(registerPayment).toHaveBeenCalledWith(
        expect.objectContaining({
          saleId: 'sale-1',
          amount: 100,
          method: 'tarjeta',
        }),
      )
    })

    // Abrir menú contextual para Cambiar fecha
    openRowMenu('Más acciones para venta F-1001')
    fireEvent.click(await screen.findByRole('menuitem', { name: /Cambiar fecha/i }))
    expect(await screen.findByText('Cambiar fecha')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Fecha nueva *'), { target: { value: '2026-11-25' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    await waitFor(() => {
      expect(updateDate).toHaveBeenCalledWith('sale-1', '2026-11-25')
    })

    // Eliminar como supervisor (confirmación directa con AlertDialog, sin credenciales)
    openRowMenu('Más acciones para venta F-1001')
    fireEvent.click(await screen.findByRole('menuitem', { name: /Eliminar venta/i }))
    expect(await screen.findByText('¿Eliminar esta venta?')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Eliminar venta' }))
    await waitFor(() => {
      expect(deleteSale).toHaveBeenCalledWith({ saleId: 'sale-1' })
    })
  })

  it('oculta cambiar fecha a vendedor sin permiso y exige autorización de supervisor para eliminar', async () => {
    const deleteSale = vi.fn(async () => undefined)

    const repos = createFakeRepositories({
      appConfig: {
        getAll: async () => ({ feature_change_date: 'true' }),
      },
      sales: {
        ...createFakeRepositories().sales,
        searchTable: async () => ({ items: [firstSale], total: 1 }),
        countByStatus: async () => ({ all: 1, balance: 1, paid: 0 }),
        delete: deleteSale,
      },
    })

    renderPage(repos, {
      id: 'vend-1',
      name: 'Mitzi',
      branchName: 'Matriz',
      role: 'vendedor',
      email: 'mitzi@optinova.pe',
      canChangeDate: false,
    })

    expect(await screen.findByText('María López')).toBeInTheDocument()

    openRowMenu('Más acciones para venta F-1001')
    expect(await screen.findByRole('menuitem', { name: /Eliminar venta/i })).toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: /Cambiar fecha/i })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('menuitem', { name: /Eliminar venta/i }))
    expect(await screen.findByText('Autorización de supervisor')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Correo del supervisor'), {
      target: { value: 'sup@optinova.pe' },
    })
    fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'secreta123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Autorizar y eliminar' }))

    await waitFor(() => {
      expect(deleteSale).toHaveBeenCalledWith({
        saleId: 'sale-1',
        supervisorEmail: 'sup@optinova.pe',
        supervisorPassword: 'secreta123',
      })
    })
  })
})
