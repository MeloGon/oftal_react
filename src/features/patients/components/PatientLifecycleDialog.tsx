import { useEffect } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { AlertCircle, Loader2, ShieldAlert } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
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
import { getErrorMessage, type Patient, type PatientLifecycleStatus } from '@/domain'
import { useApplyPatientLifecycleMutation, useRestorePatientMutation } from '../queries'
import { supervisorAuthSchema, type SupervisorAuthValues } from '../schemas'

export type PatientLifecycleModalState =
  | { readonly kind: 'closed' }
  | { readonly kind: 'confirm-archive'; readonly patient: Patient; readonly saleCount: number }
  | {
      readonly kind: 'confirm-delete'
      readonly patient: Patient
      readonly status: PatientLifecycleStatus
    }
  | {
      readonly kind: 'supervisor-delete'
      readonly patient: Patient
      readonly reviewCount: number
    }
  | { readonly kind: 'confirm-restore'; readonly patient: Patient }

interface PatientLifecycleDialogProps {
  readonly state: PatientLifecycleModalState
  readonly onClose: () => void
  /** Callback opcional tras completar la operación (ej. volver al listado desde la ficha). */
  readonly onCompleted?: (outcome: 'deleted' | 'archived' | 'restored') => void
}

function plural(n: number, one: string, many: string): string {
  return n === 1 ? one : many
}

// Orquesta los diálogos del ciclo de vida del paciente (≈ `PatientLifecycleActions` en Flutter).
// En React los diálogos son declarativos (dependen del estado `state.kind`), en vez de imperativos `await showDialog()`.
export function PatientLifecycleDialog({
  state,
  onClose,
  onCompleted,
}: PatientLifecycleDialogProps) {
  const applyLifecycle = useApplyPatientLifecycleMutation()
  const restorePatient = useRestorePatientMutation()

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SupervisorAuthValues>({
    resolver: zodResolver(supervisorAuthSchema),
    defaultValues: { email: '', password: '' },
  })

  useEffect(() => {
    if (state.kind === 'supervisor-delete') {
      reset({ email: '', password: '' })
    }
  }, [state.kind, reset])

  const handleConfirmApply = async (patient: Patient) => {
    try {
      const outcome = await applyLifecycle.mutateAsync({ id: patient.id })
      toast.success(outcome === 'archived' ? 'Paciente archivado' : 'Paciente eliminado', {
        description: patient.name,
      })
      onClose()
      onCompleted?.(outcome)
    } catch (err) {
      toast.error('No se pudo completar', { description: getErrorMessage(err) })
    }
  }

  const handleConfirmRestore = async (patient: Patient) => {
    try {
      await restorePatient.mutateAsync(patient.id)
      toast.success('Paciente restaurado', { description: patient.name })
      onClose()
      onCompleted?.('restored')
    } catch (err) {
      toast.error('No se pudo restaurar', { description: getErrorMessage(err) })
    }
  }

  const handleSupervisorSubmit = async (values: SupervisorAuthValues) => {
    if (state.kind !== 'supervisor-delete') return
    try {
      const outcome = await applyLifecycle.mutateAsync({
        id: state.patient.id,
        supervisorEmail: values.email,
        supervisorPassword: values.password,
      })
      toast.success('Paciente eliminado', { description: state.patient.name })
      onClose()
      onCompleted?.(outcome)
    } catch (err) {
      setError('root', { message: getErrorMessage(err) })
    }
  }

  if (state.kind === 'supervisor-delete') {
    const count = state.reviewCount
    return (
      <Dialog open onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldAlert className="size-4 text-destructive" />
              Autorización de supervisor
            </DialogTitle>
            <DialogDescription>
              {state.patient.name} tiene {count} {plural(count, 'medida', 'medidas')}{' '}
              {plural(count, 'registrada', 'registradas')}. Se borrarán junto con el paciente.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit(handleSupervisorSubmit)} noValidate className="space-y-4">
            {errors.root?.message && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <span>{errors.root.message}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="sup-email">Correo del supervisor</Label>
              <Input
                id="sup-email"
                type="email"
                autoComplete="off"
                placeholder="supervisor@optinova.pe"
                disabled={isSubmitting}
                {...register('email')}
              />
              {errors.email?.message && (
                <p role="alert" className="text-xs text-destructive">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sup-password">Contraseña</Label>
              <Input
                id="sup-password"
                type="password"
                autoComplete="new-password"
                disabled={isSubmitting}
                {...register('password')}
              />
              {errors.password?.message && (
                <p role="alert" className="text-xs text-destructive">
                  {errors.password.message}
                </p>
              )}
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" disabled={isSubmitting} onClick={onClose}>
                Cancelar
              </Button>
              <Button type="submit" variant="destructive" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    <span>Verificando…</span>
                  </>
                ) : (
                  'Autorizar y eliminar'
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    )
  }

  if (state.kind === 'confirm-archive') {
    const count = state.saleCount
    return (
      <AlertDialog open onOpenChange={(open) => !open && onClose()}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Archivar a {state.patient.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Tiene {count} {plural(count, 'venta', 'ventas')}{' '}
              {plural(count, 'registrada', 'registradas')}: no se puede eliminar, pero sí archivar.
              Deja de aparecer en búsquedas y en Nueva venta; se puede restaurar después.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={applyLifecycle.isPending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={applyLifecycle.isPending}
              onClick={(event) => {
                event.preventDefault()
                void handleConfirmApply(state.patient)
              }}
            >
              {applyLifecycle.isPending ? 'Archivando…' : 'Archivar paciente'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    )
  }

  if (state.kind === 'confirm-delete') {
    const count = state.status.reviewCount
    return (
      <AlertDialog open onOpenChange={(open) => !open && onClose()}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar a {state.patient.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              {state.status.tier === 'reviews'
                ? `Tiene ${count} ${plural(count, 'medida', 'medidas')} ${plural(count, 'registrada', 'registradas')}: se borrarán junto con el paciente. No se puede deshacer.`
                : 'Se borra el registro del paciente y no se puede deshacer.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={applyLifecycle.isPending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={applyLifecycle.isPending}
              onClick={(event) => {
                event.preventDefault()
                void handleConfirmApply(state.patient)
              }}
            >
              {applyLifecycle.isPending ? 'Eliminando…' : 'Eliminar paciente'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    )
  }

  if (state.kind === 'confirm-restore') {
    return (
      <AlertDialog open onOpenChange={(open) => !open && onClose()}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Restaurar a {state.patient.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Volverá a aparecer en las búsquedas de pacientes y en Nueva venta.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={restorePatient.isPending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={restorePatient.isPending}
              onClick={(event) => {
                event.preventDefault()
                void handleConfirmRestore(state.patient)
              }}
            >
              {restorePatient.isPending ? 'Restaurando…' : 'Restaurar paciente'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    )
  }

  return null
}
