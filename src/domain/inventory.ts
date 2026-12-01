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

export interface Resin {
  readonly id: number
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

export interface MountsRepository {
  searchForSale(params: SearchMountsForSaleParams): Promise<PaginatedResult<Mount>>
}

export interface ResinsRepository {
  searchForSale(params: SearchResinsForSaleParams): Promise<PaginatedResult<Resin>>
}
