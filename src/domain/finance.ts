import type { AuditLogSearchFilters, AuditLogStats } from './admin'
import type { PaginatedResult } from './patient'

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
  readonly id: string | null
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

export const EXPENSE_CATEGORY_PRESET_COLORS = [
  '#6366F1',
  '#EF4444',
  '#F59E0B',
  '#10B981',
  '#0EA5E9',
  '#8B5CF6',
  '#EC4899',
  '#14B8A6',
  '#F97316',
  '#D97706',
] as const

export const DEFAULT_EXPENSE_CATEGORY_COLOR = EXPENSE_CATEGORY_PRESET_COLORS[0]

const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/

/** Garantiza un color hex válido de 6 dígitos para datos de categorías guardados en BD. */
export function normalizeHexColor(value: string | null | undefined): string {
  const trimmed = value?.trim() ?? ''
  return HEX_COLOR_REGEX.test(trimmed) ? trimmed : DEFAULT_EXPENSE_CATEGORY_COLOR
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

export interface ExpenseTableFilters {
  readonly query?: string
  readonly branch?: string | null
  readonly page: number
  readonly pageSize: number
}

export interface ExpensePageResult {
  readonly items: Expense[]
  readonly total: number
}

export interface CreateExpenseInput {
  /** Fecha `yyyy-MM-dd`. */
  readonly date: string
  readonly categoryId: number | null
  readonly description: string
  readonly amount: number
  readonly paymentMethod: PaymentMethod
  readonly receipt: string | null
  readonly branchName: string | null
  readonly registeredBy: string | null
  readonly notes: string | null
}

export interface UpdateExpenseInput {
  readonly id: string
  /** Fecha `yyyy-MM-dd`. */
  readonly date: string
  readonly categoryId: number | null
  readonly description: string
  readonly amount: number
  readonly paymentMethod: PaymentMethod
  readonly receipt: string | null
  readonly branchName: string | null
  readonly notes: string | null
}

export interface CreateExpenseCategoryInput {
  readonly name: string
  readonly color: string
}

/** Contrato de egresos y sus categorías (≈ `ExpenseRepository` en Flutter). */
export interface ExpensesRepository {
  searchTable(filters: ExpenseTableFilters): Promise<ExpensePageResult>
  create(input: CreateExpenseInput): Promise<void>
  update(input: UpdateExpenseInput): Promise<void>
  delete(id: string): Promise<void>
  listCategories(): Promise<ExpenseCategory[]>
  createCategory(input: CreateExpenseCategoryInput): Promise<void>
  deleteCategory(id: number): Promise<void>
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

export interface CreateAuditLogInput {
  readonly action: string
  readonly entity: string
  readonly entityId: string
  readonly userEmail: string
  readonly detail: Record<string, unknown>
}

/** Contrato de auditoría (≈ `AuditLogRepository` + `SettingsRemoteDataSource.searchAudit/auditStats`). */
export interface AuditLogsRepository {
  log(input: CreateAuditLogInput): Promise<void>
  search(filters: AuditLogSearchFilters): Promise<PaginatedResult<AuditLog>>
  getStats(): Promise<AuditLogStats>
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
