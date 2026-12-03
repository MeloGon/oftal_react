import type { Payment, PaymentsRepository, RegisterPaymentInput } from '@/domain'
import { getSupabaseClient } from './client'
import { mapSupabaseError } from './error-mapper'
import { mapPaymentRowToDomain } from './mappers/payment.mapper'

/**
 * Implementación Supabase de `PaymentsRepository` (≈ `PaymentRemoteDataSourceImpl` en Flutter).
 */
export const supabasePaymentsRepository: PaymentsRepository = {
  async listBySale(saleId: string): Promise<Payment[]> {
    const client = getSupabaseClient()
    const { data, error } = await client
      .from('pagos')
      .select('*, perfiles(nombre)')
      .eq('id_remision', saleId)
      .order('fecha_pago', { ascending: true })
      .order('id', { ascending: true })

    if (error) {
      throw mapSupabaseError(error, 'No se pudieron cargar los pagos de la venta.')
    }

    return (data ?? []).map((row) => mapPaymentRowToDomain(row))
  },

  async registerPayment({
    saleId,
    amount,
    date,
    method,
    notes = null,
  }: RegisterPaymentInput): Promise<void> {
    const client = getSupabaseClient()
    // Una sola llamada: Postgres bloquea la venta, valida que el abono no exceda `resta`,
    // inserta el pago y actualiza `a_cuenta`/`resta` atómicamente.
    const { error } = await client.rpc('register_payment', {
      p_sale_id: saleId,
      p_amount: amount,
      p_date: date,
      p_method: method,
      p_notes: notes,
    })

    if (error) {
      throw mapSupabaseError(error, 'No se pudo registrar el abono.')
    }
  },
}
