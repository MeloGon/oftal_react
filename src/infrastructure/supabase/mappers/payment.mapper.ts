import { z } from 'zod'
import type { Payment, PaymentType } from '@/domain'
import { mapSupabaseError } from '../error-mapper'

const numField = z
  .union([z.number(), z.string(), z.null()])
  .optional()
  .transform((val) => {
    if (val === null || val === undefined || val === '') return 0
    const parsed = Number(val)
    return Number.isFinite(parsed) ? parsed : 0
  })

const profileJoinSchema = z.object({
  nombre: z.string().nullable().optional(),
})

const paymentRowSchema = z.object({
  id: z.number().nullable().optional(),
  id_remision: z.union([z.string(), z.number()]).transform((v) => String(v)),
  monto: numField,
  fecha_pago: z.string().nullable().optional(),
  metodo_pago: z.string().nullable().optional(),
  registrado_por: z.string().nullable().optional(),
  notas: z.string().nullable().optional(),
  creado_el: z.string().nullable().optional(),
  tipo_pago: z.string().nullable().optional(),
  perfiles: z.union([profileJoinSchema, z.array(profileJoinSchema), z.null()]).optional(),
})

function extractRegisteredByName(
  join: z.infer<typeof paymentRowSchema>['perfiles'],
): string | null {
  if (!join) return null
  if (Array.isArray(join)) {
    return join[0]?.nombre ?? null
  }
  return join.nombre ?? null
}

function normalizePaymentType(value: string | null | undefined): PaymentType {
  return value === 'nueva_venta' ? 'nueva_venta' : 'abono_saldo'
}

export function mapPaymentRowToDomain(raw: unknown): Payment {
  const parsed = paymentRowSchema.safeParse(raw)
  if (!parsed.success) {
    throw mapSupabaseError(parsed.error, 'El pago recibido no tiene el formato esperado.')
  }

  const row = parsed.data
  return {
    id: row.id ?? null,
    saleId: row.id_remision,
    amount: row.monto,
    paymentDate: row.fecha_pago ?? '',
    paymentMethod: row.metodo_pago ?? null,
    registeredBy: row.registrado_por ?? null,
    registeredByName: extractRegisteredByName(row.perfiles),
    notes: row.notas ?? null,
    createdAt: row.creado_el ?? null,
    paymentType: normalizePaymentType(row.tipo_pago),
  }
}
