import { z } from 'zod'
import { PAYMENT_METHODS } from '@/domain'

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/
const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/

/** Esquema `zod` para crear o editar un egreso (≈ validadores de `ExpenseFormDialog` en Flutter). */
export const expenseFormSchema = z.object({
  date: z.string().trim().regex(ISO_DATE_REGEX, 'Selecciona una fecha válida.'),
  amount: z
    .string()
    .trim()
    .min(1, 'Ingresa un monto.')
    .refine((value) => {
      const parsed = Number(value)
      return Number.isFinite(parsed) && parsed > 0
    }, 'El monto debe ser mayor a 0.'),
  categoryId: z.string(),
  paymentMethod: z.enum(PAYMENT_METHODS),
  description: z.string().trim().min(1, 'Describe el gasto.'),
  receipt: z.string().trim(),
  branchName: z.string(),
  notes: z.string().trim(),
})

export type ExpenseFormValues = z.infer<typeof expenseFormSchema>

/** Esquema `zod` para crear una categoría de egreso. */
export const expenseCategorySchema = z.object({
  name: z.string().trim().min(1, 'Ingresa un nombre para la categoría.'),
  color: z.string().trim().regex(HEX_COLOR_REGEX, 'Selecciona un color válido.'),
})

export type ExpenseCategoryFormValues = z.infer<typeof expenseCategorySchema>
