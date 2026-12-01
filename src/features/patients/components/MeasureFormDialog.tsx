import { useEffect } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { AlertCircle, ChevronDown, ChevronUp, Loader2 } from 'lucide-react'
import {
  useForm,
  type UseFormGetValues,
  type UseFormRegister,
  type UseFormSetValue,
} from 'react-hook-form'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { getErrorMessage, type Patient, type Review } from '@/domain'
import { useCreateReviewMutation, useUpdateReviewMutation } from '../queries'
import { getReviewDefaultValues, reviewFormSchema, type ReviewFormValues } from '../schemas'

interface MeasureFormDialogProps {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly patient: Patient
  /** Si se pasa `review`, edita esa medida; si es `null`, agrega una nueva. */
  readonly review?: Review | null
}

type DiopterFieldName = 'odEsf' | 'odCil' | 'oiEsf' | 'oiCil'
type RxFieldName = DiopterFieldName | 'odEje' | 'odAv' | 'oiEje' | 'oiAv'

function formatDiopter(value: number): string {
  if (Math.abs(value) < 0.0001) return '0.00'
  return `${value > 0 ? '+' : ''}${value.toFixed(2)}`
}

function parseDiopter(raw: string): number | null {
  const normalized = raw.trim().replace(',', '.')
  if (!normalized) return null
  const parsed = Number(normalized)
  return Number.isFinite(parsed) ? parsed : null
}

function RxCell({
  name,
  label,
  diopter,
  disabled,
  register,
  getValues,
  setValue,
}: {
  readonly name: RxFieldName
  readonly label: string
  readonly diopter: boolean
  readonly disabled: boolean
  readonly register: UseFormRegister<ReviewFormValues>
  readonly getValues: UseFormGetValues<ReviewFormValues>
  readonly setValue: UseFormSetValue<ReviewFormValues>
}) {
  const registration = register(name, {
    onBlur: () => {
      if (!diopter) return
      const parsed = parseDiopter(getValues(name))
      if (parsed !== null) {
        setValue(name, formatDiopter(parsed), { shouldDirty: true })
      }
    },
  })

  const step = (delta: number) => {
    const current = parseDiopter(getValues(name)) ?? 0
    setValue(name, formatDiopter(current + delta), { shouldDirty: true })
  }

  return (
    <div className="flex items-center justify-end gap-1">
      <Input
        aria-label={label}
        disabled={disabled}
        className="h-8 w-20 px-2 text-right font-mono text-xs tabular-nums"
        {...registration}
      />
      {diopter && (
        <div className="flex flex-col">
          <button
            type="button"
            disabled={disabled}
            onClick={() => step(0.25)}
            aria-label={`Aumentar ${label} en 0.25`}
            className="flex h-4 w-4 items-center justify-center rounded-xs text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-40"
          >
            <ChevronUp className="size-3" />
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => step(-0.25)}
            aria-label={`Disminuir ${label} en 0.25`}
            className="flex h-4 w-4 items-center justify-center rounded-xs text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-40"
          >
            <ChevronDown className="size-3" />
          </button>
        </div>
      )}
    </div>
  )
}

// Diálogo completo de medida/revisión (≈ `measure_fields.dart` + `add/edit_review_dialog.dart`).
// Incluye tabla Rx con flechas ±0.25 y normalización automática al perder el foco.
export function MeasureFormDialog({ open, onOpenChange, patient, review }: MeasureFormDialogProps) {
  const isEditing = Boolean(review)
  const createReview = useCreateReviewMutation()
  const updateReview = useUpdateReviewMutation(patient.id)

  const {
    register,
    handleSubmit,
    reset,
    getValues,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ReviewFormValues>({
    resolver: zodResolver(reviewFormSchema),
    defaultValues: getReviewDefaultValues(review),
  })

  useEffect(() => {
    if (!open) return
    reset(getReviewDefaultValues(review))
  }, [open, review, reset])

  const onSubmit = async (values: ReviewFormValues) => {
    try {
      if (review) {
        const { date: _unusedDate, ...measureFields } = values
        void _unusedDate
        await updateReview.mutateAsync({ ...measureFields, id: review.id })
        toast.success('Medida actualizada', { description: patient.name })
      } else {
        await createReview.mutateAsync({
          ...values,
          patientId: patient.id,
          patientName: patient.name,
          branchName: patient.branch,
        })
        toast.success('Medida registrada', { description: patient.name })
      }
      onOpenChange(false)
    } catch (err) {
      setError('root', { message: getErrorMessage(err) })
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Editar medida' : 'Agregar medida'}</DialogTitle>
          <DialogDescription>Paciente: {patient.name}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
          {errors.root?.message && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>{errors.root.message}</span>
            </div>
          )}

          {/* Fecha (solo editable al crear; igual que Flutter) */}
          {!isEditing && (
            <div className="max-w-52 space-y-1.5">
              <Label htmlFor="review-date">Fecha de la revisión *</Label>
              <Input
                id="review-date"
                type="date"
                disabled={isSubmitting}
                aria-invalid={Boolean(errors.date)}
                {...register('date')}
              />
              {errors.date?.message && (
                <p role="alert" className="text-xs text-destructive">
                  {errors.date.message}
                </p>
              )}
            </div>
          )}

          {/* Consulta */}
          <section className="space-y-3">
            <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Consulta
            </h3>
            <div className="space-y-1.5">
              <Label htmlFor="review-reason">Motivo de consulta</Label>
              <Input id="review-reason" disabled={isSubmitting} {...register('reasonConsult')} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="review-history">Historia clínica</Label>
              <Textarea
                id="review-history"
                rows={2}
                disabled={isSubmitting}
                {...register('clinicHistory')}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="review-grad-type">Tipo de graduación</Label>
                <Input
                  id="review-grad-type"
                  disabled={isSubmitting}
                  {...register('graduationType')}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="review-diagnosis">Diagnóstico optométrico</Label>
                <Input
                  id="review-diagnosis"
                  disabled={isSubmitting}
                  {...register('optometricDiagnosis')}
                />
              </div>
            </div>
          </section>

          <Separator />

          {/* Graduación (Rx table editable) */}
          <section className="space-y-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Graduación (Rx)
              </h3>
              <span className="text-[11px] text-muted-foreground">
                ESF y CIL se ajustan en pasos de ±0.25
              </span>
            </div>

            <div className="overflow-x-auto rounded-md border border-border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-16">Ojo</TableHead>
                    <TableHead className="text-right">ESF</TableHead>
                    <TableHead className="text-right">CIL</TableHead>
                    <TableHead className="text-right">EJE</TableHead>
                    <TableHead className="text-right">AV</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell className="font-semibold">OD</TableCell>
                    <TableCell>
                      <RxCell
                        name="odEsf"
                        label="OD ESF"
                        diopter
                        disabled={isSubmitting}
                        register={register}
                        getValues={getValues}
                        setValue={setValue}
                      />
                    </TableCell>
                    <TableCell>
                      <RxCell
                        name="odCil"
                        label="OD CIL"
                        diopter
                        disabled={isSubmitting}
                        register={register}
                        getValues={getValues}
                        setValue={setValue}
                      />
                    </TableCell>
                    <TableCell>
                      <RxCell
                        name="odEje"
                        label="OD EJE"
                        diopter={false}
                        disabled={isSubmitting}
                        register={register}
                        getValues={getValues}
                        setValue={setValue}
                      />
                    </TableCell>
                    <TableCell>
                      <RxCell
                        name="odAv"
                        label="OD AV"
                        diopter={false}
                        disabled={isSubmitting}
                        register={register}
                        getValues={getValues}
                        setValue={setValue}
                      />
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-semibold">OI</TableCell>
                    <TableCell>
                      <RxCell
                        name="oiEsf"
                        label="OI ESF"
                        diopter
                        disabled={isSubmitting}
                        register={register}
                        getValues={getValues}
                        setValue={setValue}
                      />
                    </TableCell>
                    <TableCell>
                      <RxCell
                        name="oiCil"
                        label="OI CIL"
                        diopter
                        disabled={isSubmitting}
                        register={register}
                        getValues={getValues}
                        setValue={setValue}
                      />
                    </TableCell>
                    <TableCell>
                      <RxCell
                        name="oiEje"
                        label="OI EJE"
                        diopter={false}
                        disabled={isSubmitting}
                        register={register}
                        getValues={getValues}
                        setValue={setValue}
                      />
                    </TableCell>
                    <TableCell>
                      <RxCell
                        name="oiAv"
                        label="OI AV"
                        diopter={false}
                        disabled={isSubmitting}
                        register={register}
                        getValues={getValues}
                        setValue={setValue}
                      />
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          </section>

          <Separator />

          {/* Ojo derecho e izquierdo: Lentes de contacto y Agudeza visual */}
          <div className="grid gap-5 md:grid-cols-2">
            <section className="space-y-3">
              <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Ojo derecho (OD)
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="od-cb">CB LC</Label>
                  <Input id="od-cb" disabled={isSubmitting} {...register('odCbLc')} />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="od-diam">DIAM LC</Label>
                  <Input id="od-diam" disabled={isSubmitting} {...register('odDiamLc')} />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="od-av-sin-lejos">AV sin RX lejos</Label>
                  <Input
                    id="od-av-sin-lejos"
                    disabled={isSubmitting}
                    {...register('avSinRxOdLejos')}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="od-cv-lejos">CV lejos</Label>
                  <Input id="od-cv-lejos" disabled={isSubmitting} {...register('cvOdLejos')} />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="od-av-sin-cerca">AV sin RX cerca</Label>
                  <Input
                    id="od-av-sin-cerca"
                    disabled={isSubmitting}
                    {...register('avSinRxOdCerca')}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="od-av-con-cerca">AV con RX cerca</Label>
                  <Input
                    id="od-av-con-cerca"
                    disabled={isSubmitting}
                    {...register('avConRxOdCerca')}
                  />
                </div>
              </div>
            </section>

            <section className="space-y-3">
              <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Ojo izquierdo (OI)
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="oi-cb">CB LC</Label>
                  <Input id="oi-cb" disabled={isSubmitting} {...register('oiCbLc')} />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="oi-diam">DIAM LC</Label>
                  <Input id="oi-diam" disabled={isSubmitting} {...register('oiDiamLc')} />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="oi-av-sin-lejos">AV sin RX lejos</Label>
                  <Input
                    id="oi-av-sin-lejos"
                    disabled={isSubmitting}
                    {...register('avSinRxOiLejos')}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="oi-cv-lejos">CV lejos</Label>
                  <Input id="oi-cv-lejos" disabled={isSubmitting} {...register('cvOiLejos')} />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="oi-av-sin-cerca">AV sin RX cerca</Label>
                  <Input
                    id="oi-av-sin-cerca"
                    disabled={isSubmitting}
                    {...register('avSinRxOiCerca')}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="oi-av-con-cerca">AV con RX cerca</Label>
                  <Input
                    id="oi-av-con-cerca"
                    disabled={isSubmitting}
                    {...register('avConRxOiCerca')}
                  />
                </div>
              </div>
            </section>
          </div>

          <Separator />

          {/* Datos adicionales */}
          <section className="space-y-3">
            <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Datos adicionales
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="review-add">ADD</Label>
                <Input id="review-add" disabled={isSubmitting} {...register('add')} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="review-dip">DIP</Label>
                <Input id="review-dip" disabled={isSubmitting} {...register('dip')} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="review-observations">Observaciones</Label>
              <Textarea
                id="review-observations"
                rows={3}
                disabled={isSubmitting}
                {...register('observations')}
              />
            </div>
          </section>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>Guardando…</span>
                </>
              ) : isEditing ? (
                'Guardar cambios'
              ) : (
                'Guardar medida'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
