// Traducción de `PaymentModel`, `DailyPaymentModel`, `ExpenseModel`, `ExpenseCategoryModel`,
// `SellerModel`, `AuditLogModel` y `DashboardSummaryModel`.
export type PaymentType = 'nueva_venta' | 'abono_saldo'

export interface Payment {
  readonly id: number | null
  readonly saleId: string
  readonly amount: number
  readonly paymentDate: string
  readonly paymentMethod: string | null
  readonly registeredBy: string | null
  readonly registeredByName: string | null
  readonly notes: string | null
  readonly createdAt: string | null
  readonly paymentType: PaymentType
}

export interface DailyPayment {
  readonly id: number | null
  readonly saleId: string
  readonly amount: number
  readonly paymentDate: string
  readonly paymentMethod: string | null
  readonly notes: string | null
  readonly createdAt: string | null
  readonly patientName: string | null
  readonly saleFolio: string | null
  readonly branchName: string | null
  readonly paymentType: PaymentType
  readonly saleTotal: number | null
  readonly balanceDue: number | null
}

export interface ExpenseCategory {
  readonly id: number
  readonly name: string
  readonly color: string
}

export interface Expense {
  readonly id: string
  readonly date: string
  readonly categoryId: number | null
  readonly categoryName: string | null
  readonly categoryColor: string | null
  readonly description: string
  readonly amount: number
  readonly paymentMethod: string
  readonly receipt: string | null
  readonly branchName: string | null
  readonly registeredBy: string | null
  readonly notes: string | null
  readonly createdAt: string | null
}

export interface Seller {
  readonly id: number
  readonly name: string
}

export interface AuditLog {
  readonly id: string
  readonly action: string
  readonly entity: string
  readonly entityId: string
  readonly userEmail: string
  readonly detail: Record<string, unknown>
  readonly createdAt: Date
}
