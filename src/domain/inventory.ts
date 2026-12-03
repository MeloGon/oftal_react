import type { PaginatedResult } from './patient'

// Traducción de `MountModel` y `ResinModel` (`oftal_web/lib/shared/models/`).
// `Mount.id` es `string`: los armazones heredados tienen ids bigint de hasta 17 dígitos.
export interface Mount {
  readonly id: string
  readonly brand: string
  readonly model: string
  readonly color: string
  readonly description: string
  readonly price: number
  readonly branchName: string
  readonly barcode: string
  readonly stock: number
}

// `Resin.id` también es `string`: `id_oftalmico` es `bigint` y en datos legados supera `MAX_SAFE_INTEGER`.
export interface Resin {
  readonly id: string
  readonly description: string | null
  readonly design: string | null
  readonly line: string | null
  readonly material: string | null
  readonly technology: string | null
  readonly text: string | null
  readonly quantity: number | null
  readonly price: number | null
  readonly internalPrice: number | null
}

export type StockFilter = 'all' | 'low' | 'out'

export type InventoryRemoveOutcome = 'deleted' | 'archived'

export interface StockCounts {
  readonly all: number
  readonly low: number
  readonly out: number
}

export interface SearchMountsForSaleParams {
  readonly query: string
  readonly branch: string | null
  readonly page: number
  readonly pageSize: number
}

export interface SearchResinsForSaleParams {
  readonly query: string
  readonly page: number
  readonly pageSize: number
}

export interface MountInventoryFilters {
  readonly query?: string
  readonly branch?: string | null
  readonly stock?: StockFilter
  readonly page: number
  readonly pageSize: number
}

export interface ResinInventoryFilters {
  readonly query?: string
  readonly stock?: StockFilter
  readonly page: number
  readonly pageSize: number
}

export interface SaveMountInput {
  readonly brand: string
  readonly model: string
  readonly color: string
  readonly description: string
  readonly price: number
  readonly branchName: string
  readonly barcode: string
  readonly stock: number
}

export interface UpdateMountInput extends SaveMountInput {
  readonly id: string
}

export interface SaveResinInput {
  readonly description: string
  readonly design: string
  readonly line: string
  readonly material: string
  readonly technology: string
  readonly text: string
  readonly quantity: number
  readonly price: number
  readonly internalPrice: number
}

export interface UpdateResinInput extends SaveResinInput {
  readonly id: string
}

export interface MountsRepository {
  searchForSale(params: SearchMountsForSaleParams): Promise<PaginatedResult<Mount>>
  listInventory(filters: MountInventoryFilters): Promise<PaginatedResult<Mount>>
  countByStock(filters: { query?: string; branch?: string | null }): Promise<StockCounts>
  create(input: SaveMountInput): Promise<Mount>
  update(input: UpdateMountInput): Promise<void>
  /** RPC `remove_mount`: elimina si nunca se vendió o archiva si tiene ventas asociadas. */
  remove(id: string): Promise<InventoryRemoveOutcome>
}

export interface ResinsRepository {
  searchForSale(params: SearchResinsForSaleParams): Promise<PaginatedResult<Resin>>
  listInventory(filters: ResinInventoryFilters): Promise<PaginatedResult<Resin>>
  countByStock(filters: { query?: string }): Promise<StockCounts>
  create(input: SaveResinInput): Promise<Resin>
  update(input: UpdateResinInput): Promise<void>
  /** RPC `remove_resin`: elimina si nunca se vendió o archiva si tiene ventas asociadas. */
  remove(id: string): Promise<InventoryRemoveOutcome>
}
