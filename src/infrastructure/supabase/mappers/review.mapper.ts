import { z } from 'zod'
import type { Review } from '@/domain'
import { mapSupabaseError } from '../error-mapper'

/**
 * Columnas que se piden de `revisiones`.
 * Tanto `id` como `paciente_id` son `bigint` en Postgres: se piden con `::text` para no perder precisión.
 */
export const REVIEW_COLUMNS =
  'id:id::text, paciente_id:paciente_id::text, paciente_nombre, sucursal, fecha, ' +
  'motivo_consulta, historia_clinica, tipo_graduacion, diagnostico_optometrico, ' +
  'od_esf, od_cil, od_eje, od_av, oi_esf, oi_cil, oi_eje, oi_av, ' +
  'adicion, dip, od_cb_lc, od_diam_lc, oi_cb_lc, oi_diam_lc, ' +
  'av_sin_rx_od_lejos, av_sin_rx_oi_lejos, cv_od_lejos, cv_oi_lejos, ' +
  'av_sin_rx_od_cerca, av_sin_rx_oi_cerca, av_con_rx_od_cerca, av_con_rx_oi_cerca, ' +
  'observaciones'

const nullableString = z.string().nullable().optional()

const reviewRowSchema = z.object({
  id: z.string().min(1),
  paciente_id: nullableString,
  paciente_nombre: nullableString,
  sucursal: nullableString,
  fecha: nullableString,
  motivo_consulta: nullableString,
  historia_clinica: nullableString,
  tipo_graduacion: nullableString,
  diagnostico_optometrico: nullableString,
  od_esf: nullableString,
  od_cil: nullableString,
  od_eje: nullableString,
  od_av: nullableString,
  oi_esf: nullableString,
  oi_cil: nullableString,
  oi_eje: nullableString,
  oi_av: nullableString,
  adicion: nullableString,
  dip: nullableString,
  od_cb_lc: nullableString,
  od_diam_lc: nullableString,
  oi_cb_lc: nullableString,
  oi_diam_lc: nullableString,
  av_sin_rx_od_lejos: nullableString,
  av_sin_rx_oi_lejos: nullableString,
  cv_od_lejos: nullableString,
  cv_oi_lejos: nullableString,
  av_sin_rx_od_cerca: nullableString,
  av_sin_rx_oi_cerca: nullableString,
  av_con_rx_od_cerca: nullableString,
  av_con_rx_oi_cerca: nullableString,
  observaciones: nullableString,
})

export function mapReviewRowToDomain(raw: unknown): Review {
  const parsed = reviewRowSchema.safeParse(raw)
  if (!parsed.success) {
    throw mapSupabaseError(parsed.error, 'La revisión recibida no tiene el formato esperado.')
  }

  const row = parsed.data
  return {
    id: row.id,
    patientId: row.paciente_id ?? null,
    patientName: row.paciente_nombre ?? null,
    branchName: row.sucursal ?? null,
    date: row.fecha ?? null,
    reasonConsult: row.motivo_consulta ?? null,
    clinicHistory: row.historia_clinica ?? null,
    graduationType: row.tipo_graduacion ?? null,
    optometricDiagnosis: row.diagnostico_optometrico ?? null,
    odEsf: row.od_esf ?? null,
    odCil: row.od_cil ?? null,
    odEje: row.od_eje ?? null,
    odAv: row.od_av ?? null,
    oiEsf: row.oi_esf ?? null,
    oiCil: row.oi_cil ?? null,
    oiEje: row.oi_eje ?? null,
    oiAv: row.oi_av ?? null,
    add: row.adicion ?? null,
    dip: row.dip ?? null,
    odCbLc: row.od_cb_lc ?? null,
    odDiamLc: row.od_diam_lc ?? null,
    oiCbLc: row.oi_cb_lc ?? null,
    oiDiamLc: row.oi_diam_lc ?? null,
    avSinRxOdLejos: row.av_sin_rx_od_lejos ?? null,
    avSinRxOiLejos: row.av_sin_rx_oi_lejos ?? null,
    cvOdLejos: row.cv_od_lejos ?? null,
    cvOiLejos: row.cv_oi_lejos ?? null,
    avSinRxOdCerca: row.av_sin_rx_od_cerca ?? null,
    avSinRxOiCerca: row.av_sin_rx_oi_cerca ?? null,
    avConRxOdCerca: row.av_con_rx_od_cerca ?? null,
    avConRxOiCerca: row.av_con_rx_oi_cerca ?? null,
    observations: row.observaciones ?? null,
  }
}
