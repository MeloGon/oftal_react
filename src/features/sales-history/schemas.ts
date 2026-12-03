import { z } from 'zod'
import { PAYMENT_METHODS } from '@/domain'

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/

/**
 * Esquema `zod` para registrar un abono (≈ validación de `RegisterPaymentDialog` en Flutter).
 * Se construye con el saldo actual para evitar enviar abonos mayores al saldo por cobrar.
 */
export function createRegisterPaymentSchema(maxBalance: number) {
  return z.object({
    amount: z
      .string()
      .trim()
      .min(1, 'Ingresa el importe del abono.')
      .refine((value) => {
        const parsed = Number(value)
        return Number.isFinite(parsed) && parsed > 0
      }, 'El monto debe ser mayor a 0.')
      .refine(
        (value) => {
          const parsed = Number(value)
          // Margen mínimo de 0.005 para tolerar redondeo binario en decimales.
          return Number.isFinite(parsed) && parsed <= maxBalance + 0.005
        },
        `El monto no puede superar el saldo pendiente (${maxBalance.toFixed(2)}).`,
      ),
    method: z.enum(PAYMENT_METHODS),
    date: z.string().trim().regex(ISO_DATE_REGEX, 'Selecciona una fecha válida.'),
  })
}

export type RegisterPaymentFormValues = z.infer<ReturnType<typeof createRegisterPaymentSchema>>

export const changeSaleDateSchema = z.object({
  date: z.string().trim().regex(ISO_DATE_REGEX, 'Selecciona una fecha válida.'),
})

export type ChangeSaleDateFormValues = z.infer<typeof changeSaleDateSchema>
