// Traducción de `PaymentModel`, `DailyPaymentModel`, `ExpenseModel`, `ExpenseCategoryModel`,
// `SellerModel`, `AuditLogModel` y `DashboardSummaryModel`.
export type PaymentType = 'nueva_venta' | 'abono_saldo'

export const PAYMENT_METHODS = [
  'efectivo',
  'tarjeta',
  'transferencia',
  'yape',
  'nomina',
  'otro',
] as const

export type PaymentMethod = (typeof PAYMENT_METHODS)[number]

export const PAYMENT_METHOD_LABELS: Readonly<Record<PaymentMethod, string>> = {
  efectivo: 'Efectivo',
  tarjeta: 'Tarjeta',
  transferencia: 'Transferencia',
  yape: 'Yape',
  nomina: 'Nómina',
  otro: 'Otro',
}

export function getPaymentMethodLabel(value: string | null | undefined): string {
  if (!value) return PAYMENT_METHOD_LABELS.otro
  const normalized = value.toLowerCase()
  if (normalized in PAYMENT_METHOD_LABELS) {
    return PAYMENT_METHOD_LABELS[normalized as PaymentMethod]
  }
  return PAYMENT_METHOD_LABELS.otro
}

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

export interface RegisterPaymentInput {
  readonly saleId: string
  readonly amount: number
  /** Fecha `yyyy-MM-dd`. */
  readonly date: string
  readonly method: PaymentMethod
  readonly notes?: string | null
}

/** Contrato de pagos/abonos (≈ `PaymentRepository` en Flutter). */
export interface PaymentsRepository {
  listBySale(saleId: string): Promise<Payment[]>
  registerPayment(input: RegisterPaymentInput): Promise<void>
}
