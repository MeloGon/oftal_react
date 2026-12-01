import { z } from 'zod'
import { PATIENT_GENDERS, type PatientGender, type Review } from '@/domain'

const PHONE_DIGITS_REGEX = /^\d{6,15}$/

function isValidPhone(value: string, required: boolean): boolean {
  const digits = value.replace(/[\s\-()+]/g, '')
  if (digits.length === 0) return !required
  return PHONE_DIGITS_REGEX.test(digits)
}

const genderSchema = z.union([z.enum(PATIENT_GENDERS), z.literal('')])

/**
 * Esquema para crear un paciente (≈ `add_patient_dialog.dart`).
 * Exige teléfono válido de 6 a 15 dígitos; al editar no se fuerza por compatibilidad con datos viejos.
 */
export const createPatientSchema = z.object({
  name: z.string().trim().min(1, 'Escribe el nombre del paciente.'),
  phone: z
    .string()
    .trim()
    .refine((value) => isValidPhone(value, true), {
      message: 'Escribe un teléfono válido (de 6 a 15 dígitos).',
    }),
  secondaryPhone: z
    .string()
    .trim()
    .refine((value) => isValidPhone(value, false), {
      message: 'Escribe un teléfono válido (de 6 a 15 dígitos).',
    }),
  gender: genderSchema,
  birthDate: z.string().trim(),
  branch: z.string().trim().min(1, 'Elige una sucursal.'),
  observations: z.string().trim(),
})

export const editPatientSchema = z.object({
  name: z.string().trim().min(1, 'Escribe el nombre del paciente.'),
  phone: z.string().trim(),
  secondaryPhone: z.string().trim(),
  gender: genderSchema,
  birthDate: z.string().trim(),
  branch: z.string().trim().min(1, 'Elige una sucursal.'),
  observations: z.string().trim(),
})

export type PatientFormValues = {
  name: string
  phone: string
  secondaryPhone: string
  gender: PatientGender
  birthDate: string
  branch: string
  observations: string
}

const shortText = z.string().max(40, 'Máximo 40 caracteres.')
const mediumText = z.string().max(120, 'Máximo 120 caracteres.')
const longText = z.string().max(1000, 'Máximo 1000 caracteres.')

/**
 * Esquema para agregar o editar una medida/revisión (≈ `measure_fields.dart` + `review_form_controllers.dart`).
 */
export const reviewFormSchema = z.object({
  date: z.string().min(1, 'Elige la fecha de la revisión.'),
  reasonConsult: mediumText,
  clinicHistory: longText,
  graduationType: mediumText,
  optometricDiagnosis: mediumText,
  odEsf: shortText,
  odCil: shortText,
  odEje: shortText,
  odAv: shortText,
  oiEsf: shortText,
  oiCil: shortText,
  oiEje: shortText,
  oiAv: shortText,
  add: shortText,
  dip: shortText,
  odCbLc: shortText,
  odDiamLc: shortText,
  oiCbLc: shortText,
  oiDiamLc: shortText,
  avSinRxOdLejos: shortText,
  avSinRxOiLejos: shortText,
  cvOdLejos: shortText,
  cvOiLejos: shortText,
  avSinRxOdCerca: shortText,
  avSinRxOiCerca: shortText,
  avConRxOdCerca: shortText,
  avConRxOiCerca: shortText,
  observations: longText,
})

export type ReviewFormValues = z.infer<typeof reviewFormSchema>

export function getTodayIsoDate(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function getReviewDefaultValues(review?: Review | null): ReviewFormValues {
  return {
    date: review?.date || getTodayIsoDate(),
    reasonConsult: review?.reasonConsult ?? '',
    clinicHistory: review?.clinicHistory ?? '',
    graduationType: review?.graduationType ?? '',
    optometricDiagnosis: review?.optometricDiagnosis ?? '',
    odEsf: review?.odEsf ?? '',
    odCil: review?.odCil ?? '',
    odEje: review?.odEje ?? '',
    odAv: review?.odAv ?? '',
    oiEsf: review?.oiEsf ?? '',
    oiCil: review?.oiCil ?? '',
    oiEje: review?.oiEje ?? '',
    oiAv: review?.oiAv ?? '',
    add: review?.add ?? '',
    dip: review?.dip ?? '',
    odCbLc: review?.odCbLc ?? '',
    odDiamLc: review?.odDiamLc ?? '',
    oiCbLc: review?.oiCbLc ?? '',
    oiDiamLc: review?.oiDiamLc ?? '',
    avSinRxOdLejos: review?.avSinRxOdLejos ?? '',
    avSinRxOiLejos: review?.avSinRxOiLejos ?? '',
    cvOdLejos: review?.cvOdLejos ?? '',
    cvOiLejos: review?.cvOiLejos ?? '',
    avSinRxOdCerca: review?.avSinRxOdCerca ?? '',
    avSinRxOiCerca: review?.avSinRxOiCerca ?? '',
    avConRxOdCerca: review?.avConRxOdCerca ?? '',
    avConRxOiCerca: review?.avConRxOiCerca ?? '',
    observations: review?.observations ?? '',
  }
}

/** Credenciales de supervisor para borrar un paciente con medidas siendo vendedor. */
export const supervisorAuthSchema = z.object({
  email: z.string().trim().min(1, 'Ingresa el correo del supervisor.').email('Correo inválido.'),
  password: z.string().min(1, 'Ingresa la contraseña.'),
})

export type SupervisorAuthValues = z.infer<typeof supervisorAuthSchema>
