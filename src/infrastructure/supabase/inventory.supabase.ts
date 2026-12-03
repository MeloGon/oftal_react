import {
  AppException,
  type InventoryRemoveOutcome,
  type Mount,
  type MountInventoryFilters,
  type MountsRepository,
  type PaginatedResult,
  type Resin,
  type ResinInventoryFilters,
  type ResinsRepository,
  type SaveMountInput,
  type SaveResinInput,
  type SearchMountsForSaleParams,
  type SearchResinsForSaleParams,
  type StockCounts,
  type UpdateMountInput,
  type UpdateResinInput,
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

function buildActiveMountsSelect(
  columns: string,
  options: { count?: 'exact'; head?: boolean },
  filters: { query?: string; branch?: string | null },
) {
  const client = getSupabaseClient()
  let q = client.from('armazones').select(columns, options).is('archivado_en', null)

  const text = (filters.query ?? '').trim()
  if (text.length > 0) {
    const escaped = escapeLikeInOr(text)
    q = q.or(`marca.ilike.%${escaped}%,modelo.ilike.%${escaped}%`)
  }
  if (filters.branch) {
    q = q.eq('sucursal', filters.branch)
  }

  return q
}

function buildActiveResinsSelect(
  columns: string,
  options: { count?: 'exact'; head?: boolean },
  filters: { query?: string },
) {
  const client = getSupabaseClient()
  let q = client.from('resinas').select(columns, options).is('archivado_en', null)

  const text = (filters.query ?? '').trim()
  if (text.length > 0) {
    const escaped = escapeLikeInOr(text)
    q = q.or(`descripcion.ilike.%${escaped}%,texto.ilike.%${escaped}%`)
  }

  return q
}

function serializeMount(input: SaveMountInput) {
  return {
    marca: input.brand,
    modelo: input.model,
    color: input.color,
    descripcion: input.description,
    precio: input.price,
    sucursal: input.branchName,
    codigo_barras: input.barcode,
    existencias: input.stock,
  }
}

function serializeResin(input: SaveResinInput) {
  return {
    descripcion: input.description,
    diseno: input.design,
    linea: input.line,
    material: input.material,
    tecnologia: input.technology,
    texto: input.text,
    cantidad: input.quantity,
    precio: input.price,
    precio_interno: input.internalPrice,
  }
}

export const supabaseMountsRepository: MountsRepository = {
  async searchForSale({
    query,
    branch,
    page,
    pageSize,
  }: SearchMountsForSaleParams): Promise<PaginatedResult<Mount>> {
    const from = Math.max(0, (page - 1) * pageSize)
    const { data, error, count } = await buildActiveMountsSelect(
      MOUNT_COLUMNS,
      { count: 'exact' },
      { query, branch },
    )
      .gt('existencias', 0)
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

  async listInventory({
    query = '',
    branch = null,
    stock = 'all',
    page,
    pageSize,
  }: MountInventoryFilters): Promise<PaginatedResult<Mount>> {
    let q = buildActiveMountsSelect(MOUNT_COLUMNS, { count: 'exact' }, { query, branch })
    if (stock === 'low') {
      q = q.gte('existencias', 1).lte('existencias', 2)
    } else if (stock === 'out') {
      q = q.eq('existencias', 0)
    }

    const from = Math.max(0, (page - 1) * pageSize)
    const { data, error, count } = await q
      .order('existencias', { ascending: true })
      .order('marca', { ascending: true })
      .range(from, from + pageSize - 1)

    if (error) {
      throw mapSupabaseError(error, 'No se pudieron cargar los armazones.')
    }

    return {
      items: (data ?? []).map((row) => mapMountRowToDomain(row)),
      total: count ?? 0,
    }
  },

  async countByStock(filters: { query?: string; branch?: string | null }): Promise<StockCounts> {
    const [allRes, lowRes, outRes] = await Promise.all([
      buildActiveMountsSelect('id', { count: 'exact', head: true }, filters),
      buildActiveMountsSelect('id', { count: 'exact', head: true }, filters)
        .gte('existencias', 1)
        .lte('existencias', 2),
      buildActiveMountsSelect('id', { count: 'exact', head: true }, filters).eq('existencias', 0),
    ])

    const firstError = allRes.error ?? lowRes.error ?? outRes.error
    if (firstError) {
      throw mapSupabaseError(firstError, 'No se pudieron contar las existencias de armazones.')
    }

    return {
      all: allRes.count ?? 0,
      low: lowRes.count ?? 0,
      out: outRes.count ?? 0,
    }
  },

  async create(input: SaveMountInput): Promise<Mount> {
    const client = getSupabaseClient()
    const { data, error } = await client
      .from('armazones')
      .insert(serializeMount(input))
      .select(MOUNT_COLUMNS)
      .single()

    if (error) {
      throw mapSupabaseError(error, 'No se pudo registrar el armazón.')
    }

    return mapMountRowToDomain(data)
  },

  async update(input: UpdateMountInput): Promise<void> {
    const client = getSupabaseClient()
    const { data, error } = await client
      .from('armazones')
      .update(serializeMount(input))
      .eq('id', input.id)
      .select('id')

    if (error) {
      throw mapSupabaseError(error, 'No se pudo actualizar el armazón.')
    }

    if (!data || data.length === 0) {
      throw new AppException({
        kind: 'unauthorized',
        message: 'El armazón ya no existe o no tienes permiso para editarlo.',
      })
    }
  },

  async remove(id: string): Promise<InventoryRemoveOutcome> {
    const client = getSupabaseClient()
    // `remove_mount` borra el armazón si nunca se vendió o lo archiva si ya fue vendido.
    const { data, error } = await client.rpc('remove_mount', { p_id: id })

    if (error) {
      throw mapSupabaseError(error, 'No se pudo eliminar el armazón.')
    }

    return data === 'archived' ? 'archived' : 'deleted'
  },
}

export const supabaseResinsRepository: ResinsRepository = {
  async searchForSale({
    query,
    page,
    pageSize,
  }: SearchResinsForSaleParams): Promise<PaginatedResult<Resin>> {
    const from = Math.max(0, (page - 1) * pageSize)
    const { data, error, count } = await buildActiveResinsSelect(
      RESIN_COLUMNS,
      { count: 'exact' },
      { query },
    )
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

  async listInventory({
    query = '',
    stock = 'all',
    page,
    pageSize,
  }: ResinInventoryFilters): Promise<PaginatedResult<Resin>> {
    let q = buildActiveResinsSelect(RESIN_COLUMNS, { count: 'exact' }, { query })
    if (stock === 'low') {
      q = q.gte('cantidad', 1).lte('cantidad', 2)
    } else if (stock === 'out') {
      q = q.eq('cantidad', 0)
    }

    const from = Math.max(0, (page - 1) * pageSize)
    const { data, error, count } = await q
      .order('cantidad', { ascending: true })
      .order('descripcion', { ascending: true })
      .range(from, from + pageSize - 1)

    if (error) {
      throw mapSupabaseError(error, 'No se pudieron cargar las resinas.')
    }

    return {
      items: (data ?? []).map((row) => mapResinRowToDomain(row)),
      total: count ?? 0,
    }
  },

  async countByStock(filters: { query?: string }): Promise<StockCounts> {
    const [allRes, lowRes, outRes] = await Promise.all([
      buildActiveResinsSelect('id_oftalmico', { count: 'exact', head: true }, filters),
      buildActiveResinsSelect('id_oftalmico', { count: 'exact', head: true }, filters)
        .gte('cantidad', 1)
        .lte('cantidad', 2),
      buildActiveResinsSelect('id_oftalmico', { count: 'exact', head: true }, filters).eq(
        'cantidad',
        0,
      ),
    ])

    const firstError = allRes.error ?? lowRes.error ?? outRes.error
    if (firstError) {
      throw mapSupabaseError(firstError, 'No se pudieron contar las existencias de resinas.')
    }

    return {
      all: allRes.count ?? 0,
      low: lowRes.count ?? 0,
      out: outRes.count ?? 0,
    }
  },

  async create(input: SaveResinInput): Promise<Resin> {
    const client = getSupabaseClient()
    const { data, error } = await client
      .from('resinas')
      .insert(serializeResin(input))
      .select(RESIN_COLUMNS)
      .single()

    if (error) {
      throw mapSupabaseError(error, 'No se pudo registrar la resina.')
    }

    return mapResinRowToDomain(data)
  },

  async update(input: UpdateResinInput): Promise<void> {
    const client = getSupabaseClient()
    const { data, error } = await client
      .from('resinas')
      .update(serializeResin(input))
      .eq('id_oftalmico', input.id)
      .select('id_oftalmico')

    if (error) {
      throw mapSupabaseError(error, 'No se pudo actualizar la resina.')
    }

    if (!data || data.length === 0) {
      throw new AppException({
        kind: 'unauthorized',
        message: 'La resina ya no existe o no tienes permiso para editarla.',
      })
    }
  },

  async remove(id: string): Promise<InventoryRemoveOutcome> {
    const client = getSupabaseClient()
    // `remove_resin` borra la resina si nunca se vendió o la archiva si ya fue vendida.
    const { data, error } = await client.rpc('remove_resin', { p_id: id })

    if (error) {
      throw mapSupabaseError(error, 'No se pudo eliminar la resina.')
    }

    return data === 'archived' ? 'archived' : 'deleted'
  },
}
