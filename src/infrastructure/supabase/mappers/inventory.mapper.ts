import { z } from 'zod'
import type { Mount, Resin } from '@/domain'
import { mapSupabaseError } from '../error-mapper'

/**
 * Columnas de `armazones`. `id:id::text` evita pérdida de precisión en IDs `bigint` de 17+ dígitos.
 */
export const MOUNT_COLUMNS =
  'id:id::text, marca, modelo, color, descripcion, precio, sucursal, codigo_barras, existencias'

/**
 * Columnas de `resinas`. `id_oftalmico:id_oftalmico::text` preserva IDs `bigint` legados > `MAX_SAFE_INTEGER`.
 */
export const RESIN_COLUMNS =
  'id_oftalmico:id_oftalmico::text, descripcion, diseno, linea, material, tecnologia, texto, cantidad, precio, precio_interno'

const numField = z
  .union([z.number(), z.string(), z.null()])
  .optional()
  .transform((val) => {
    if (val === null || val === undefined || val === '') return 0
    const parsed = Number(val)
    return Number.isFinite(parsed) ? parsed : 0
  })

const nullableNumField = z
  .union([z.number(), z.string(), z.null()])
  .optional()
  .transform((val) => {
    if (val === null || val === undefined || val === '') return null
    const parsed = Number(val)
    return Number.isFinite(parsed) ? parsed : null
  })

const mountRowSchema = z.object({
  id: z.string().min(1),
  marca: z.string().nullable().optional(),
  modelo: z.string().nullable().optional(),
  color: z.string().nullable().optional(),
  descripcion: z.string().nullable().optional(),
  precio: numField,
  sucursal: z.string().nullable().optional(),
  codigo_barras: z.string().nullable().optional(),
  existencias: numField,
})

const resinRowSchema = z.object({
  id_oftalmico: z.union([z.string().min(1), z.number()]).transform((v) => String(v)),
  descripcion: z.string().nullable().optional(),
  diseno: z.string().nullable().optional(),
  linea: z.string().nullable().optional(),
  material: z.string().nullable().optional(),
  tecnologia: z.string().nullable().optional(),
  texto: z.string().nullable().optional(),
  cantidad: nullableNumField,
  precio: nullableNumField,
  precio_interno: nullableNumField,
})

export function mapMountRowToDomain(raw: unknown): Mount {
  const parsed = mountRowSchema.safeParse(raw)
  if (!parsed.success) {
    throw mapSupabaseError(parsed.error, 'El armazón recibido no tiene el formato esperado.')
  }

  const row = parsed.data
  return {
    id: row.id,
    brand: row.marca ?? '',
    model: row.modelo ?? '',
    color: row.color ?? '',
    description: row.descripcion ?? '',
    price: row.precio,
    branchName: row.sucursal ?? '',
    barcode: row.codigo_barras ?? '',
    stock: Math.trunc(row.existencias),
  }
}

export function mapResinRowToDomain(raw: unknown): Resin {
  const parsed = resinRowSchema.safeParse(raw)
  if (!parsed.success) {
    throw mapSupabaseError(parsed.error, 'La resina recibida no tiene el formato esperado.')
  }

  const row = parsed.data
  return {
    id: row.id_oftalmico,
    description: row.descripcion ?? null,
    design: row.diseno ?? null,
    line: row.linea ?? null,
    material: row.material ?? null,
    technology: row.tecnologia ?? null,
    text: row.texto ?? null,
    quantity: row.cantidad === null ? null : Math.trunc(row.cantidad),
    price: row.precio,
    internalPrice: row.precio_interno,
  }
}
