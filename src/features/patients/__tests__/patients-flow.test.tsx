import { QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { RepositoriesProvider } from '@/app/RepositoriesProvider'
import type {
  Patient,
  PatientsRepository,
  Review,
  ReviewsRepository,
  UserProfile,
  UserRole,
} from '@/domain'
import { createAppQueryClient } from '@/lib/query-client'
import { useAuthStore } from '@/stores/auth-store'
import { createFakeRepositories } from '@/test/fake-repositories'
import { PatientDetailPage } from '../routes/PatientDetailPage'
import { SearchPatientPage } from '../routes/SearchPatientPage'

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

const samplePatient: Patient = {
  id: '90071992547409931',
  name: 'MARÍA FERNANDA LÓPEZ',
  branch: 'Matriz',
  registerDate: '2026-11-30',
  birthDate: '1992-05-14',
  phone: '999123456',
  secondaryPhone: '',
  observations: 'USA LENTES PERMANENTES',
  gender: 'Femenino',
}

const sampleReview: Review = {
  id: '8001',
  patientId: samplePatient.id,
  patientName: samplePatient.name,
  branchName: 'Matriz',
  date: '2026-11-30',
  reasonConsult: 'Control anual',
  clinicHistory: null,
  graduationType: 'Monofocal',
  optometricDiagnosis: 'Miopía leve',
  odEsf: '-1.25',
  odCil: '-0.50',
  odEje: '180°',
  odAv: '20/20',
  oiEsf: '-1.00',
  oiCil: '0.00',
  oiEje: '',
  oiAv: '20/20',
  add: '+1.50',
  dip: '62',
  odCbLc: null,
  odDiamLc: null,
  oiCbLc: null,
  oiDiamLc: null,
  avSinRxOdLejos: null,
  avSinRxOiLejos: null,
  cvOdLejos: null,
  cvOiLejos: null,
  avSinRxOdCerca: null,
  avSinRxOiCerca: null,
  avConRxOdCerca: null,
  avConRxOiCerca: null,
  observations: 'Revisar en 1 año',
}

beforeEach(() => {
  useAuthStore.setState({
    status: 'authenticated',
    session: null,
    profile: makeProfile('admin'),
    error: null,
  })
})

describe('features/patients', () => {
  it('lista pacientes, busca con debounce y crea un paciente nuevo validado con zod', async () => {
    const searchTable = vi.fn(async () => ({
      items: [samplePatient],
      total: 1,
    }))
    const create = vi.fn(async () => undefined)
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
        searchTable,
        create,
      },
    })

    const queryClient = createAppQueryClient({ notifyOnError: false })
    render(
      <RepositoriesProvider value={repos}>
        <QueryClientProvider client={queryClient}>
          <MemoryRouter>
            <SearchPatientPage />
          </MemoryRouter>
        </QueryClientProvider>
      </RepositoriesProvider>,
    )

    expect(await screen.findByText('MARÍA FERNANDA LÓPEZ')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ver archivados' })).toBeInTheDocument()

    // Búsqueda con debounce
    fireEvent.change(screen.getByLabelText('Buscar paciente'), {
      target: { value: 'garcia' },
    })
    await waitFor(
      () => {
        expect(searchTable).toHaveBeenCalledWith({
          query: 'garcia',
          page: 1,
          pageSize: 25,
          archived: false,
        })
      },
      { timeout: 1500 },
    )

    // Abrir diálogo "Agregar paciente" y probar validación + guardado
    fireEvent.click(screen.getByRole('button', { name: 'Agregar paciente' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Guardar paciente' }))
    expect(await screen.findByText('Escribe el nombre del paciente.')).toBeInTheDocument()
    expect(create).not.toHaveBeenCalled()

    fireEvent.input(screen.getByLabelText('Apellidos y nombres *'), {
      target: { value: 'Carlos Mendoza' },
    })
    fireEvent.input(screen.getByLabelText('Teléfono *'), {
      target: { value: '987654321' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar paciente' }))

    await waitFor(() => {
      expect(create).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Carlos Mendoza',
          phone: '987654321',
          branch: 'Matriz',
        }),
      )
    })
  })

  it('muestra la ficha del paciente con revisiones Rx, agrega medida con ±0.25 y exige supervisor a vendedor con medidas', async () => {
    useAuthStore.setState({ profile: makeProfile('vendedor') })

    const createReview = vi.fn(async () => undefined)
    const resolveLifecycle = vi.fn(async () => ({
      tier: 'reviews' as const,
      reviewCount: 1,
      saleCount: 0,
    }))
    const applyLifecycle = vi.fn(async () => 'deleted' as const)

    const patientsRepo: PatientsRepository = {
      ...createFakeRepositories().patients,
      async getById() {
        return { patient: samplePatient, archived: false }
      },
      resolveLifecycle,
      applyLifecycle,
      async getSales() {
        return {
          items: [
            {
              id: '501',
              folio: 'V-000501',
              branch: 'Matriz',
              dateLabel: '2026-11-30',
              updatedDate: '2026-11-30',
              saleDateIso: '2026-11-30',
              patientName: samplePatient.name,
              patientId: samplePatient.id,
              authorName: 'Ana Pérez',
              total: 600,
              discount: 0,
              totalWithDiscount: 600,
              paidAmount: 200,
              balanceDue: 400,
            },
          ],
          total: 1,
        }
      },
      async getPayments() {
        return [
          {
            id: 1,
            saleId: '501',
            amount: 200,
            paymentDate: '2026-11-30',
            paymentMethod: 'yape',
            registeredBy: 'user-1',
            registeredByName: 'Ana Pérez',
            notes: null,
            createdAt: null,
            paymentType: 'nueva_venta',
          },
        ]
      },
    }

    const reviewsRepo: ReviewsRepository = {
      ...createFakeRepositories().reviews,
      async listByPatient() {
        return [sampleReview]
      },
      create: createReview,
    }

    const queryClient = createAppQueryClient({ notifyOnError: false })
    render(
      <RepositoriesProvider
        value={createFakeRepositories({ patients: patientsRepo, reviews: reviewsRepo })}
      >
        <QueryClientProvider client={queryClient}>
          <MemoryRouter initialEntries={[`/dashboard/search-patient/${samplePatient.id}`]}>
            <Routes>
              <Route path="/dashboard/search-patient/:id" element={<PatientDetailPage />} />
              <Route path="/dashboard/search-patient" element={<p>Listado pacientes</p>} />
            </Routes>
          </MemoryRouter>
        </QueryClientProvider>
      </RepositoriesProvider>,
    )

    // Ficha + tabla Rx de la revisión
    expect(await screen.findByText('MARÍA FERNANDA LÓPEZ')).toBeInTheDocument()
    expect(await screen.findByText('-1.25')).toBeInTheDocument()
    expect(screen.getByText('Miopía leve')).toBeInTheDocument()

    // Agregar medida probando el botón ±0.25 en OD ESF
    fireEvent.click(screen.getByRole('button', { name: 'Agregar medida' }))
    const stepDown = await screen.findByRole('button', { name: 'Disminuir OD ESF en 0.25' })
    fireEvent.click(stepDown)
    expect(screen.getByLabelText('OD ESF')).toHaveValue('-0.25')

    fireEvent.click(screen.getByRole('button', { name: 'Guardar medida' }))
    await waitFor(() => {
      expect(createReview).toHaveBeenCalledWith(
        expect.objectContaining({
          patientId: samplePatient.id,
          odEsf: '-0.25',
        }),
      )
    })

    // Vendedor intentando eliminar paciente con medidas -> abre diálogo de autorización de supervisor
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar…' }))
    expect(await screen.findByText('Autorización de supervisor')).toBeInTheDocument()

    fireEvent.input(screen.getByLabelText('Correo del supervisor'), {
      target: { value: 'sup@optinova.pe' },
    })
    fireEvent.input(screen.getByLabelText('Contraseña'), {
      target: { value: 'clave123' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Autorizar y eliminar' }))

    await waitFor(() => {
      expect(applyLifecycle).toHaveBeenCalledWith({
        id: samplePatient.id,
        supervisorEmail: 'sup@optinova.pe',
        supervisorPassword: 'clave123',
      })
    })
  })
})
