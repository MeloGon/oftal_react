import { z } from 'zod'
import { ROLES } from '@/domain'

export const createUserSchema = z.object({
  name: z.string().trim().min(1, 'Ingresa el nombre.'),
  email: z.string().trim().min(1, 'Ingresa el correo.').email('Correo inválido.'),
  password: z
    .string()
    .min(1, 'Ingresa una contraseña.')
    .min(6, 'Debe tener al menos 6 caracteres.'),
  branchName: z.string(),
  role: z.enum(ROLES),
})

export type CreateUserFormValues = z.infer<typeof createUserSchema>

export const editUserSchema = z.object({
  name: z.string().trim().min(1, 'Ingresa el nombre.'),
  branchName: z.string(),
  role: z.enum(ROLES),
})

export type EditUserFormValues = z.infer<typeof editUserSchema>

export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(1, 'Ingresa una contraseña.')
      .min(6, 'Debe tener al menos 6 caracteres.'),
    confirmPassword: z.string().min(1, 'Confirma la contraseña.'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Las contraseñas no coinciden.',
    path: ['confirmPassword'],
  })

export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>

export const sellerFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Ingresa el nombre del vendedor.')
    .max(80, 'El nombre no puede pasar de 80 caracteres.'),
})

export type SellerFormValues = z.infer<typeof sellerFormSchema>

export const adminBranchNameSchema = z.object({
  name: z.string().trim().min(1, 'Ingresa el nombre.').max(60, 'Máximo 60 caracteres.'),
})

export type AdminBranchNameFormValues = z.infer<typeof adminBranchNameSchema>
