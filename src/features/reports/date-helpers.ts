export const SPANISH_MONTHS = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
] as const

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

export function getTodayIsoLocal(): string {
  const now = new Date()
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`
}

export function getCurrentYearMonth(): { year: number; month: number } {
  const now = new Date()
  return { year: now.getFullYear(), month: now.getMonth() + 1 }
}

/** Devuelve los últimos 6 años (año actual hacia atrás), igual que Flutter. */
export function getRecentYears(count = 6): number[] {
  const currentYear = new Date().getFullYear()
  return Array.from({ length: count }, (_, idx) => currentYear - idx)
}

/** Primer y último día del mes (`month`: 1..12) en formato `yyyy-MM-dd`. */
export function getMonthRangeIso(year: number, month: number): { from: string; to: string } {
  const lastDay = new Date(year, month, 0).getDate()
  return {
    from: `${year}-${pad2(month)}-01`,
    to: `${year}-${pad2(month)}-${pad2(lastDay)}`,
  }
}

/** Ej. `Diciembre 2026`. */
export function formatMonthYear(year: number, month: number): string {
  const name = SPANISH_MONTHS[month - 1] ?? ''
  return `${name} ${year}`.trim()
}

/** Parsea `year`, `month` y `branch` desde `URLSearchParams` con valores por defecto seguros. */
export function parseSellerReportSearchParams(searchParams: URLSearchParams): {
  year: number
  month: number
  branch: string | null
} {
  const fallback = getCurrentYearMonth()
  const rawYear = Number(searchParams.get('year'))
  const rawMonth = Number(searchParams.get('month'))
  const rawBranch = searchParams.get('branch')?.trim() || null

  const year =
    Number.isInteger(rawYear) && rawYear >= 2000 && rawYear <= 2100 ? rawYear : fallback.year
  const month =
    Number.isInteger(rawMonth) && rawMonth >= 1 && rawMonth <= 12 ? rawMonth : fallback.month

  return { year, month, branch: rawBranch }
}

export function buildSellerReportSearchString(params: {
  year: number
  month: number
  branch: string | null
}): string {
  const qs = new URLSearchParams()
  qs.set('year', String(params.year))
  qs.set('month', String(params.month))
  if (params.branch) {
    qs.set('branch', params.branch)
  }
  return `?${qs.toString()}`
}
