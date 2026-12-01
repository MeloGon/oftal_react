import { z } from 'zod'

// Esquema de validación del formulario de inicio de sesión (≈ validators de `LoginView` en Flutter).
// Con `zod` validamos en tiempo de ejecución y además derivamos el tipo TS con `z.infer`
// para no duplicar la forma del formulario.
export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Ingresa tu correo electrónico.')
    .email('Ingresa un correo electrónico válido.'),
  password: z
    .string()
    .min(1, 'Ingresa tu contraseña.')
    .min(6, 'La contraseña debe tener al menos 6 caracteres.'),
})

export type LoginFormValues = z.infer<typeof loginSchema>
