import {
  AppException,
  type CreateExpenseCategoryInput,
  type CreateExpenseInput,
  type ExpenseCategory,
  type ExpensePageResult,
  type ExpensesRepository,
  type ExpenseTableFilters,
  type UpdateExpenseInput,
} from '@/domain'
import { escapeLikeInOr } from '@/lib/escape-like'
import { getSupabaseClient } from './client'
import { mapSupabaseError } from './error-mapper'
import { mapExpenseCategoryRowToDomain, mapExpenseRowToDomain } from './mappers/expense.mapper'

/**
 * Implementación Supabase de `ExpensesRepository` (≈ `ExpenseRemoteDataSourceImpl` en Flutter).
 */
export const supabaseExpensesRepository: ExpensesRepository = {
  async searchTable(filters: ExpenseTableFilters): Promise<ExpensePageResult> {
    const client = getSupabaseClient()
    let q = client
      .from('egresos')
      .select('*, categorias_egresos(nombre, color)', { count: 'exact' })

    const text = (filters.query ?? '').trim()
    if (text.length > 0) {
      const escaped = escapeLikeInOr(text)
      q = q.or(`descripcion.ilike.%${escaped}%,comprobante.ilike.%${escaped}%`)
    }
    if (filters.branch) {
      q = q.eq('sucursal', filters.branch)
    }

    const from = Math.max(0, (filters.page - 1) * filters.pageSize)
    const to = from + filters.pageSize - 1

    const { data, count, error } = await q
      .order('fecha', { ascending: false })
      .order('created_at', { ascending: false })
      .range(from, to)

    if (error) {
      throw mapSupabaseError(error, 'No se pudieron cargar los egresos.')
    }

    return {
      items: (data ?? []).map((row) => mapExpenseRowToDomain(row)),
      total: count ?? 0,
    }
  },

  async create(input: CreateExpenseInput): Promise<void> {
    const client = getSupabaseClient()
    const { error } = await client.from('egresos').insert({
      fecha: input.date,
      categoria_id: input.categoryId,
      descripcion: input.description,
      monto: input.amount,
      metodo_pago: input.paymentMethod,
      comprobante: input.receipt,
      sucursal: input.branchName,
      registrado_por: input.registeredBy,
      notas: input.notes,
    })

    if (error) {
      throw mapSupabaseError(error, 'No se pudo registrar el egreso.')
    }
  },

  async update(input: UpdateExpenseInput): Promise<void> {
    const client = getSupabaseClient()
    const { data, error } = await client
      .from('egresos')
      .update({
        fecha: input.date,
        categoria_id: input.categoryId,
        descripcion: input.description,
        monto: input.amount,
        metodo_pago: input.paymentMethod,
        comprobante: input.receipt,
        sucursal: input.branchName,
        notas: input.notes,
      })
      .eq('id', input.id)
      .select('id')

    if (error) {
      throw mapSupabaseError(error, 'No se pudo actualizar el egreso.')
    }

    if (!data || data.length === 0) {
      throw new AppException({
        kind: 'unauthorized',
        message: 'El egreso ya no existe o no tienes permiso para editarlo.',
      })
    }
  },

  async delete(id: string): Promise<void> {
    const client = getSupabaseClient()
    const { error } = await client.from('egresos').delete().eq('id', id)

    if (error) {
      throw mapSupabaseError(error, 'No se pudo eliminar el egreso.')
    }
  },

  async listCategories(): Promise<ExpenseCategory[]> {
    const client = getSupabaseClient()
    const { data, error } = await client
      .from('categorias_egresos')
      .select('id, nombre, color')
      .order('nombre', { ascending: true })

    if (error) {
      throw mapSupabaseError(error, 'No se pudieron cargar las categorías de egresos.')
    }

    return (data ?? []).map((row) => mapExpenseCategoryRowToDomain(row))
  },

  async createCategory(input: CreateExpenseCategoryInput): Promise<void> {
    const client = getSupabaseClient()
    const { error } = await client.from('categorias_egresos').insert({
      nombre: input.name,
      color: input.color,
    })

    if (error) {
      throw mapSupabaseError(error, 'No se pudo agregar la categoría.')
    }
  },

  async deleteCategory(id: number): Promise<void> {
    const client = getSupabaseClient()
    const { error } = await client.from('categorias_egresos').delete().eq('id', id)

    if (error) {
      throw mapSupabaseError(
        error,
        'No se pudo eliminar la categoría. Verifica que no tenga egresos asociados.',
      )
    }
  },
}
