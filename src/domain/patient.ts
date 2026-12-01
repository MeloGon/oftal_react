import type { Payment } from './finance'
import type { Sale } from './sale'

// Traducción de `PatientModel` (`oftal_web/lib/shared/models/patient_model.dart`).
// Nota: `id` es `string` (NO `number`) porque Postgres usa `bigint` de hasta 19 dígitos
// y JS solo representa enteros exactos hasta 2^53 - 1 (16 dígitos).
export const PATIENT_GENDERS = ['Masculino', 'Femenino', 'Otro'] as const

export type PatientGender = (typeof PATIENT_GENDERS)[number] | ''

export interface Patient {
  readonly id: string
  readonly branch: string
  readonly registerDate: string
  readonly name: string
  readonly birthDate: string
  readonly phone: string
  readonly secondaryPhone: string
  readonly observations: string
  readonly gender: PatientGender
}

export interface CreatePatientInput {
  readonly branch: string
  readonly name: string
  readonly birthDate: string
  readonly phone: string
  readonly secondaryPhone?: string
  readonly observations?: string
  readonly gender?: PatientGender
}

export interface UpdatePatientInput extends CreatePatientInput {
  readonly id: string
}

export interface SearchPatientsTableParams {
  readonly query: string
  readonly page: number
  readonly pageSize: number
  readonly archived: boolean
}

export interface PaginatedResult<T> {
  readonly items: readonly T[]
  readonly total: number
}

export interface PatientWithArchiveState {
  readonly patient: Patient
  readonly archived: boolean
}

/**
 * Nivel del historial del paciente devuelto por `patients-lifecycle` (action: 'resolve'):
 * - `none`: sin medidas ni ventas → se borra directo.
 * - `reviews`: tiene medidas → se borra junto a sus medidas (vendedor requiere supervisor).
 * - `sales`: tiene ventas → nunca se borra, solo se archiva (admin+).
 */
export type PatientLifecycleTier = 'none' | 'reviews' | 'sales'

export interface PatientLifecycleStatus {
  readonly tier: PatientLifecycleTier
  readonly reviewCount: number
  readonly saleCount: number
}

export interface ApplyPatientLifecycleInput {
  readonly id: string
  readonly supervisorEmail?: string
  readonly supervisorPassword?: string
}

export type PatientLifecycleOutcome = 'deleted' | 'archived'

/** Contrato de acceso a datos de pacientes (≈ `PatientRepository` en `oftal_web`). */
export interface PatientsRepository {
  searchTable(params: SearchPatientsTableParams): Promise<PaginatedResult<Patient>>
  getById(id: string): Promise<PatientWithArchiveState | null>
  create(input: CreatePatientInput): Promise<void>
  update(input: UpdatePatientInput): Promise<void>
  resolveLifecycle(id: string): Promise<PatientLifecycleStatus>
  applyLifecycle(input: ApplyPatientLifecycleInput): Promise<PatientLifecycleOutcome>
  restore(id: string): Promise<void>
  getSales(patientId: string, page: number, pageSize: number): Promise<PaginatedResult<Sale>>
  getPayments(patientId: string): Promise<Payment[]>
}
