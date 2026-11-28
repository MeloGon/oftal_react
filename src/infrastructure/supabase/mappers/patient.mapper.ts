import { z } from 'zod'
import type { Patient, PatientGender } from '@/domain'
import { mapSupabaseError } from '../error-mapper'

/**
 * Columnas que se piden de `pacientes`.
 * CRÍTICO: `id:id::text` pide el `bigint` como texto desde Postgres para que JSON.parse
 * en JavaScript no redondee IDs de 17+ dígitos (límite exacto de JS: 2^53 - 1).
 */
export const PATIENT_COLUMNS =
  'id:id::text, nombre, sucursal, telefono, telefono_secundario, genero, observaciones, fecha_registro, fecha_nacimiento'

const VALID_GENDERS = ['Masculino', 'Femenino', 'Otro'] as const

const patientRowSchema = z.object({
  id: z.string().min(1),
  nombre: z.string().nullable().optional(),
  sucursal: z.string().nullable().optional(),
  telefono: z.string().nullable().optional(),
  telefono_secundario: z.string().nullable().optional(),
  genero: z.string().nullable().optional(),
  observaciones: z.string().nullable().optional(),
  fecha_registro: z.string().nullable().optional(),
  fecha_nacimiento: z.string().nullable().optional(),
})

function normalizeGender(value: string | null | undefined): PatientGender {
  if (value && VALID_GENDERS.some((gender) => gender === value)) {
    // Ya validamos pertenencia al conjunto exacto `VALID_GENDERS`.
    return value as PatientGender
  }
  return ''
}

export function mapPatientRowToDomain(raw: unknown): Patient {
  const parsed = patientRowSchema.safeParse(raw)
  if (!parsed.success) {
    throw mapSupabaseError(parsed.error, 'El paciente recibido no tiene el formato esperado.')
  }

  const row = parsed.data
  return {
    id: row.id,
    name: row.nombre ?? '',
    branch: row.sucursal ?? '',
    phone: row.telefono ?? '',
    secondaryPhone: row.telefono_secundario ?? '',
    gender: normalizeGender(row.genero),
    observations: row.observaciones ?? '',
    registerDate: row.fecha_registro ?? '',
    birthDate: row.fecha_nacimiento ?? '',
  }
}
