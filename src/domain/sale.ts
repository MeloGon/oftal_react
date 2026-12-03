import type { Seller } from './finance'

// Traducción de `SalesModel` y `SalesDetailsModel` (`oftal_web/lib/shared/models/`).
// `patientId` y `mountId` son `string` por precisión de `bigint`.
export interface Sale {
  readonly id: string
  readonly folio: string
  readonly branch: string
  readonly dateLabel: string
  readonly updatedDate: string | null
  readonly saleDateIso: string | null
  readonly patientName: string
  readonly patientId: string | null
  readonly authorName: string
  readonly total: number
  readonly discount: number
  readonly totalWithDiscount: number
  readonly paidAmount: number
  readonly balanceDue: number
}

export interface SaleItem {
  readonly id: string
  readonly saleId: string
  readonly folioSale: string | null
  readonly dateLabel: string | null
  readonly updatedDate: string | null
  readonly patientName: string | null
  readonly resinId: number | null
  readonly description: string | null
  readonly design: string | null
  readonly line: string | null
  readonly material: string | null
  readonly technology: string | null
  readonly serie: string | null
  readonly text: string | null
  readonly quantity: string | null
  readonly price: number | null
  readonly mountId: string | null
  readonly mount: string | null
  readonly mountBrand: string | null
  readonly mountModel: string | null
  readonly mountColor: string | null
  readonly mountQuantity: string | null
  readonly mountPrice: number | null
  readonly mountText: string | null
}

/** Línea de producto nueva enviada a la RPC `create_sale` (1 unidad por línea). */
export type CreateSaleLineInput =
  | {
      readonly kind: 'mount'
      readonly mountId: string
      readonly brand: string
      readonly model: string
      readonly color: string
      readonly text: string
      readonly price: number
    }
  | {
      readonly kind: 'resin'
      readonly resinId: number
      readonly description: string | null
      readonly design: string | null
      readonly line: string | null
      readonly material: string | null
      readonly technology: string | null
      readonly text: string | null
      readonly price: number
    }

export interface CreateSaleInput {
  readonly branch: string
  /** Fecha `yyyy-MM-dd`. */
  readonly date: string
  readonly patientId: string
  readonly patientName: string
  readonly sellerName: string
  readonly total: number
  readonly discount: number
  readonly discountReason: string | null
  readonly paidAmount: number
  readonly paymentMethod: string | null
  readonly items: readonly CreateSaleLineInput[]
}

export interface AuthorizeDiscountInput {
  readonly supervisorEmail: string
  readonly supervisorPassword: string
  readonly amount: number
}

export type SaleStatusFilter = 'all' | 'balance' | 'paid'

export interface SaleHistoryFilterBase {
  readonly query?: string
  readonly branch?: string | null
  readonly seller?: string | null
  /** Fecha `yyyy-MM-dd` sobre `fecha_actualizada`. */
  readonly date?: string | null
}

export interface SaleHistoryFilters extends SaleHistoryFilterBase {
  readonly status?: SaleStatusFilter
  readonly page: number
  readonly pageSize: number
}

export interface SalePageResult {
  readonly items: Sale[]
  readonly total: number
}

export interface SaleStatusCounts {
  readonly all: number
  readonly balance: number
  readonly paid: number
}

export interface SaleSellerSummary {
  readonly name: string
  readonly salesCount: number
}

export interface DeleteSaleInput {
  readonly saleId: string
  readonly supervisorEmail?: string
  readonly supervisorPassword?: string
}

export type SalePaymentStatus = 'paid' | 'pending' | 'balance'

/** "paid" sin saldo, "pending" sin ningún abono, "balance" si ya se abonó algo (≈ `saleStatus` en Flutter). */
export function getSalePaymentStatus(
  sale: Pick<Sale, 'balanceDue' | 'paidAmount'>,
): SalePaymentStatus {
  if (sale.balanceDue <= 0) return 'paid'
  if (sale.paidAmount <= 0) return 'pending'
  return 'balance'
}

/** Extrae etiqueta, cantidad e importe de una línea persistida en `venta_items`. */
export function getSaleItemDisplay(item: SaleItem): {
  readonly label: string
  readonly sublabel: string | null
  readonly quantity: string
  readonly price: number
} {
  const description = item.description?.trim()
  const mount = item.mount?.trim()
  const brandModel = [item.mountBrand, item.mountModel]
    .filter((part): part is string => Boolean(part?.trim()))
    .join(' ')
    .trim()

  const label =
    description || mount || brandModel || item.text?.trim() || item.mountText?.trim() || 'Producto'

  let sublabel: string | null = null
  if (item.mountId || brandModel || mount) {
    sublabel = item.mountColor?.trim() ? `Color: ${item.mountColor.trim()}` : null
  } else {
    const specs = [item.design, item.line, item.material, item.technology]
      .filter((part): part is string => Boolean(part?.trim()))
      .join(' / ')
    if (specs && specs !== label) {
      sublabel = specs
    }
  }

  const quantity = item.quantity?.trim() || item.mountQuantity?.trim() || '1'
  const price = (item.price ?? 0) > 0 ? (item.price ?? 0) : (item.mountPrice ?? 0)

  return { label, sublabel, quantity, price }
}

/** Contrato de ventas, historial y reglas de descuento (≈ `SaleRepository` + `DiscountRemoteDataSource`). */
export interface SalesRepository {
  create(input: CreateSaleInput): Promise<Sale>
  listSellers(): Promise<Seller[]>
  getBranchesRequiringDiscountAuth(): Promise<string[]>
  authorizeDiscount(input: AuthorizeDiscountInput): Promise<void>
  searchTable(filters: SaleHistoryFilters): Promise<SalePageResult>
  countByStatus(filters: SaleHistoryFilterBase): Promise<SaleStatusCounts>
  listSaleSellers(): Promise<SaleSellerSummary[]>
  getDetails(saleId: string): Promise<SaleItem[]>
  updateDate(saleId: string, date: string): Promise<void>
  delete(input: DeleteSaleInput): Promise<void>
}
