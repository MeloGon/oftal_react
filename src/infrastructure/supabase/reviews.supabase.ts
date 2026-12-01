import {
  AppException,
  type CreateReviewInput,
  type Review,
  type ReviewsRepository,
  type UpdateReviewInput,
} from '@/domain'
import { getSupabaseClient } from './client'
import { mapSupabaseError } from './error-mapper'
import { mapReviewRowToDomain, REVIEW_COLUMNS } from './mappers/review.mapper'

function emptyToNull(value: string): string | null {
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

/**
 * Implementación Supabase de `ReviewsRepository` (≈ `ReviewRemoteDataSourceImpl` en Flutter).
 * Busca siempre por `paciente_id` (nunca con `ilike` sobre el nombre).
 */
export const supabaseReviewsRepository: ReviewsRepository = {
  async listByPatient(patientId: string): Promise<Review[]> {
    const client = getSupabaseClient()
    const { data, error } = await client
      .from('revisiones')
      .select(REVIEW_COLUMNS)
      .eq('paciente_id', patientId)
      .order('fecha', { ascending: false })
      .order('id', { ascending: false })

    if (error) {
      throw mapSupabaseError(error, 'No se pudieron cargar las medidas del paciente.')
    }

    return (data ?? []).map((row) => mapReviewRowToDomain(row))
  },

  async create(input: CreateReviewInput): Promise<void> {
    const client = getSupabaseClient()
    const { error } = await client.from('revisiones').insert({
      paciente_id: input.patientId,
      paciente_nombre: input.patientName.trim(),
      sucursal: input.branchName.trim() || null,
      fecha: input.date,
      motivo_consulta: emptyToNull(input.reasonConsult),
      historia_clinica: emptyToNull(input.clinicHistory),
      tipo_graduacion: emptyToNull(input.graduationType),
      diagnostico_optometrico: emptyToNull(input.optometricDiagnosis),
      od_esf: emptyToNull(input.odEsf),
      od_cil: emptyToNull(input.odCil),
      od_eje: emptyToNull(input.odEje),
      od_av: emptyToNull(input.odAv),
      oi_esf: emptyToNull(input.oiEsf),
      oi_cil: emptyToNull(input.oiCil),
      oi_eje: emptyToNull(input.oiEje),
      oi_av: emptyToNull(input.oiAv),
      adicion: emptyToNull(input.add),
      dip: emptyToNull(input.dip),
      od_cb_lc: emptyToNull(input.odCbLc),
      od_diam_lc: emptyToNull(input.odDiamLc),
      oi_cb_lc: emptyToNull(input.oiCbLc),
      oi_diam_lc: emptyToNull(input.oiDiamLc),
      av_sin_rx_od_lejos: emptyToNull(input.avSinRxOdLejos),
      av_sin_rx_oi_lejos: emptyToNull(input.avSinRxOiLejos),
      cv_od_lejos: emptyToNull(input.cvOdLejos),
      cv_oi_lejos: emptyToNull(input.cvOiLejos),
      av_sin_rx_od_cerca: emptyToNull(input.avSinRxOdCerca),
      av_sin_rx_oi_cerca: emptyToNull(input.avSinRxOiCerca),
      av_con_rx_od_cerca: emptyToNull(input.avConRxOdCerca),
      av_con_rx_oi_cerca: emptyToNull(input.avConRxOiCerca),
      observaciones: emptyToNull(input.observations),
    })

    if (error) {
      throw mapSupabaseError(error, 'No se pudo registrar la medida.')
    }
  },

  async update(input: UpdateReviewInput): Promise<void> {
    const client = getSupabaseClient()
    // Solo se editan las medidas; paciente, sucursal y fecha no cambian (igual que Flutter).
    const { data, error } = await client
      .from('revisiones')
      .update({
        motivo_consulta: emptyToNull(input.reasonConsult),
        historia_clinica: emptyToNull(input.clinicHistory),
        tipo_graduacion: emptyToNull(input.graduationType),
        diagnostico_optometrico: emptyToNull(input.optometricDiagnosis),
        od_esf: emptyToNull(input.odEsf),
        od_cil: emptyToNull(input.odCil),
        od_eje: emptyToNull(input.odEje),
        od_av: emptyToNull(input.odAv),
        oi_esf: emptyToNull(input.oiEsf),
        oi_cil: emptyToNull(input.oiCil),
        oi_eje: emptyToNull(input.oiEje),
        oi_av: emptyToNull(input.oiAv),
        adicion: emptyToNull(input.add),
        dip: emptyToNull(input.dip),
        od_cb_lc: emptyToNull(input.odCbLc),
        od_diam_lc: emptyToNull(input.odDiamLc),
        oi_cb_lc: emptyToNull(input.oiCbLc),
        oi_diam_lc: emptyToNull(input.oiDiamLc),
        av_sin_rx_od_lejos: emptyToNull(input.avSinRxOdLejos),
        av_sin_rx_oi_lejos: emptyToNull(input.avSinRxOiLejos),
        cv_od_lejos: emptyToNull(input.cvOdLejos),
        cv_oi_lejos: emptyToNull(input.cvOiLejos),
        av_sin_rx_od_cerca: emptyToNull(input.avSinRxOdCerca),
        av_sin_rx_oi_cerca: emptyToNull(input.avSinRxOiCerca),
        av_con_rx_od_cerca: emptyToNull(input.avConRxOdCerca),
        av_con_rx_oi_cerca: emptyToNull(input.avConRxOiCerca),
        observaciones: emptyToNull(input.observations),
      })
      .eq('id', input.id)
      .select('id')

    if (error) {
      throw mapSupabaseError(error, 'No se pudo actualizar la medida.')
    }
    if (!data || data.length === 0) {
      throw new AppException({
        kind: 'unauthorized',
        message: 'La medida ya no existe o no tienes permiso para editarla.',
      })
    }
  },

  async delete(id: string): Promise<void> {
    const client = getSupabaseClient()
    const { data, error } = await client.from('revisiones').delete().eq('id', id).select('id')

    if (error) {
      throw mapSupabaseError(error, 'No se pudo eliminar la medida.')
    }
    if (!data || data.length === 0) {
      throw new AppException({
        kind: 'unauthorized',
        message: 'La medida ya no existe o no tienes permiso para eliminarla.',
      })
    }
  },
}
