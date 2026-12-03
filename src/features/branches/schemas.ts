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

export const branchNameFormSchema = z.object({
  name: z.string().trim().min(1, 'Ingresa el nombre.').max(60, 'Máximo 60 caracteres.'),
})

export type BranchNameFormValues = z.infer<typeof branchNameFormSchema>

export const createCompanySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Ingresa el nombre de la empresa.')
    .max(100, 'Máximo 100 caracteres.'),
  branch: z
    .string()
    .trim()
    .min(1, 'Ingresa el nombre de la sucursal.')
    .max(60, 'Máximo 60 caracteres.'),
  adminName: z.string().trim().min(1, 'Ingresa el nombre.'),
  adminEmail: z.string().trim().min(1, 'Ingresa el correo.').email('Correo inválido.'),
  adminPassword: z
    .string()
    .min(1, 'Ingresa una contraseña.')
    .min(6, 'Debe tener al menos 6 caracteres.'),
})

export type CreateCompanyFormValues = z.infer<typeof createCompanySchema>
