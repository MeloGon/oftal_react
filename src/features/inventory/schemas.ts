import { z } from 'zod'

function nonNegativeNumberField(emptyMessage: string) {
  return z
    .string()
    .trim()
    .min(1, emptyMessage)
    .refine((value) => {
      const parsed = Number(value)
      return Number.isFinite(parsed) && parsed >= 0
    }, 'Debe ser 0 o más.')
}

function nonNegativeIntField(emptyMessage: string) {
  return z
    .string()
    .trim()
    .min(1, emptyMessage)
    .refine((value) => {
      if (!/^\d+$/.test(value)) return false
      const parsed = Number(value)
      return Number.isInteger(parsed) && parsed >= 0
    }, 'Ingresa un entero mayor o igual a 0.')
}

export const mountFormSchema = z.object({
  brand: z.string().trim().min(1, 'Ingresa la marca.'),
  model: z.string().trim().min(1, 'Ingresa el modelo.'),
  color: z.string().trim(),
  barcode: z.string().trim(),
  description: z.string().trim(),
  price: nonNegativeNumberField('Ingresa un precio.'),
  stock: nonNegativeIntField('Ingresa las existencias.'),
  branchName: z.string(),
})

export type MountFormValues = z.infer<typeof mountFormSchema>

export const resinFormSchema = z.object({
  description: z.string().trim().min(1, 'Describe la resina.'),
  design: z.string().trim(),
  line: z.string().trim(),
  material: z.string().trim(),
  technology: z.string().trim(),
  price: nonNegativeNumberField('Ingresa un precio.'),
  internalPrice: z
    .string()
    .trim()
    .refine((value) => {
      if (value.length === 0) return true
      const parsed = Number(value)
      return Number.isFinite(parsed) && parsed >= 0
    }, 'Debe ser 0 o más.'),
  quantity: nonNegativeIntField('Ingresa la cantidad.'),
})

export type ResinFormValues = z.infer<typeof resinFormSchema>
