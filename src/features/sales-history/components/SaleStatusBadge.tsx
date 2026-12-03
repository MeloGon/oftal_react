import { CheckCircle2, CircleDashed, HandCoins } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { getSalePaymentStatus, type Sale, type SalePaymentStatus } from '@/domain'
import { cn } from '@/lib/utils'

interface StatusMeta {
  readonly label: string
  readonly icon: typeof CheckCircle2
  readonly badgeClass: string
  readonly iconBoxClass: string
}

const STATUS_META: Readonly<Record<SalePaymentStatus, StatusMeta>> = {
  paid: {
    label: 'Pagado',
    icon: CheckCircle2,
    badgeClass: 'border-success/30 bg-success/15 text-success hover:bg-success/15',
    iconBoxClass: 'bg-success/15 text-success',
  },
  pending: {
    label: 'Pendiente',
    icon: CircleDashed,
    badgeClass: 'border-primary/30 bg-primary/10 text-primary hover:bg-primary/10',
    iconBoxClass: 'bg-primary/10 text-primary',
  },
  balance: {
    label: 'Con saldo',
    icon: HandCoins,
    badgeClass:
      'border-warning/40 bg-warning/20 text-warning-foreground dark:text-warning hover:bg-warning/20',
    iconBoxClass: 'bg-warning/20 text-warning-foreground dark:text-warning',
  },
}

export function SaleStatusBadge({
  sale,
  className,
}: {
  readonly sale: Pick<Sale, 'balanceDue' | 'paidAmount'>
  readonly className?: string
}) {
  const status = getSalePaymentStatus(sale)
  const meta = STATUS_META[status]
  const Icon = meta.icon

  return (
    <Badge variant="outline" className={cn('gap-1 font-medium', meta.badgeClass, className)}>
      <Icon className="size-3" />
      {meta.label}
    </Badge>
  )
}

export function SaleStatusIconBox({
  sale,
  className,
}: {
  readonly sale: Pick<Sale, 'balanceDue' | 'paidAmount'>
  readonly className?: string
}) {
  const status = getSalePaymentStatus(sale)
  const meta = STATUS_META[status]
  const Icon = meta.icon

  return (
    <div
      aria-hidden="true"
      className={cn(
        'flex size-10 shrink-0 items-center justify-center rounded-md',
        meta.iconBoxClass,
        className,
      )}
    >
      <Icon className="size-4.5" />
    </div>
  )
}
