import { z } from 'zod'
import type { Sale } from '@/domain'
import { mapSupabaseError } from '../error-mapper'

/**
 * Columnas que se piden de `ventas`.
 * `paciente_id` es `bigint`: se pide como texto (`::text`) para no perder precisión.
 */
export const SALE_COLUMNS =
  'id, folio, sucursal, fecha_actualizada, fecha_venta_iso, paciente_nombre, ' +
  'paciente_id:paciente_id::text, autor_nombre, total, descuento, ' +
  'total_con_descuento, a_cuenta, resta'

const numField = z
  .union([z.number(), z.string(), z.null()])
  .optional()
  .transform((val) => {
    if (val === null || val === undefined || val === '') return 0
    const parsed = Number(val)
    return Number.isFinite(parsed) ? parsed : 0
  })

const saleRowSchema = z.object({
  id: z.union([z.string(), z.number()]).transform((v) => String(v)),
  folio: z.string().nullable().optional(),
  sucursal: z.string().nullable().optional(),
  fecha_actualizada: z.string().nullable().optional(),
  fecha_venta_iso: z.string().nullable().optional(),
  paciente_nombre: z.string().nullable().optional(),
  paciente_id: z.string().nullable().optional(),
  autor_nombre: z.string().nullable().optional(),
  total: numField,
  descuento: numField,
  total_con_descuento: numField,
  a_cuenta: numField,
  resta: numField,
})

export function mapSaleRowToDomain(raw: unknown): Sale {
  const parsed = saleRowSchema.safeParse(raw)
  if (!parsed.success) {
    throw mapSupabaseError(parsed.error, 'La venta recibida no tiene el formato esperado.')
  }

  const row = parsed.data
  return {
    id: row.id,
    folio: row.folio ?? '',
    branch: row.sucursal ?? '',
    dateLabel: row.fecha_actualizada ?? '',
    updatedDate: row.fecha_actualizada ?? null,
    saleDateIso: row.fecha_venta_iso ?? null,
    patientName: row.paciente_nombre ?? '',
    patientId: row.paciente_id ?? null,
    authorName: row.autor_nombre ?? '',
    total: row.total,
    discount: row.descuento,
    totalWithDiscount: row.total_con_descuento || row.total,
    paidAmount: row.a_cuenta,
    balanceDue: row.resta,
  }
}
