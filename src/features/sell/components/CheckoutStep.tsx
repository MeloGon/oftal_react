import { useState } from 'react'
import {
  Banknote,
  Briefcase,
  CircleCheck,
  CircleDashed,
  Clock,
  CreditCard,
  Landmark,
  Lock,
  Smartphone,
  Trash2,
  type LucideIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import { SupervisorAuthDialog } from '@/components/shared/SupervisorAuthDialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { PAYMENT_METHOD_LABELS, PAYMENT_METHODS, type PaymentMethod } from '@/domain'
import { formatCurrency } from '@/lib/format'
import { cn } from '@/lib/utils'
import {
  getBalanceDue,
  getCartSubtotal,
  getTotalWithDiscount,
  useSellStore,
} from '@/stores/sell-store'
import {
  useAuthorizeDiscountMutation,
  useSellBranchesQuery,
  useSellPatientReviewsQuery,
  useSellSellersQuery,
} from '../queries'
import { CompactRxTable } from './PatientStep'

const METHOD_ICONS: Readonly<Record<PaymentMethod, LucideIcon>> = {
  efectivo: Banknote,
  tarjeta: CreditCard,
  transferencia: Landmark,
  yape: Smartphone,
  nomina: Briefcase,
  otro: CircleDashed,
}

interface CheckoutStepProps {
  readonly discountNeedsAuth: boolean
  readonly discountAuthorized: boolean
}

export function CheckoutStep({ discountNeedsAuth, discountAuthorized }: CheckoutStepProps) {
  const patient = useSellStore((state) => state.patient)
  const cart = useSellStore((state) => state.cart)
  const seller = useSellStore((state) => state.seller)
  const branch = useSellStore((state) => state.branch)
  const date = useSellStore((state) => state.date)
  const discount = useSellStore((state) => state.discount)
  const discountReason = useSellStore((state) => state.discountReason)
  const paidAmount = useSellStore((state) => state.paidAmount)
  const paymentMethod = useSellStore((state) => state.paymentMethod)

  const updateLinePrice = useSellStore((state) => state.updateLinePrice)
  const removeLine = useSellStore((state) => state.removeLine)
  const setSeller = useSellStore((state) => state.setSeller)
  const setBranch = useSellStore((state) => state.setBranch)
  const setDate = useSellStore((state) => state.setDate)
  const setDiscount = useSellStore((state) => state.setDiscount)
  const setDiscountReason = useSellStore((state) => state.setDiscountReason)
  const recordAuthorizedDiscount = useSellStore((state) => state.recordAuthorizedDiscount)
  const setPaidAmount = useSellStore((state) => state.setPaidAmount)
  const setPaymentMethod = useSellStore((state) => state.setPaymentMethod)

  const [authDialogOpen, setAuthDialogOpen] = useState(false)

  const sellersQuery = useSellSellersQuery()
  const branchesQuery = useSellBranchesQuery()
  const reviewsQuery = useSellPatientReviewsQuery(patient?.id ?? null)
  const authorizeDiscount = useAuthorizeDiscountMutation()

  const sellers = sellersQuery.data ?? []
  const openBranches = (branchesQuery.data ?? []).filter((item) => item.active)
  const branchNames = openBranches.map((item) => item.name)
  if (branch && !branchNames.includes(branch)) {
    branchNames.unshift(branch)
  }

  const latestReview = reviewsQuery.data?.[0] ?? null
  const subtotal = getCartSubtotal(cart)
  const totalWithDiscount = getTotalWithDiscount(cart, discount)
  const balanceDue = getBalanceDue(cart, discount, paidAmount)
  const isPaidInFull = balanceDue === 0
  const showDiscountAuthBanner = discountNeedsAuth && discount > 0

  const handleAuthorizeDiscount = async (email: string, password: string) => {
    await authorizeDiscount.mutateAsync({
      supervisorEmail: email,
      supervisorPassword: password,
      amount: discount,
    })
    recordAuthorizedDiscount(discount)
    toast.success('Descuento autorizado')
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_420px]">
      {/* Nota de venta */}
      <Card>
        <CardHeader className="border-b border-border">
          <CardTitle className="text-base">Nota de venta</CardTitle>
          <CardDescription>El precio unitario de cada producto se puede editar.</CardDescription>
        </CardHeader>

        <CardContent className="space-y-5 pt-5">
          <div>
            <p className="text-xs font-medium text-muted-foreground">Paciente</p>
            <p className="text-sm font-semibold text-foreground">{patient?.name ?? '—'}</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="sell-seller">
                Vendedor <span className="text-destructive">*</span>
              </Label>
              <Select
                value={seller ? String(seller.id) : ''}
                onValueChange={(value) => {
                  const found = sellers.find((item) => String(item.id) === value) ?? null
                  setSeller(found)
                }}
              >
                <SelectTrigger id="sell-seller" className="w-full">
                  <SelectValue placeholder="Elige…" />
                </SelectTrigger>
                <SelectContent>
                  {sellers.map((item) => (
                    <SelectItem key={item.id} value={String(item.id)}>
                      {item.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sell-branch">
                Sucursal <span className="text-destructive">*</span>
              </Label>
              <Select value={branch} onValueChange={setBranch}>
                <SelectTrigger id="sell-branch" className="w-full">
                  <SelectValue placeholder="Elige…" />
                </SelectTrigger>
                <SelectContent>
                  {branchNames.map((name) => (
                    <SelectItem key={name} value={name}>
                      {name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sell-date">Fecha</Label>
              <Input
                id="sell-date"
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
              />
            </div>
          </div>

          {cart.length === 0 ? (
            <p className="text-sm text-muted-foreground">No agregaste productos todavía.</p>
          ) : (
            <div className="overflow-x-auto rounded-md border border-border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Producto</TableHead>
                    <TableHead className="w-36 text-right">Precio unit.</TableHead>
                    <TableHead className="w-28 text-right">Importe</TableHead>
                    <TableHead className="w-12" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {cart.map((entry) => (
                    <TableRow key={entry.localId}>
                      <TableCell>
                        <p className="font-medium text-foreground">{entry.label}</p>
                        <p className="text-xs text-muted-foreground">
                          {entry.line.kind === 'mount' ? 'Armazón' : 'Resina'}
                        </p>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="relative ml-auto w-28">
                          <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-xs text-muted-foreground">
                            S/.
                          </span>
                          <Input
                            aria-label={`Precio de ${entry.label}`}
                            type="number"
                            min={0}
                            step="0.01"
                            value={entry.line.price}
                            onChange={(event) =>
                              updateLinePrice(entry.localId, Number(event.target.value))
                            }
                            className="h-8 pl-8 text-right font-mono text-xs tabular-nums"
                          />
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-medium tabular-nums">
                        {formatCurrency(entry.line.price)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          onClick={() => removeLine(entry.localId)}
                          aria-label={`Eliminar ${entry.label}`}
                          className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          {latestReview && <CompactRxTable review={latestReview} />}
        </CardContent>
      </Card>

      {/* Resumen de cobro */}
      <Card className="h-fit">
        <CardHeader className="border-b border-border">
          <CardTitle className="text-base">Resumen de cobro</CardTitle>
        </CardHeader>

        <CardContent className="space-y-4 pt-5">
          <div className="flex items-baseline justify-between text-sm">
            <span className="text-muted-foreground">
              Importe bruto · {cart.length} {cart.length === 1 ? 'producto' : 'productos'}
            </span>
            <span className="font-medium text-foreground tabular-nums">
              {formatCurrency(subtotal)}
            </span>
          </div>

          {/* Descuento especial */}
          <div className="space-y-2.5 rounded-md bg-muted/50 p-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Descuento especial</span>
              <span className="font-medium text-success tabular-nums">
                −{formatCurrency(discount)}
              </span>
            </div>

            <div className="flex gap-2">
              <Input
                aria-label="Motivo del descuento"
                placeholder="Motivo (opcional)"
                value={discountReason}
                onChange={(event) => setDiscountReason(event.target.value)}
                className="h-8 flex-1 bg-card text-xs"
              />
              <div className="relative w-28">
                <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-xs text-muted-foreground">
                  S/.
                </span>
                <Input
                  aria-label="Monto de descuento"
                  type="number"
                  min={0}
                  step="0.01"
                  value={discount || ''}
                  placeholder="0"
                  onChange={(event) => setDiscount(Number(event.target.value))}
                  className="h-8 bg-card pl-8 text-right font-mono text-xs tabular-nums"
                />
              </div>
            </div>

            {showDiscountAuthBanner &&
              (discountAuthorized ? (
                <div className="flex items-center gap-1.5 text-xs font-medium text-success">
                  <CircleCheck className="size-3.5 shrink-0" />
                  <span>Descuento autorizado por un supervisor</span>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Lock className="size-3.5 shrink-0" />
                    Requiere autorización de supervisor
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setAuthDialogOpen(true)}
                  >
                    Pedir autorización
                  </Button>
                </div>
              ))}
          </div>

          {/* Total */}
          <div className="flex items-baseline justify-between border-t border-border pt-3">
            <span className="text-base font-semibold text-foreground">Total</span>
            <span className="text-xl font-bold text-foreground tabular-nums">
              {formatCurrency(totalWithDiscount)}
            </span>
          </div>

          {/* A cuenta */}
          <div className="flex items-center justify-between gap-3">
            <div>
              <Label htmlFor="sell-paid-amount" className="text-sm font-medium">
                A cuenta
              </Label>
              <p className="text-xs text-muted-foreground">Abono inicial</p>
            </div>
            <div className="relative w-32">
              <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-xs text-muted-foreground">
                S/.
              </span>
              <Input
                id="sell-paid-amount"
                type="number"
                min={0}
                step="0.01"
                value={paidAmount || ''}
                placeholder="0"
                onChange={(event) => setPaidAmount(Number(event.target.value))}
                className="h-9 pl-8 text-right font-mono text-sm tabular-nums"
              />
            </div>
          </div>

          {/* Saldo por cobrar */}
          <div
            className={cn(
              'flex items-center justify-between gap-2 rounded-md px-3 py-2.5 text-sm font-medium',
              isPaidInFull
                ? 'bg-success/15 text-success'
                : 'bg-warning/20 text-warning-foreground dark:text-warning',
            )}
          >
            <span className="flex items-center gap-2">
              {isPaidInFull ? <CircleCheck className="size-4" /> : <Clock className="size-4" />}
              Saldo por cobrar
            </span>
            <span className="tabular-nums">{formatCurrency(balanceDue)}</span>
          </div>

          {/* Método de pago */}
          <div className="space-y-2">
            <Label className="text-xs font-medium">
              Método de pago del abono
              {paidAmount > 0 && <span className="text-destructive"> *</span>}
            </Label>
            <div className="grid grid-cols-3 gap-2">
              {PAYMENT_METHODS.map((method) => {
                const Icon = METHOD_ICONS[method]
                const selected = paymentMethod === method
                return (
                  <button
                    key={method}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setPaymentMethod(method)}
                    className={cn(
                      'flex cursor-pointer flex-col items-center gap-1 rounded-md border px-2 py-2.5 text-xs font-medium transition-colors',
                      selected
                        ? 'border-primary bg-sidebar-accent text-sidebar-accent-foreground'
                        : 'border-border bg-card text-muted-foreground hover:bg-accent/60 hover:text-foreground',
                    )}
                  >
                    <Icon className="size-4" />
                    <span>{PAYMENT_METHOD_LABELS[method]}</span>
                  </button>
                )
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      <SupervisorAuthDialog
        open={authDialogOpen}
        onOpenChange={setAuthDialogOpen}
        description={`Descuento de ${formatCurrency(discount)} en esta venta.`}
        confirmLabel="Autorizar descuento"
        onAuthorize={handleAuthorizeDiscount}
      />
    </div>
  )
}
