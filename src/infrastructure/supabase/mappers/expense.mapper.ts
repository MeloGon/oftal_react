import { z } from 'zod'
import { normalizeHexColor, type Expense, type ExpenseCategory } from '@/domain'
import { mapSupabaseError } from '../error-mapper'

const numField = z
  .union([z.number(), z.string(), z.null()])
  .optional()
  .transform((val) => {
    if (val === null || val === undefined || val === '') return 0
    const parsed = Number(val)
    return Number.isFinite(parsed) ? parsed : 0
  })

const categoryJoinSchema = z.object({
  nombre: z.string().nullable().optional(),
  color: z.string().nullable().optional(),
})

const expenseRowSchema = z.object({
  id: z.union([z.string().min(1), z.number()]).transform((v) => String(v)),
  fecha: z.string().nullable().optional(),
  categoria_id: z
    .union([z.number(), z.string(), z.null()])
    .optional()
    .transform((val) => {
      if (val === null || val === undefined || val === '') return null
      const parsed = Number(val)
      return Number.isInteger(parsed) ? parsed : null
    }),
  descripcion: z.string().nullable().optional(),
  monto: numField,
  metodo_pago: z.string().nullable().optional(),
  comprobante: z.string().nullable().optional(),
  sucursal: z.string().nullable().optional(),
  registrado_por: z.string().nullable().optional(),
  notas: z.string().nullable().optional(),
  created_at: z.string().nullable().optional(),
  categorias_egresos: z
    .union([categoryJoinSchema, z.array(categoryJoinSchema), z.null()])
    .optional(),
})

const expenseCategoryRowSchema = z.object({
  id: z.coerce.number().int(),
  nombre: z.string().nullable().optional(),
  color: z.string().nullable().optional(),
})

function extractCategoryJoin(join: z.infer<typeof expenseRowSchema>['categorias_egresos']): {
  name: string | null
  color: string | null
} {
  const item = Array.isArray(join) ? join[0] : join
  if (!item) return { name: null, color: null }
  return {
    name: item.nombre?.trim() || null,
    color: item.color?.trim() ? normalizeHexColor(item.color) : null,
  }
}

export function mapExpenseRowToDomain(raw: unknown): Expense {
  const parsed = expenseRowSchema.safeParse(raw)
  if (!parsed.success) {
    throw mapSupabaseError(parsed.error, 'El egreso recibido no tiene el formato esperado.')
  }

  const row = parsed.data
  const category = extractCategoryJoin(row.categorias_egresos)

  return {
    id: row.id,
    date: row.fecha ?? '',
    categoryId: row.categoria_id,
    categoryName: category.name,
    categoryColor: category.color,
    description: row.descripcion ?? '',
    amount: row.monto,
    paymentMethod: row.metodo_pago ?? 'efectivo',
    receipt: row.comprobante?.trim() || null,
    branchName: row.sucursal?.trim() || null,
    registeredBy: row.registrado_por?.trim() || null,
    notes: row.notas?.trim() || null,
    createdAt: row.created_at ?? null,
  }
}

export function mapExpenseCategoryRowToDomain(raw: unknown): ExpenseCategory {
  const parsed = expenseCategoryRowSchema.safeParse(raw)
  if (!parsed.success) {
    throw mapSupabaseError(
      parsed.error,
      'La categoría de egreso recibida no tiene el formato esperado.',
    )
  }

  const row = parsed.data
  return {
    id: row.id,
    name: row.nombre ?? '',
    color: normalizeHexColor(row.color),
  }
}
