import { QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { RepositoriesProvider } from '@/app/RepositoriesProvider'
import type { Mount, Patient, Sale, Seller, UserProfile } from '@/domain'
import { createAppQueryClient } from '@/lib/query-client'
import { useAuthStore } from '@/stores/auth-store'
import { useSellStore } from '@/stores/sell-store'
import { createFakeRepositories } from '@/test/fake-repositories'
import { SellPage } from '../routes/SellPage'

const vendorProfile: UserProfile = {
  id: 'u-vendor',
  name: 'Luis Vendedor',
  branchName: 'Matriz',
  role: 'vendedor',
  email: 'luis@optinova.pe',
  canChangeDate: false,
}

const samplePatient: Patient = {
  id: '90071992547409931',
  name: 'MARÍA LÓPEZ',
  branch: 'Matriz',
  registerDate: '2026-11-30',
  birthDate: '',
  phone: '999111222',
  secondaryPhone: '',
  observations: '',
  gender: 'Femenino',
}

const sampleMount: Mount = {
  id: '12345678901234567',
  brand: 'RAY-BAN',
  model: 'RB3025',
  color: 'Dorado',
  description: 'Aviador clásico',
  price: 400,
  branchName: 'Matriz',
  barcode: 'RB-3025',
  stock: 3,
}

const sampleSeller: Seller = { id: 1, name: 'Luis Vendedor' }

beforeEach(() => {
  useSellStore.getState().reset('Matriz')
  useAuthStore.setState({
    status: 'authenticated',
    session: null,
    profile: vendorProfile,
    error: null,
  })
})

describe('SellPage — wizard de 3 pasos con autorización de descuento', () => {
  it('completa los 3 pasos, exige autorización de supervisor al descuento y crea la venta', async () => {
    const authorizeDiscount = vi.fn(async () => undefined)
    const createSale = vi.fn(async (): Promise<Sale> => ({
      id: '7001',
      folio: 'V-007001',
      branch: 'Matriz',
      dateLabel: '2026-11-30',
      updatedDate: '2026-11-30',
      saleDateIso: '2026-11-30',
      patientName: samplePatient.name,
      patientId: samplePatient.id,
      authorName: sampleSeller.name,
      total: 400,
      discount: 50,
      totalWithDiscount: 350,
      paidAmount: 200,
      balanceDue: 150,
    }))

    const repos = createFakeRepositories({
      branches: {
        ...createFakeRepositories().branches,
        async list() {
          return [
            { id: 1, name: 'Matriz', active: true, companyId: 'org-1', companyName: 'Optinova' },
          ]
        },
      },
      patients: {
        ...createFakeRepositories().patients,
        async searchTable() {
          return { items: [samplePatient], total: 1 }
        },
      },
      mounts: {
        ...createFakeRepositories().mounts,
        async searchForSale() {
          return { items: [sampleMount], total: 1 }
        },
      },
      sales: {
        ...createFakeRepositories().sales,
        async listSellers() {
          return [sampleSeller]
        },
        async getBranchesRequiringDiscountAuth() {
          return ['Matriz']
        },
        authorizeDiscount,
        create: createSale,
      },
    })

    const queryClient = createAppQueryClient({ notifyOnError: false })
    render(
      <RepositoriesProvider value={repos}>
        <QueryClientProvider client={queryClient}>
          <MemoryRouter>
            <SellPage />
          </MemoryRouter>
        </QueryClientProvider>
      </RepositoriesProvider>,
    )

    // Paso 1: buscar y seleccionar paciente
    fireEvent.change(screen.getByLabelText('Nombre del paciente'), { target: { value: 'maría' } })
    fireEvent.click(screen.getByRole('button', { name: 'Buscar' }))
    fireEvent.click(await screen.findByRole('button', { name: /MARÍA LÓPEZ/i }))

    fireEvent.click(screen.getByRole('button', { name: /Continuar a productos/i }))

    // Paso 2: buscar armazones y agregar 1 unidad
    fireEvent.click(screen.getByRole('button', { name: 'Buscar' }))
    expect(await screen.findByText('RAY-BAN RB3025')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Agregar' }))

    fireEvent.click(screen.getByRole('button', { name: 'Revisar y confirmar' }))

    // Paso 3: elegir vendedor (directo en store para evitar portal Radix en jsdom) y aplicar descuento
    useSellStore.getState().setSeller(sampleSeller)

    fireEvent.change(screen.getByLabelText('Monto de descuento'), { target: { value: '50' } })

    // Como es vendedor en sucursal con política activa, exige autorización de supervisor
    const askAuthBtn = await screen.findByRole('button', { name: 'Pedir autorización' })
    expect(screen.getByRole('button', { name: /Ver y confirmar/i })).toBeDisabled()

    fireEvent.click(askAuthBtn)
    fireEvent.input(await screen.findByLabelText('Correo del supervisor'), {
      target: { value: 'sup@optinova.pe' },
    })
    fireEvent.input(screen.getByLabelText('Contraseña'), {
      target: { value: 'clave123' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Autorizar descuento' }))

    await waitFor(() => {
      expect(authorizeDiscount).toHaveBeenCalledWith({
        supervisorEmail: 'sup@optinova.pe',
        supervisorPassword: 'clave123',
        amount: 50,
      })
    })
    expect(await screen.findByText('Descuento autorizado por un supervisor')).toBeInTheDocument()

    // Ingresar abono inicial + método de pago Yape
    fireEvent.change(screen.getByLabelText('A cuenta'), { target: { value: '200' } })
    fireEvent.click(screen.getByRole('button', { name: 'Yape' }))

    // Abrir vista previa y confirmar venta
    const previewBtn = screen.getByRole('button', { name: /Ver y confirmar/i })
    expect(previewBtn).toBeEnabled()
    fireEvent.click(previewBtn)

    expect(await screen.findByText('Vista previa de la venta')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar venta' }))

    await waitFor(() => {
      expect(createSale).toHaveBeenCalledWith(
        expect.objectContaining({
          branch: 'Matriz',
          patientId: samplePatient.id,
          sellerName: sampleSeller.name,
          total: 400,
          discount: 50,
          paidAmount: 200,
          paymentMethod: 'yape',
        }),
      )
    })

    // Diálogo de venta creada con folio y botón Imprimir recibo
    expect(await screen.findByText('Venta registrada')).toBeInTheDocument()
    expect(screen.getByText('V-007001')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Imprimir recibo/i })).toBeInTheDocument()
    // Carrito reiniciado tras confirmar
    expect(useSellStore.getState().cart).toHaveLength(0)
  })
})
