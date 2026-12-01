import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, CircleCheck } from 'lucide-react'
import { useNavigate } from 'react-router'
import { ROUTES } from '@/app/routes'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { getErrorMessage, getPaymentMethodLabel, hasRole } from '@/domain'
import { formatCurrency } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/auth-store'
import {
  getCartSubtotal,
  getTotalWithDiscount,
  useSellStore,
  type SellStep,
} from '@/stores/sell-store'
import { CheckoutStep } from '../components/CheckoutStep'
import { PatientStep } from '../components/PatientStep'
import { ProductsStep } from '../components/ProductsStep'
import { SaleCreatedDialog, SalePreviewDialog } from '../components/SaleDialogs'
import { useCreateSaleMutation, useDiscountAuthBranchesQuery } from '../queries'
import type { SaleReceiptSnapshot } from '../receipt-pdf'

// Wizard de Nueva venta en 3 pasos (≈ `SellView` en `oftal_web/lib/features/sell/views/sell_view.dart`).
// El borrador vive en Zustand (`useSellStore`) para no perder el carrito si el usuario cambia
// de pantalla, mientras que búsquedas y la transacción `create_sale` van por TanStack Query.
export function SellPage() {
  const navigate = useNavigate()
  const profile = useAuthStore((state) => state.profile)
  const defaultBranch = profile?.branchName ?? ''

  const sellState = useSellStore()
  const {
    step,
    patient,
    cart,
    seller,
    branch,
    discount,
    authorizedDiscount,
    paidAmount,
    paymentMethod,
  } = sellState

  const [previewOpen, setPreviewOpen] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [createdSnapshot, setCreatedSnapshot] = useState<SaleReceiptSnapshot | null>(null)

  const discountAuthBranchesQuery = useDiscountAuthBranchesQuery()
  const createSale = useCreateSaleMutation()

  // Inicializa la sucursal por defecto del usuario si aún está vacía.
  useEffect(() => {
    if (!branch && defaultBranch) {
      sellState.setBranch(defaultBranch)
    }
  }, [branch, defaultBranch, sellState])

  const authBranches = discountAuthBranchesQuery.data ?? []
  const discountNeedsAuth =
    !hasRole(profile?.role, 'supervisor') &&
    (authBranches.includes(branch) || authBranches.includes(defaultBranch))
  const discountAuthorized = !discountNeedsAuth || discount <= 0 || discount <= authorizedDiscount

  const subtotal = getCartSubtotal(cart)
  const totalWithDiscount = getTotalWithDiscount(cart, discount)

  const canConfirm =
    Boolean(patient) &&
    Boolean(seller) &&
    branch.trim().length > 0 &&
    cart.length > 0 &&
    paidAmount <= totalWithDiscount &&
    (paidAmount <= 0 || paymentMethod !== null) &&
    discountAuthorized

  const chargeSummary =
    paidAmount <= 0
      ? 'Sin cobro inicial'
      : `Se cobrarán ${formatCurrency(paidAmount)}${
          paymentMethod ? ` por ${getPaymentMethodLabel(paymentMethod)}` : ''
        }`

  const handleConfirmSale = async () => {
    if (!patient || !seller) return
    if (paidAmount > totalWithDiscount) {
      setSubmitError('El monto a cuenta no puede ser mayor al total con descuento.')
      return
    }
    setSubmitError(null)
    const items = cart.map((entry) => entry.line)

    try {
      const createdSale = await createSale.mutateAsync({
        branch: branch.trim(),
        date: sellState.date,
        patientId: patient.id,
        patientName: patient.name,
        sellerName: seller.name,
        total: subtotal,
        discount,
        discountReason:
          discount > 0 && sellState.discountReason.trim().length > 0
            ? sellState.discountReason.trim()
            : null,
        paidAmount,
        paymentMethod: paidAmount > 0 ? (paymentMethod ?? 'otro') : null,
        items,
      })

      setPreviewOpen(false)
      sellState.reset(defaultBranch)
      setCreatedSnapshot({ sale: createdSale, items })
    } catch (err) {
      setSubmitError(getErrorMessage(err))
    }
  }

  const steps: readonly {
    readonly num: SellStep
    readonly label: string
    readonly hint: string
    readonly complete: boolean
  }[] = [
    {
      num: 1,
      label: 'Paciente',
      hint: patient?.name ?? 'Busca o agrega al paciente',
      complete: step > 1 && Boolean(patient),
    },
    {
      num: 2,
      label: 'Productos',
      hint:
        step < 2
          ? 'Resinas, armazones y otros'
          : step === 2
            ? `${cart.length} ${cart.length === 1 ? 'producto elegido' : 'productos elegidos'}`
            : `${cart.length} ${cart.length === 1 ? 'producto' : 'productos'} · ${formatCurrency(subtotal)}`,
      complete: step > 2 && cart.length > 0,
    },
    {
      num: 3,
      label: 'Revisar y confirmar',
      hint: step === 3 ? 'Confirma el cobro' : 'Precios, descuento y cobro',
      complete: false,
    },
  ]

  return (
    <div className="space-y-4">
      {/* Stepper de 3 pasos */}
      <Card className="py-0">
        <CardContent className="grid gap-3 p-4 sm:grid-cols-3">
          {steps.map((item) => {
            const isCurrent = step === item.num
            const canClick =
              item.num === 1 ||
              (item.num === 2 && Boolean(patient)) ||
              (item.num === 3 && Boolean(patient) && cart.length > 0)

            return (
              <button
                key={item.num}
                type="button"
                disabled={!canClick}
                onClick={() => sellState.setStep(item.num)}
                className={cn(
                  'flex items-center gap-3 rounded-lg border p-3 text-left transition-colors',
                  isCurrent
                    ? 'border-primary bg-sidebar-accent/70'
                    : 'border-border bg-card hover:bg-accent/50',
                  !canClick && 'cursor-not-allowed opacity-60 hover:bg-card',
                )}
              >
                <span
                  className={cn(
                    'flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                    item.complete
                      ? 'bg-success text-success-foreground'
                      : isCurrent
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-muted-foreground',
                  )}
                >
                  {item.complete ? <Check className="size-4" /> : item.num}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">{item.label}</p>
                  <p className="truncate text-xs text-muted-foreground">{item.hint}</p>
                </div>
              </button>
            )
          })}
        </CardContent>
      </Card>

      {/* Contenido del paso activo */}
      {step === 1 && <PatientStep />}
      {step === 2 && <ProductsStep />}
      {step === 3 && (
        <CheckoutStep
          discountNeedsAuth={discountNeedsAuth}
          discountAuthorized={discountAuthorized}
        />
      )}

      {/* Barra inferior de navegación */}
      <Card className="py-0">
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          {step === 1 && (
            <>
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  sellState.reset(defaultBranch)
                  navigate(ROUTES.dashboard)
                }}
              >
                Cancelar venta
              </Button>
              <Button
                type="button"
                size="lg"
                disabled={!patient}
                onClick={() => sellState.setStep(2)}
              >
                Continuar a productos
                <ArrowRight className="size-4" />
              </Button>
            </>
          )}

          {step === 2 && (
            <>
              <Button type="button" variant="ghost" onClick={() => sellState.setStep(1)}>
                <ArrowLeft className="size-4" />
                Atrás
              </Button>
              <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
                <span className="text-center text-xs text-muted-foreground sm:text-right">
                  Paso 2 de 3
                </span>
                <Button
                  type="button"
                  size="lg"
                  disabled={cart.length === 0}
                  onClick={() => sellState.setStep(3)}
                >
                  Revisar y confirmar
                  <ArrowRight className="size-4" />
                </Button>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <Button
                type="button"
                variant="ghost"
                disabled={createSale.isPending}
                onClick={() => sellState.setStep(2)}
              >
                <ArrowLeft className="size-4" />
                Atrás
              </Button>
              <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
                <span className="text-center text-xs text-muted-foreground sm:text-right">
                  Paso 3 de 3 · {chargeSummary}
                </span>
                <Button
                  type="button"
                  size="lg"
                  disabled={!canConfirm || createSale.isPending}
                  onClick={() => {
                    setSubmitError(null)
                    setPreviewOpen(true)
                  }}
                >
                  <CircleCheck className="size-4" />
                  Ver y confirmar
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Diálogo vista previa + confirmar */}
      <SalePreviewDialog
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        draft={sellState}
        isSubmitting={createSale.isPending}
        submitError={submitError}
        onConfirm={() => {
          void handleConfirmSale()
        }}
      />

      {/* Diálogo venta creada + recibo PDF */}
      <SaleCreatedDialog
        snapshot={createdSnapshot}
        onClose={() => setCreatedSnapshot(null)}
        onViewSales={() => {
          setCreatedSnapshot(null)
          navigate(ROUTES.salesHistory)
        }}
      />
    </div>
  )
}

export { SellPage as Component }
