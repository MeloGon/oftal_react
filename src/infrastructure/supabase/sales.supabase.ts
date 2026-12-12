import { FunctionsHttpError } from '@supabase/supabase-js'
import { z } from 'zod'
import {
  AppException,
  type AuthorizeDiscountInput,
  type CreateSaleInput,
  type CreateSaleLineInput,
  type DeleteSaleInput,
  type Sale,
  type SaleHistoryFilterBase,
  type SaleHistoryFilters,
  type SaleItem,
  type SalePageResult,
  type SaleSellerSummary,
  type SalesRepository,
  type SaleStatusCounts,
  type Seller,
} from '@/domain'
import { escapeLike, escapeLikeInOr } from '@/lib/escape-like'
import { getSupabaseClient } from './client'
import type { Json } from './database.types'
import { mapSupabaseError } from './error-mapper'
import { mapSaleItemRowToDomain, SALE_ITEM_COLUMNS } from './mappers/sale-item.mapper'
import { mapSaleRowToDomain, SALE_COLUMNS } from './mappers/sale.mapper'

const sellerRowSchema = z.object({
  id: z.coerce.number().int(),
  nombre: z.string(),
})

const saleSellerRowSchema = z.object({
  name: z.string(),
  sales_count: z.coerce.number().int().catch(0),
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

function buildFilteredSalesSelect(
  columns: string,
  selectOptions: { count?: 'exact'; head?: boolean },
  filters: SaleHistoryFilterBase,
) {
  const client = getSupabaseClient()
  let q = client.from('ventas').select(columns, selectOptions)

  const text = (filters.query ?? '').trim()
  if (text.length > 0) {
    const escaped = escapeLikeInOr(text)
    q = q.or(`paciente_nombre.ilike.%${escaped}%,folio.ilike.%${escaped}%`)
  }
  if (filters.branch) {
    q = q.eq('sucursal', filters.branch)
  }
  // `ilike` sin comodines = igualdad sin distinguir mayúsculas ("MITZI" = "Mitzi").
  if (filters.seller) {
    q = q.ilike('autor_nombre', escapeLike(filters.seller))
  }
  if (filters.date) {
    q = q.eq('fecha_actualizada', filters.date)
  }

  return q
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
      .eq('activo', true)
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

  async searchTable(filters: SaleHistoryFilters): Promise<SalePageResult> {
    let q = buildFilteredSalesSelect(SALE_COLUMNS, { count: 'exact' }, filters)
    if (filters.status === 'balance') {
      q = q.gt('resta', 0)
    } else if (filters.status === 'paid') {
      q = q.eq('resta', 0)
    }

    const from = Math.max(0, (filters.page - 1) * filters.pageSize)
    const to = from + filters.pageSize - 1

    const { data, count, error } = await q
      .order('fecha_actualizada', { ascending: false })
      // Desempate estable: sin él, dos ventas del mismo día saltan entre páginas.
      .order('id', { ascending: false })
      .range(from, to)

    if (error) {
      throw mapSupabaseError(error, 'No se pudo cargar el historial de ventas.')
    }

    return {
      items: (data ?? []).map((row) => mapSaleRowToDomain(row)),
      total: count ?? 0,
    }
  },

  async countByStatus(filters: SaleHistoryFilterBase): Promise<SaleStatusCounts> {
    // `head: true` devuelve solo el encabezado de conteo sin transferir filas.
    const [allRes, balanceRes, paidRes] = await Promise.all([
      buildFilteredSalesSelect('id', { count: 'exact', head: true }, filters),
      buildFilteredSalesSelect('id', { count: 'exact', head: true }, filters).gt('resta', 0),
      buildFilteredSalesSelect('id', { count: 'exact', head: true }, filters).eq('resta', 0),
    ])

    const firstError = allRes.error ?? balanceRes.error ?? paidRes.error
    if (firstError) {
      throw mapSupabaseError(firstError, 'No se pudieron contar las ventas por estado.')
    }

    return {
      all: allRes.count ?? 0,
      balance: balanceRes.count ?? 0,
      paid: paidRes.count ?? 0,
    }
  },

  async listSaleSellers(): Promise<SaleSellerSummary[]> {
    const client = getSupabaseClient()
    const { data, error } = await client.rpc('sale_sellers')

    if (error) {
      throw mapSupabaseError(error, 'No se pudieron cargar los vendedores del historial.')
    }

    const parsed = z.array(saleSellerRowSchema).safeParse(data ?? [])
    if (!parsed.success) {
      throw mapSupabaseError(
        parsed.error,
        'La lista de vendedores del historial no tiene el formato esperado.',
      )
    }

    return parsed.data.map((row) => ({
      name: row.name,
      salesCount: row.sales_count,
    }))
  },

  async getDetails(saleId: string): Promise<SaleItem[]> {
    const client = getSupabaseClient()
    // Por `venta_id`, no por folio: en datos legados el folio puede repetirse.
    const { data, error } = await client
      .from('venta_items')
      .select(SALE_ITEM_COLUMNS)
      .eq('venta_id', saleId)
      .order('id', { ascending: true })

    if (error) {
      throw mapSupabaseError(error, 'No se pudieron cargar los productos de la venta.')
    }

    return (data ?? []).map((row) => mapSaleItemRowToDomain(row))
  },

  async updateDate(saleId: string, date: string): Promise<void> {
    const client = getSupabaseClient()
    // Solo `fecha_actualizada`: el trigger de auditoría registra el cambio y la RLS valida
    // tanto el permiso individual (`puede_cambiar_fecha`) como `app_config.feature_change_date`.
    const { data, error } = await client
      .from('ventas')
      .update({ fecha_actualizada: date })
      .eq('id', saleId)
      .select('id')

    if (error) {
      throw mapSupabaseError(error, 'No se pudo actualizar la fecha de la venta.')
    }

    if (!data || data.length === 0) {
      throw new AppException({
        kind: 'unauthorized',
        message: 'La venta ya no existe o no tienes permiso para cambiarla.',
      })
    }
  },

  async delete({ saleId, supervisorEmail, supervisorPassword }: DeleteSaleInput): Promise<void> {
    const client = getSupabaseClient()
    // Edge Function `delete-sale`: supervisor+ borra directo; vendedor envía credenciales de supervisor.
    // Devuelve stock de armazones y borra pagos, líneas y venta en una sola transacción.
    const body: Record<string, string> = { saleId }
    if (supervisorEmail) body.supervisorEmail = supervisorEmail
    if (supervisorPassword) body.supervisorPassword = supervisorPassword

    const { error } = await client.functions.invoke('delete-sale', { body })

    if (error) {
      const message = await extractFunctionErrorMessage(error, 'No se pudo eliminar la venta.')
      throw new AppException({ kind: 'server', message, cause: error })
    }
  },
}
