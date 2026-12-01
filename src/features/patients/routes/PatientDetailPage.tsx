import { useState } from 'react'
import {
  ArchiveRestore,
  ArrowLeft,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  ClipboardPlus,
  HandCoins,
  MapPin,
  Phone,
  ShoppingCart,
  SquarePen,
  Trash2,
  UserX,
} from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { ROUTES } from '@/app/routes'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { getErrorMessage, getPaymentMethodLabel, hasRole, type Review, type Sale } from '@/domain'
import { formatCurrency, formatShortDate } from '@/lib/format'
import { useAuthStore } from '@/stores/auth-store'
import { MeasureFormDialog } from '../components/MeasureFormDialog'
import { PatientFormDialog } from '../components/PatientFormDialog'
import { PatientLifecycleDialog } from '../components/PatientLifecycleDialog'
import { ReviewCard } from '../components/ReviewCard'
import { usePatientLifecycle } from '../hooks/use-patient-lifecycle'
import {
  useDeleteReviewMutation,
  usePatientDetailQuery,
  usePatientPaymentsQuery,
  usePatientReviewsQuery,
  usePatientSalesQuery,
} from '../queries'

const SALES_PAGE_SIZE = 10

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

function SaleStatusBadge({ sale }: { readonly sale: Sale }) {
  if (sale.balanceDue <= 0) {
    return <Badge className="bg-success/15 text-success">Pagado</Badge>
  }
  if (sale.paidAmount > 0) {
    return (
      <Badge className="bg-warning/20 text-warning-foreground dark:text-warning">Con saldo</Badge>
    )
  }
  return <Badge variant="outline">Pendiente</Badge>
}

// Ficha completa del paciente (≈ `PatientDetailView` + `PatientDetailProvider` en Flutter).
// Cada sección (datos, revisiones, ventas paginadas, pagos) tiene su propio `useQuery` independiente
// para que TanStack Query las cargue en paralelo e invalide solo lo necesario al mutar.
export function PatientDetailPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const role = useAuthStore((state) => state.profile?.role)
  const canRestore = hasRole(role, 'admin')

  const [salesPage, setSalesPage] = useState(1)
  const [editPatientOpen, setEditPatientOpen] = useState(false)
  const [measureDialogOpen, setMeasureDialogOpen] = useState(false)
  const [reviewToEdit, setReviewToEdit] = useState<Review | null>(null)
  const [reviewToDelete, setReviewToDelete] = useState<Review | null>(null)

  const detailQuery = usePatientDetailQuery(id)
  const reviewsQuery = usePatientReviewsQuery(id)
  const salesQuery = usePatientSalesQuery(id, salesPage, SALES_PAGE_SIZE)
  const paymentsQuery = usePatientPaymentsQuery(id)
  const deleteReview = useDeleteReviewMutation(id)
  const lifecycle = usePatientLifecycle()

  const detail = detailQuery.data
  const patient = detail?.patient ?? null
  const archived = detail?.archived ?? false
  const reviews = reviewsQuery.data ?? []
  const sales = salesQuery.data?.items ?? []
  const salesTotal = salesQuery.data?.total ?? 0
  const salesTotalPages = Math.max(1, Math.ceil(salesTotal / SALES_PAGE_SIZE))
  const payments = paymentsQuery.data ?? []

  const openAddMeasure = () => {
    setReviewToEdit(null)
    setMeasureDialogOpen(true)
  }

  const openEditMeasure = (review: Review) => {
    setReviewToEdit(review)
    setMeasureDialogOpen(true)
  }

  const handleConfirmDeleteReview = async () => {
    if (!reviewToDelete) return
    try {
      await deleteReview.mutateAsync(reviewToDelete.id)
      toast.success('Medida eliminada', { description: patient?.name })
      setReviewToDelete(null)
    } catch (err) {
      toast.error('No se pudo eliminar', { description: getErrorMessage(err) })
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <Button
          variant="link"
          className="h-auto px-0 text-muted-foreground hover:text-foreground"
          asChild
        >
          <Link to={ROUTES.searchPatient}>
            <ArrowLeft className="size-4" />
            Buscar paciente
          </Link>
        </Button>
      </div>

      {detailQuery.isError ? (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive"
        >
          {getErrorMessage(detailQuery.error)}
        </div>
      ) : detailQuery.isPending ? (
        <Card>
          <CardContent className="flex items-center gap-4 pt-6">
            <Skeleton className="size-14 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-5 w-52" />
              <Skeleton className="h-4 w-36" />
            </div>
          </CardContent>
        </Card>
      ) : !patient ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-2 py-12 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <UserX className="size-6" />
            </div>
            <p className="text-base font-medium text-foreground">Paciente no encontrado</p>
            <p className="text-sm text-muted-foreground">
              Puede que ya no exista o que el enlace sea incorrecto.
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Cabecera del paciente */}
          <Card>
            <CardContent className="flex flex-col gap-4 pt-6 md:flex-row md:items-start md:justify-between">
              <div className="flex items-start gap-4">
                <Avatar size="lg" className="size-14">
                  <AvatarFallback className="bg-sidebar-accent text-base font-semibold text-sidebar-accent-foreground">
                    {getInitials(patient.name) || 'P'}
                  </AvatarFallback>
                </Avatar>

                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-semibold tracking-tight text-foreground">
                      {patient.name}
                    </h2>
                    {patient.branch && (
                      <Badge variant="outline" className="gap-1">
                        <MapPin className="size-3" />
                        {patient.branch}
                      </Badge>
                    )}
                    {archived && (
                      <Badge className="bg-warning/20 text-warning-foreground dark:text-warning">
                        Archivado
                      </Badge>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                    {patient.phone && (
                      <span className="inline-flex items-center gap-1.5">
                        <Phone className="size-3.5" />
                        {patient.phone}
                        {patient.secondaryPhone ? ` / ${patient.secondaryPhone}` : ''}
                      </span>
                    )}
                    {patient.registerDate && (
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="size-3.5" />
                        Registrado el{' '}
                        {formatShortDate(patient.registerDate) || patient.registerDate}
                      </span>
                    )}
                    {patient.birthDate && (
                      <span>
                        Nacimiento: {formatShortDate(patient.birthDate) || patient.birthDate}
                      </span>
                    )}
                    {patient.gender && <span>{patient.gender}</span>}
                  </div>

                  {patient.observations && (
                    <p className="text-xs text-muted-foreground">{patient.observations}</p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!archived && (
                  <Button variant="outline" size="sm" asChild>
                    <Link to={ROUTES.sell}>
                      <ShoppingCart className="size-4" />
                      Ir a vender
                    </Link>
                  </Button>
                )}

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setEditPatientOpen(true)}
                >
                  <SquarePen className="size-4" />
                  Editar
                </Button>

                {archived ? (
                  canRestore && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => lifecycle.requestRestore(patient)}
                    >
                      <ArchiveRestore className="size-4" />
                      Restaurar
                    </Button>
                  )
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={lifecycle.isResolving}
                    onClick={() => {
                      void lifecycle.requestDelete(patient)
                    }}
                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="size-4" />
                    Eliminar…
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Tabs: Revisiones / Ventas / Pagos */}
          <Tabs defaultValue="reviews" className="space-y-4">
            <TabsList>
              <TabsTrigger value="reviews" className="gap-1.5">
                <span>Revisiones</span>
                {reviewsQuery.data && (
                  <Badge variant="secondary" className="h-5 px-1.5 text-[11px] tabular-nums">
                    {reviews.length}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="sales" className="gap-1.5">
                <span>Ventas</span>
                {salesQuery.data && (
                  <Badge variant="secondary" className="h-5 px-1.5 text-[11px] tabular-nums">
                    {salesTotal}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="payments" className="gap-1.5">
                <span>Pagos</span>
                {paymentsQuery.data && (
                  <Badge variant="secondary" className="h-5 px-1.5 text-[11px] tabular-nums">
                    {payments.length}
                  </Badge>
                )}
              </TabsTrigger>
            </TabsList>

            {/* Tab Revisiones */}
            <TabsContent value="reviews" className="space-y-3">
              <div>
                <Button type="button" variant="outline" size="sm" onClick={openAddMeasure}>
                  <ClipboardPlus className="size-4" />
                  Agregar medida
                </Button>
              </div>

              {reviewsQuery.isPending ? (
                <Skeleton className="h-32 w-full rounded-lg" />
              ) : reviews.length === 0 ? (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center gap-2 py-10 text-center">
                    <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                      <ClipboardList className="size-5" />
                    </div>
                    <p className="text-sm font-medium text-foreground">Sin medidas</p>
                    <p className="text-xs text-muted-foreground">
                      Este paciente aún no tiene medidas registradas.
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-3">
                  {reviews.map((review) => (
                    <ReviewCard
                      key={review.id}
                      review={review}
                      onEdit={openEditMeasure}
                      onDelete={setReviewToDelete}
                    />
                  ))}
                </div>
              )}
            </TabsContent>

            {/* Tab Ventas */}
            <TabsContent value="sales">
              {salesQuery.isPending ? (
                <Skeleton className="h-44 w-full rounded-lg" />
              ) : sales.length === 0 ? (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center gap-2 py-10 text-center">
                    <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                      <ShoppingCart className="size-5" />
                    </div>
                    <p className="text-sm font-medium text-foreground">Sin ventas</p>
                    <p className="text-xs text-muted-foreground">
                      Este paciente no tiene ventas registradas.
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <Card className="gap-0 overflow-hidden py-0">
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Folio</TableHead>
                          <TableHead>Fecha</TableHead>
                          <TableHead>Sucursal</TableHead>
                          <TableHead>Estado</TableHead>
                          <TableHead className="text-right">Total</TableHead>
                          <TableHead className="text-right">Saldo</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {sales.map((sale) => (
                          <TableRow key={sale.id}>
                            <TableCell className="font-mono text-xs">{sale.folio || '—'}</TableCell>
                            <TableCell className="tabular-nums">
                              {formatShortDate(sale.updatedDate) || '—'}
                            </TableCell>
                            <TableCell>{sale.branch || '—'}</TableCell>
                            <TableCell>
                              <SaleStatusBadge sale={sale} />
                            </TableCell>
                            <TableCell className="text-right font-medium tabular-nums">
                              {formatCurrency(sale.totalWithDiscount)}
                            </TableCell>
                            <TableCell
                              className={
                                sale.balanceDue > 0
                                  ? 'text-right font-semibold text-warning-foreground tabular-nums dark:text-warning'
                                  : 'text-right text-muted-foreground tabular-nums'
                              }
                            >
                              {formatCurrency(sale.balanceDue)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>

                  {salesTotalPages > 1 && (
                    <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-muted-foreground">
                      <span className="tabular-nums">
                        Página {salesPage} de {salesTotalPages}
                      </span>
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="icon-sm"
                          disabled={salesPage <= 1}
                          onClick={() => setSalesPage((p) => Math.max(1, p - 1))}
                          aria-label="Página anterior de ventas"
                        >
                          <ChevronLeft className="size-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon-sm"
                          disabled={salesPage >= salesTotalPages}
                          onClick={() => setSalesPage((p) => Math.min(salesTotalPages, p + 1))}
                          aria-label="Página siguiente de ventas"
                        >
                          <ChevronRight className="size-4" />
                        </Button>
                      </div>
                    </div>
                  )}
                </Card>
              )}
            </TabsContent>

            {/* Tab Pagos */}
            <TabsContent value="payments">
              {paymentsQuery.isPending ? (
                <Skeleton className="h-32 w-full rounded-lg" />
              ) : payments.length === 0 ? (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center gap-2 py-10 text-center">
                    <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                      <HandCoins className="size-5" />
                    </div>
                    <p className="text-sm font-medium text-foreground">Sin pagos</p>
                    <p className="text-xs text-muted-foreground">
                      Este paciente no tiene abonos registrados.
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <Card className="gap-0 overflow-hidden py-0">
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Fecha</TableHead>
                          <TableHead>Tipo</TableHead>
                          <TableHead>Método</TableHead>
                          <TableHead>Registrado por</TableHead>
                          <TableHead className="text-right">Monto</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {payments.map((payment, index) => (
                          <TableRow key={payment.id ?? `${payment.saleId}-${index}`}>
                            <TableCell className="tabular-nums">
                              {formatShortDate(payment.paymentDate) || payment.paymentDate || '—'}
                            </TableCell>
                            <TableCell>
                              {payment.paymentType === 'nueva_venta' ? 'Pago inicial' : 'Abono'}
                            </TableCell>
                            <TableCell>{getPaymentMethodLabel(payment.paymentMethod)}</TableCell>
                            <TableCell>{payment.registeredByName || '—'}</TableCell>
                            <TableCell className="text-right font-medium tabular-nums">
                              {formatCurrency(payment.amount)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </Card>
              )}
            </TabsContent>
          </Tabs>

          {/* Diálogos */}
          <PatientFormDialog
            open={editPatientOpen}
            onOpenChange={setEditPatientOpen}
            patient={patient}
          />

          <MeasureFormDialog
            open={measureDialogOpen}
            onOpenChange={setMeasureDialogOpen}
            patient={patient}
            review={reviewToEdit}
          />

          <PatientLifecycleDialog
            state={lifecycle.modalState}
            onClose={lifecycle.closeModal}
            onCompleted={(outcome) => {
              if (outcome === 'deleted' || outcome === 'archived') {
                navigate(ROUTES.searchPatient, { replace: true })
              }
            }}
          />

          <AlertDialog
            open={Boolean(reviewToDelete)}
            onOpenChange={(open) => {
              if (!open) setReviewToDelete(null)
            }}
          >
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>
                  ¿Eliminar la medida del {formatShortDate(reviewToDelete?.date) || 'paciente'}?
                </AlertDialogTitle>
                <AlertDialogDescription>
                  Se borra esta medida del historial del paciente. Esta acción no se puede deshacer.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={deleteReview.isPending}>Cancelar</AlertDialogCancel>
                <AlertDialogAction
                  variant="destructive"
                  disabled={deleteReview.isPending}
                  onClick={(event) => {
                    event.preventDefault()
                    void handleConfirmDeleteReview()
                  }}
                >
                  {deleteReview.isPending ? 'Eliminando…' : 'Eliminar medida'}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      )}
    </div>
  )
}

export { PatientDetailPage as Component }
