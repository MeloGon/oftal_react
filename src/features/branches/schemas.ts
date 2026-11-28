import { z } from 'zod'

// Esquemas de validación para formularios de la feature `branches` (≈ validators de `FormField`).
export const createBranchSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'El nombre de la sucursal debe tener al menos 2 caracteres.')
    .max(80, 'El nombre de la sucursal es demasiado largo.'),
  companyId: z.string().trim().min(1).optional(),
})

export type CreateBranchFormValues = z.infer<typeof createBranchSchema>

export const updateBranchSchema = z.object({
  id: z.number().int().positive(),
  name: z
    .string()
    .trim()
    .min(2, 'El nombre de la sucursal debe tener al menos 2 caracteres.')
    .max(80, 'El nombre de la sucursal es demasiado largo.')
    .optional(),
  active: z.boolean().optional(),
})

export type UpdateBranchFormValues = z.infer<typeof updateBranchSchema>
