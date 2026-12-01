import { FunctionsHttpError } from '@supabase/supabase-js'
import { z } from 'zod'
import {
  AppException,
  type ApplyPatientLifecycleInput,
  type CreatePatientInput,
  type PaginatedResult,
  type Patient,
  type PatientLifecycleOutcome,
  type PatientLifecycleStatus,
  type PatientsRepository,
  type PatientWithArchiveState,
  type Payment,
  type Sale,
  type SearchPatientsTableParams,
  type UpdatePatientInput,
} from '@/domain'
import { escapeLike } from '@/lib/escape-like'
import { getSupabaseClient } from './client'
import { mapSupabaseError } from './error-mapper'
import { mapPatientRowToDomain, PATIENT_COLUMNS } from './mappers/patient.mapper'
import { mapPaymentRowToDomain } from './mappers/payment.mapper'
import { mapSaleRowToDomain, SALE_COLUMNS } from './mappers/sale.mapper'

const lifecycleResolveSchema = z.object({
  tier: z.enum(['none', 'reviews', 'sales']).catch('none'),
  reviewCount: z.coerce.number().catch(0),
  saleCount: z.coerce.number().catch(0),
})

const lifecycleApplySchema = z.object({
  result: z.enum(['deleted', 'archived']).catch('deleted'),
})

/** Extrae `{ error: "mensaje" }` de una respuesta de Edge Function fallida. */
async function extractFunctionErrorMessage(error: unknown, fallback: string): Promise<string> {
  if (error instanceof FunctionsHttpError) {
    try {
      const response = error.context as Response | undefined
      if (response && typeof response.json === 'function') {
        const body: unknown = await response.json()
        if (
          typeof body === 'object' &&
          body !== null &&
          'error' in body &&
          typeof (body as { error: unknown }).error === 'string'
        ) {
          return (body as { error: string }).error
        }
      }
    } catch {
      // Si el cuerpo no es JSON legible, caemos al fallback.
    }
  }
  return mapSupabaseError(error, fallback).message
}

async function invokePatientsLifecycle(body: Record<string, unknown>): Promise<unknown> {
  const client = getSupabaseClient()
  const { data, error } = await client.functions.invoke('patients-lifecycle', { body })

  if (error) {
    const message = await extractFunctionErrorMessage(
      error,
      'No se pudo completar la operación del paciente.',
    )
    throw new AppException({ kind: 'server', message, cause: error })
  }

  return data
}

/**
 * Implementación Supabase de `PatientsRepository` (≈ `PatientRemoteDataSourceImpl` en Flutter).
 * Soporta búsqueda multi-palabra con `escapeLike`, paginación con `count: 'exact'`,
 * archivados y ciclo de vida vía Edge Function `patients-lifecycle`.
 */
export const supabasePatientsRepository: PatientsRepository = {
  async searchTable({
    query,
    page,
    pageSize,
    archived,
  }: SearchPatientsTableParams): Promise<PaginatedResult<Patient>> {
    const client = getSupabaseClient()
    let builder = client.from('pacientes').select(PATIENT_COLUMNS, { count: 'exact' })

    builder = archived ? builder.not('archivado_en', 'is', null) : builder.is('archivado_en', null)

    // Cada palabra debe aparecer en el nombre en cualquier orden ("garcia juan" -> "JUAN GARCIA").
    const words = query
      .trim()
      .split(/\s+/)
      .filter((word) => word.length > 0)
    for (const word of words) {
      builder = builder.ilike('nombre', `%${escapeLike(word)}%`)
    }

    const from = (page - 1) * pageSize
    const { data, error, count } = await builder
      .order('fecha_registro', { ascending: false })
      .order('id', { ascending: false })
      .range(from, from + pageSize - 1)

    if (error) {
      throw mapSupabaseError(error, 'No se pudieron buscar los pacientes.')
    }

    return {
      items: (data ?? []).map((row) => mapPatientRowToDomain(row)),
      total: count ?? 0,
    }
  },

  async getById(id: string): Promise<PatientWithArchiveState | null> {
    const client = getSupabaseClient()
    // Pasamos `id` como texto (sin `Number(id)`) para preservar precisión en bigint de 17+ dígitos.
    const { data, error } = await client
      .from('pacientes')
      .select(`${PATIENT_COLUMNS}, archivado_en`)
      .eq('id', id)
      .maybeSingle()

    if (error) {
      throw mapSupabaseError(error, 'No se pudo cargar la ficha del paciente.')
    }
    if (!data) {
      return null
    }

    const rawRow = data as Record<string, unknown>
    return {
      patient: mapPatientRowToDomain(rawRow),
      archived: rawRow.archivado_en !== null && rawRow.archivado_en !== undefined,
    }
  },

  async create(input: CreatePatientInput): Promise<void> {
    const client = getSupabaseClient()
    const { error } = await client.from('pacientes').insert({
      nombre: input.name.trim().toUpperCase(),
      sucursal: input.branch.trim(),
      telefono: input.phone.trim(),
      telefono_secundario: input.secondaryPhone?.trim() || null,
      genero: input.gender ? input.gender : null,
      fecha_nacimiento: input.birthDate.trim() || null,
      observaciones: input.observations?.trim().toUpperCase() || null,
    })

    if (error) {
      throw mapSupabaseError(error, 'No se pudo registrar el paciente.')
    }
  },

  async update(input: UpdatePatientInput): Promise<void> {
    const client = getSupabaseClient()
    // `.select('id')` detecta si RLS impidió la actualización (devuelve 0 filas sin error).
    const { data, error } = await client
      .from('pacientes')
      .update({
        nombre: input.name.trim().toUpperCase(),
        sucursal: input.branch.trim(),
        telefono: input.phone.trim(),
        telefono_secundario: input.secondaryPhone?.trim() || null,
        genero: input.gender ? input.gender : null,
        fecha_nacimiento: input.birthDate.trim() || null,
        observaciones: input.observations?.trim().toUpperCase() || null,
      })
      .eq('id', input.id)
      .select('id')

    if (error) {
      throw mapSupabaseError(error, 'No se pudo actualizar el paciente.')
    }
    if (!data || data.length === 0) {
      throw new AppException({
        kind: 'unauthorized',
        message: 'El paciente ya no existe o no tienes permiso para editarlo.',
      })
    }
  },

  async resolveLifecycle(id: string): Promise<PatientLifecycleStatus> {
    const raw = await invokePatientsLifecycle({ action: 'resolve', patientId: id })
    const parsed = lifecycleResolveSchema.safeParse(raw)
    if (!parsed.success) {
      throw mapSupabaseError(parsed.error, 'No se pudo revisar el historial del paciente.')
    }
    return parsed.data
  },

  async applyLifecycle({
    id,
    supervisorEmail,
    supervisorPassword,
  }: ApplyPatientLifecycleInput): Promise<PatientLifecycleOutcome> {
    const payload: Record<string, unknown> = {
      action: 'apply',
      patientId: id,
    }
    if (supervisorEmail) payload.supervisorEmail = supervisorEmail
    if (supervisorPassword) payload.supervisorPassword = supervisorPassword

    const raw = await invokePatientsLifecycle(payload)
    const parsed = lifecycleApplySchema.safeParse(raw)
    if (!parsed.success) {
      throw mapSupabaseError(parsed.error, 'Respuesta inesperada al procesar el paciente.')
    }
    return parsed.data.result
  },

  async restore(id: string): Promise<void> {
    await invokePatientsLifecycle({ action: 'restore', patientId: id })
  },

  async getSales(
    patientId: string,
    page: number,
    pageSize: number,
  ): Promise<PaginatedResult<Sale>> {
    const client = getSupabaseClient()
    const from = (page - 1) * pageSize
    const { data, error, count } = await client
      .from('ventas')
      .select(SALE_COLUMNS, { count: 'exact' })
      .eq('paciente_id', patientId)
      .order('fecha_actualizada', { ascending: false })
      .order('id', { ascending: false })
      .range(from, from + pageSize - 1)

    if (error) {
      throw mapSupabaseError(error, 'No se pudieron cargar las ventas del paciente.')
    }

    return {
      items: (data ?? []).map((row) => mapSaleRowToDomain(row)),
      total: count ?? 0,
    }
  },

  async getPayments(patientId: string): Promise<Payment[]> {
    const client = getSupabaseClient()
    // `ventas!inner` hace que el filtro sobre `ventas.paciente_id` realmente filtre los pagos.
    const { data, error } = await client
      .from('pagos')
      .select('*, perfiles(nombre), ventas!inner(paciente_id)')
      .eq('ventas.paciente_id', patientId)
      .order('fecha_pago', { ascending: false })
      .order('id', { ascending: false })

    if (error) {
      throw mapSupabaseError(error, 'No se pudieron cargar los pagos del paciente.')
    }

    return (data ?? []).map((row) => mapPaymentRowToDomain(row))
  },
}
