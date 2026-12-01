import { ShieldCheck } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { getErrorMessage, type ActivityEntry } from '@/domain'
import { formatCurrency, formatDateTime } from '@/lib/format'

interface RecentActivityCardProps {
  readonly entries: readonly ActivityEntry[]
  readonly isPending: boolean
  readonly error: unknown
}

function getDetailText(detail: Record<string, unknown>, key: string): string {
  const value = detail[key]
  return typeof value === 'string' ? value : ''
}

/** Traduce una entrada de `audit_logs` a una frase legible (≈ `_describe` en `dashboard_view.dart`). */
function describeActivity(entry: ActivityEntry): string {
  const folio = getDetailText(entry.detail, 'folio') || entry.entityId

  switch (entry.action) {
    case 'create_sale': {
      const actor = getDetailText(entry.detail, 'creado_por_nombre') || entry.userEmail
      const seller = getDetailText(entry.detail, 'vendedor')
      return `${actor} registró la venta ${folio}${seller ? ` (vendedor: ${seller})` : ''}`
    }
    case 'delete_sale':
      return `${entry.userEmail} eliminó la venta ${folio}`
    case 'change_date':
      return `${entry.userEmail} cambió la fecha de la venta ${entry.entityId}`
    case 'register_payment': {
      const rawAmount = entry.detail.monto
      const amount = typeof rawAmount === 'number' ? rawAmount : Number(rawAmount)
      const amountLabel =
        Number.isFinite(amount) && rawAmount !== undefined ? ` de ${formatCurrency(amount)}` : ''
      return `${entry.userEmail} registró un pago${amountLabel} en la venta ${entry.entityId}`
    }
    case 'delete_patient':
      return `${entry.userEmail} eliminó un paciente`
    case 'archive_patient':
      return `${entry.userEmail} archivó un paciente`
    case 'restore_patient':
      return `${entry.userEmail} restauró un paciente`
    default:
      return `${entry.userEmail} · ${entry.action}`
  }
}

export function RecentActivityCard({ entries, isPending, error }: RecentActivityCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <ShieldCheck className="size-4 text-primary" />
          Actividad reciente
        </CardTitle>
      </CardHeader>

      <CardContent>
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {getErrorMessage(error)}
          </p>
        ) : isPending ? (
          <div className="space-y-3">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        ) : entries.length === 0 ? (
          <p className="text-sm text-muted-foreground">Todavía no hay actividad registrada.</p>
        ) : (
          <ul className="divide-y divide-border">
            {entries.map((entry, index) => (
              <li
                key={`${entry.action}-${entry.entityId}-${entry.createdAt.toISOString()}-${index}`}
                className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
              >
                <p className="text-sm text-foreground">{describeActivity(entry)}</p>
                <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                  {formatDateTime(entry.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
