import { format, isValid, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'

const currencyFormatter = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

/** Formatea montos en soles peruanos (≈ `double.toCurrency()` en `oftal_web`: `S/. 4,870.50`). */
export function formatCurrency(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0
  return `S/. ${currencyFormatter.format(safe)}`
}

export function pluralizeSales(count: number): string {
  return `${count} ${count === 1 ? 'venta' : 'ventas'}`
}

export function pluralizeUnits(count: number): string {
  return `${count} ${count === 1 ? 'unidad' : 'unidades'}`
}

/** Parsea fechas ISO `yyyy-MM-dd` o ISO completas de forma segura (sin desfase por zona horaria). */
function parseSafeDate(value: string | Date | null | undefined): Date | null {
  if (!value) return null
  const date = value instanceof Date ? value : parseISO(value)
  return isValid(date) ? date : null
}

/** Ej. `30/11/2026`. */
export function formatShortDate(value: string | Date | null | undefined): string {
  const date = parseSafeDate(value)
  return date ? format(date, 'dd/MM/yyyy') : ''
}

/** Ej. `30/11/2026 14:35`. */
export function formatDateTime(value: string | Date | null | undefined): string {
  const date = parseSafeDate(value)
  return date ? format(date, 'dd/MM/yyyy HH:mm') : ''
}

/** Ej. `noviembre`. */
export function formatMonthName(isoDate: string | null | undefined): string {
  const date = parseSafeDate(isoDate)
  return date ? format(date, 'MMMM', { locale: es }) : ''
}

/** Ej. `lun 24` (sin punto final). */
export function formatWeekdayDay(isoDate: string | null | undefined): string {
  const date = parseSafeDate(isoDate)
  return date ? format(date, 'EEE d', { locale: es }).replace(/\./g, '') : ''
}
