// Traducción de `PatientModel` (`oftal_web/lib/shared/models/patient_model.dart`).
// Nota: `id` es `string` (NO `number`) porque Postgres usa `bigint` de hasta 19 dígitos
// y JS solo representa enteros exactos hasta 2^53 - 1 (16 dígitos).
export type PatientGender = 'Masculino' | 'Femenino' | 'Otro' | ''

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

export interface UpdatePatientInput extends Partial<CreatePatientInput> {
  readonly id: string
}
