import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { RepositoriesProvider } from '@/app/RepositoriesProvider'
import type { UserProfile } from '@/domain'
import type { Repositories } from '@/infrastructure'
import { useAuthStore } from '@/stores/auth-store'
import { createFakeRepositories } from '@/test/fake-repositories'
import { PaymentsReportPage } from '../routes/PaymentsReportPage'
import { SalesBySellerPage } from '../routes/SalesBySellerPage'
import { SellerSalesPage } from '../routes/SellerSalesPage'

function renderReportsApp(initialEntries: string[], repos: Repositories, profile: UserProfile) {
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
        <MemoryRouter initialEntries={initialEntries}>
          <Routes>
            <Route path="/dashboard/settings/payments-report" element={<PaymentsReportPage />} />
            <Route path="/dashboard/settings/sales-by-seller" element={<SalesBySellerPage />} />
            <Route path="/dashboard/settings/sales-by-seller/:name" element={<SellerSalesPage />} />
          </Routes>
        </MemoryRouter>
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

describe('Reports pages', () => {
  it('PaymentsReportPage: muestra KPIs, secciones agrupadas y fija la sucursal para supervisor', async () => {
    const getPaymentsReport = vi.fn(async () => ({
      payments: [
        {
          id: 'p-1',
          saleId: 'sale-1',
          amount: 400,
          paymentDate: '2026-12-03',
          paymentMethod: 'efectivo',
          notes: null,
          createdAt: null,
          patientName: 'María López',
          saleFolio: 'F-1001',
          branchName: 'Matriz',
          paymentType: 'nueva_venta' as const,
          saleTotal: 400,
          balanceDue: 0,
        },
        {
          id: 'p-2',
          saleId: 'sale-2',
          amount: 150,
          paymentDate: '2026-12-03',
          paymentMethod: 'yape',
          notes: null,
          createdAt: null,
          patientName: 'Carlos Ruiz',
          saleFolio: 'F-0990',
          branchName: 'Matriz',
          paymentType: 'abono_saldo' as const,
          saleTotal: 300,
          balanceDue: 50,
        },
      ],
      expenses: [
        {
          id: 'e-1',
          date: '2026-12-03',
          categoryId: 1,
          categoryName: 'Servicios',
          categoryColor: '#10B981',
          description: 'Pago de agua',
          amount: 100,
          paymentMethod: 'efectivo',
          receipt: null,
          branchName: 'Matriz',
          registeredBy: 'Ana',
          notes: null,
          createdAt: null,
        },
      ],
    }))

    const repos = createFakeRepositories({
      reports: {
        ...createFakeRepositories().reports,
        getPaymentsReport,
      },
    })

    renderReportsApp(['/dashboard/settings/payments-report'], repos, {
      id: 'sup-1',
      name: 'Ana Supervisor',
      branchName: 'Matriz',
      role: 'supervisor',
      email: 'ana@optinova.pe',
      canChangeDate: true,
    })

    // Ingresos 550, Egresos 100, Neto 450
    expect(await screen.findByText('María López')).toBeInTheDocument()
    expect(screen.getByText('S/. 550.00')).toBeInTheDocument()
    expect(screen.getByText('S/. 450.00')).toBeInTheDocument()
    expect(screen.getByText('Efectivo: S/. 400.00')).toBeInTheDocument()
    expect(screen.getByText('Yape: S/. 150.00')).toBeInTheDocument()
    expect(screen.getByText('Servicios: S/. 100.00')).toBeInTheDocument()
    expect(screen.getByText('Pago de agua')).toBeInTheDocument()

    // Supervisor no ve selector de sucursales (ve caja fija con su sucursal)
    expect(screen.queryByRole('combobox', { name: 'Sucursal' })).not.toBeInTheDocument()
  })

  it('SalesBySellerPage y SellerSalesPage: calcula comisiones, navega al detalle y abre una venta', async () => {
    const repos = createFakeRepositories({
      reports: {
        ...createFakeRepositories().reports,
        getSalesBySellerSummary: async () => [
          {
            name: 'Mitzi',
            salesCount: 2,
            total: 1000,
            paidAmount: 800,
            balanceDue: 200,
          },
        ],
        getSalesBySellerDetail: async () => ({
          sales: [
            {
              id: 'sale-10',
              folio: 'F-2020',
              branch: 'Matriz',
              dateLabel: '2026-12-02',
              updatedDate: '2026-12-02',
              saleDateIso: '2026-12-02',
              patientName: 'Lucía Díaz',
              patientId: '90071992547409931',
              authorName: 'Mitzi',
              total: 600,
              discount: 0,
              totalWithDiscount: 600,
              paidAmount: 400,
              balanceDue: 200,
            },
          ],
          totalCount: 1,
          total: 600,
          paidAmount: 400,
          balanceDue: 200,
        }),
      },
      sales: {
        ...createFakeRepositories().sales,
        getDetails: async () => [
          {
            id: 'item-1',
            saleId: 'sale-10',
            folioSale: 'F-2020',
            dateLabel: '2026-12-02',
            updatedDate: '2026-12-02',
            patientName: 'Lucía Díaz',
            resinId: null,
            description: 'Lente Monofocal',
            design: null,
            line: null,
            material: null,
            technology: null,
            serie: null,
            text: null,
            quantity: '1',
            price: 600,
            mountId: null,
            mount: null,
            mountBrand: null,
            mountModel: null,
            mountColor: null,
            mountQuantity: null,
            mountPrice: null,
            mountText: null,
          },
        ],
      },
    })

    renderReportsApp(['/dashboard/settings/sales-by-seller?year=2026&month=12'], repos, {
      id: 'adm-1',
      name: 'Admin',
      branchName: 'Matriz',
      role: 'admin',
      email: 'admin@optinova.pe',
      canChangeDate: true,
    })

    expect(await screen.findByText('Mitzi')).toBeInTheDocument()

    // Abrir simulador de comisiones y calcular 5% de 1000 = S/. 50.00
    fireEvent.click(screen.getByRole('button', { name: 'Calcular comisiones' }))
    expect(await screen.findByText('Cálculo de comisiones')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Porcentaje (%)'), { target: { value: '5' } })
    expect(screen.getAllByText('S/. 50.00').length).toBeGreaterThanOrEqual(2)
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar' }))

    // Navegar al detalle de Mitzi
    fireEvent.click(screen.getByRole('link', { name: 'Mitzi' }))
    expect(await screen.findByText('Lucía Díaz')).toBeInTheDocument()
    expect(screen.getByText(/Diciembre 2026/)).toBeInTheDocument()

    // Abrir detalle de la venta F-2020
    fireEvent.click(screen.getByRole('button', { name: 'F-2020' }))
    expect(await screen.findByText('Lente Monofocal')).toBeInTheDocument()
  })
})
