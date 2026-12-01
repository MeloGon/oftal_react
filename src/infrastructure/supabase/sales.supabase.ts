import { FunctionsHttpError } from '@supabase/supabase-js'
import { z } from 'zod'
import {
  AppException,
  type AuthorizeDiscountInput,
  type CreateSaleInput,
  type CreateSaleLineInput,
  type Sale,
  type SalesRepository,
  type Seller,
} from '@/domain'
import { getSupabaseClient } from './client'
import type { Json } from './database.types'
import { mapSupabaseError } from './error-mapper'
import { mapSaleRowToDomain } from './mappers/sale.mapper'

const sellerRowSchema = z.object({
  id: z.coerce.number().int(),
  nombre: z.string(),
})

const branchConfigRowSchema = z.object({
  sucursal: z.string(),
  descuento_requiere_autorizacion: z.boolean().nullable().optional(),
})

function serializeSaleLine(item: CreateSaleLineInput): Json {
  if (item.kind === 'mount') {
    return {
      id_montura: item.mountId,
      montura_marca: item.brand,
      montura_modelo: item.model,
      montura_color: item.color,
      montura_texto: item.text,
      montura_cantidad: '1',
      montura_precio: item.price,
    }
  }

  return {
    id_oftalmico: item.resinId,
    descripcion: item.description,
    diseno: item.design,
    linea: item.line,
    material: item.material,
    tecnologia: item.technology,
    texto: item.text,
    cantidad: '1',
    precio: item.price,
  }
}

async function extractFunctionErrorMessage(error: unknown, fallback: string): Promise<string> {
  if (error instanceof FunctionsHttpError) {
    try {
      const response = error.context as Response | undefined
      if (response && typeof response.json === 'function') {
        const body: unknown = await response.json()
        if (
          typeof body === 'object' &&
          body !== null &&
          'error' in body &&
          typeof (body as { error: unknown }).error === 'string'
        ) {
          return (body as { error: string }).error
        }
      }
    } catch {
      // Fallback si el body no es JSON.
    }
  }
  return mapSupabaseError(error, fallback).message
}

/**
 * Implementación Supabase de `SalesRepository` (≈ `SaleRemoteDataSourceImpl` +
 * `DiscountRemoteDataSourceImpl` + `SellerRemoteDataSourceImpl` en Flutter).
 */
export const supabaseSalesRepository: SalesRepository = {
  async create(input: CreateSaleInput): Promise<Sale> {
    const client = getSupabaseClient()
    // Una sola transacción en Postgres (`create_sale`): crea venta, líneas, descuenta stock y registra abono inicial.
    const { data, error } = await client.rpc('create_sale', {
      p_sale: {
        sucursal: input.branch,
        fecha: input.date,
        paciente_id: input.patientId,
        paciente_nombre: input.patientName,
        autor_nombre: input.sellerName,
        total: input.total,
        descuento: input.discount,
        motivo_descuento: input.discountReason,
        a_cuenta: input.paidAmount,
      },
      p_items: input.items.map(serializeSaleLine),
      p_payment: input.paymentMethod ? { metodo_pago: input.paymentMethod } : null,
    })

    if (error) {
      throw mapSupabaseError(error, 'No se pudo registrar la venta.')
    }

    return mapSaleRowToDomain(data)
  },

  async listSellers(): Promise<Seller[]> {
    const client = getSupabaseClient()
    const { data, error } = await client
      .from('vendedores')
      .select('id, nombre')
      .order('nombre', { ascending: true })

    if (error) {
      throw mapSupabaseError(error, 'No se pudieron cargar los vendedores.')
    }

    const parsed = z.array(sellerRowSchema).safeParse(data ?? [])
    if (!parsed.success) {
      throw mapSupabaseError(parsed.error, 'La lista de vendedores no tiene el formato esperado.')
    }

    return parsed.data.map((row) => ({
      id: row.id,
      name: row.nombre,
    }))
  },

  async getBranchesRequiringDiscountAuth(): Promise<string[]> {
    const client = getSupabaseClient()
    const { data, error } = await client
      .from('sucursal_config')
      .select('sucursal, descuento_requiere_autorizacion')

    if (error) {
      throw mapSupabaseError(error, 'No se pudo consultar la política de descuentos.')
    }

    const parsed = z.array(branchConfigRowSchema).safeParse(data ?? [])
    if (!parsed.success) {
      return []
    }

    return parsed.data
      .filter((row) => row.descuento_requiere_autorizacion === true)
      .map((row) => row.sucursal)
  },

  async authorizeDiscount({
    supervisorEmail,
    supervisorPassword,
    amount,
  }: AuthorizeDiscountInput): Promise<void> {
    const client = getSupabaseClient()
    // Edge Function `authorize-discount`: valida al supervisor y registra autorización de un solo uso
    // que consume el trigger `trg_ventas_descuento` al ejecutar `create_sale`.
    const { error } = await client.functions.invoke('authorize-discount', {
      body: {
        supervisorEmail,
        supervisorPassword,
        amount,
      },
    })

    if (error) {
      const message = await extractFunctionErrorMessage(error, 'No se pudo autorizar el descuento.')
      throw new AppException({ kind: 'unauthorized', message, cause: error })
    }
  },
}
