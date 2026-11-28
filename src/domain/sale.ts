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
  readonly id: number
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
