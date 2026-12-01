import type {
  Mount,
  MountsRepository,
  PaginatedResult,
  Resin,
  ResinsRepository,
  SearchMountsForSaleParams,
  SearchResinsForSaleParams,
} from '@/domain'
import { escapeLikeInOr } from '@/lib/escape-like'
import { getSupabaseClient } from './client'
import { mapSupabaseError } from './error-mapper'
import {
  mapMountRowToDomain,
  mapResinRowToDomain,
  MOUNT_COLUMNS,
  RESIN_COLUMNS,
} from './mappers/inventory.mapper'

export const supabaseMountsRepository: MountsRepository = {
  async searchForSale({
    query,
    branch,
    page,
    pageSize,
  }: SearchMountsForSaleParams): Promise<PaginatedResult<Mount>> {
    const client = getSupabaseClient()
    let builder = client
      .from('armazones')
      .select(MOUNT_COLUMNS, { count: 'exact' })
      .is('archivado_en', null)
      .gt('existencias', 0)

    const text = query.trim()
    if (text.length > 0) {
      const escaped = escapeLikeInOr(text)
      builder = builder.or(`marca.ilike.%${escaped}%,modelo.ilike.%${escaped}%`)
    }
    if (branch) {
      builder = builder.eq('sucursal', branch)
    }

    const from = (page - 1) * pageSize
    const { data, error, count } = await builder
      .order('marca', { ascending: true })
      .range(from, from + pageSize - 1)

    if (error) {
      throw mapSupabaseError(error, 'No se pudieron buscar los armazones.')
    }

    return {
      items: (data ?? []).map((row) => mapMountRowToDomain(row)),
      total: count ?? 0,
    }
  },
}

export const supabaseResinsRepository: ResinsRepository = {
  async searchForSale({
    query,
    page,
    pageSize,
  }: SearchResinsForSaleParams): Promise<PaginatedResult<Resin>> {
    const client = getSupabaseClient()
    let builder = client
      .from('resinas')
      .select(RESIN_COLUMNS, { count: 'exact' })
      .is('archivado_en', null)

    const text = query.trim()
    if (text.length > 0) {
      const escaped = escapeLikeInOr(text)
      builder = builder.or(`descripcion.ilike.%${escaped}%,texto.ilike.%${escaped}%`)
    }

    const from = (page - 1) * pageSize
    const { data, error, count } = await builder
      .order('descripcion', { ascending: true })
      .range(from, from + pageSize - 1)

    if (error) {
      throw mapSupabaseError(error, 'No se pudieron buscar las resinas.')
    }

    return {
      items: (data ?? []).map((row) => mapResinRowToDomain(row)),
      total: count ?? 0,
    }
  },
}
