import { z } from 'zod'
import type { SaleItem } from '@/domain'
import { mapSupabaseError } from '../error-mapper'

/**
 * Columnas que se piden de `venta_items` (≈ `saleItemColumns` en `oftal_web`).
 * `id` e `id_montura` son `bigint` (en datos legados superan `Number.MAX_SAFE_INTEGER`):
 * se piden como texto (`::text`) para no perder precisión al parsear JSON en JS.
 */
export const SALE_ITEM_COLUMNS =
  'id:id::text, venta_id, folio_venta, fecha_ventas_actualizada, paciente_nombre, ' +
  'id_oftalmico:id_oftalmico::text, descripcion, diseno, linea, material, tecnologia, serie, texto, ' +
  'cantidad, precio, id_montura:id_montura::text, montura, montura_marca, ' +
  'montura_modelo, montura_color, montura_cantidad, montura_precio, montura_texto'

const nullableNumField = z
  .union([z.number(), z.string(), z.null()])
  .optional()
  .transform((val) => {
    if (val === null || val === undefined || val === '') return null
    const parsed = Number(val)
    return Number.isFinite(parsed) ? parsed : null
  })

const saleItemRowSchema = z.object({
  id: z.union([z.string().min(1), z.number()]).transform((v) => String(v)),
  venta_id: z.union([z.string(), z.number()]).transform((v) => String(v)),
  folio_venta: z.string().nullable().optional(),
  fecha_ventas_actualizada: z.string().nullable().optional(),
  paciente_nombre: z.string().nullable().optional(),
  id_oftalmico: z.union([z.string(), z.number(), z.null()]).optional(),
  descripcion: z.string().nullable().optional(),
  diseno: z.string().nullable().optional(),
  linea: z.string().nullable().optional(),
  material: z.string().nullable().optional(),
  tecnologia: z.string().nullable().optional(),
  serie: z.string().nullable().optional(),
  texto: z.string().nullable().optional(),
  cantidad: z.union([z.string(), z.number(), z.null()]).optional(),
  precio: nullableNumField,
  id_montura: z.union([z.string(), z.number(), z.null()]).optional(),
  montura: z.string().nullable().optional(),
  montura_marca: z.string().nullable().optional(),
  montura_modelo: z.string().nullable().optional(),
  montura_color: z.string().nullable().optional(),
  montura_cantidad: z.union([z.string(), z.number(), z.null()]).optional(),
  montura_precio: nullableNumField,
  montura_texto: z.string().nullable().optional(),
})

function toOptionalString(value: string | number | null | undefined): string | null {
  if (value === null || value === undefined) return null
  const text = String(value).trim()
  return text.length > 0 ? text : null
}

export function mapSaleItemRowToDomain(raw: unknown): SaleItem {
  const parsed = saleItemRowSchema.safeParse(raw)
  if (!parsed.success) {
    throw mapSupabaseError(
      parsed.error,
      'El detalle de producto de la venta no tiene el formato esperado.',
    )
  }

  const row = parsed.data
  return {
    id: row.id,
    saleId: row.venta_id,
    folioSale: row.folio_venta ?? null,
    dateLabel: row.fecha_ventas_actualizada ?? null,
    updatedDate: row.fecha_ventas_actualizada ?? null,
    patientName: row.paciente_nombre ?? null,
    resinId: toOptionalString(row.id_oftalmico),
    description: row.descripcion ?? null,
    design: row.diseno ?? null,
    line: row.linea ?? null,
    material: row.material ?? null,
    technology: row.tecnologia ?? null,
    serie: row.serie ?? null,
    text: row.texto ?? null,
    quantity: toOptionalString(row.cantidad),
    price: row.precio,
    mountId: toOptionalString(row.id_montura),
    mount: row.montura ?? null,
    mountBrand: row.montura_marca ?? null,
    mountModel: row.montura_modelo ?? null,
    mountColor: row.montura_color ?? null,
    mountQuantity: toOptionalString(row.montura_cantidad),
    mountPrice: row.montura_precio,
    mountText: row.montura_texto ?? null,
  }
}
