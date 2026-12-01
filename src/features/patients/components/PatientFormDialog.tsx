import { useEffect } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { AlertCircle, Loader2 } from 'lucide-react'
import { Controller, useForm } from 'react-hook-form'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { getErrorMessage, PATIENT_GENDERS, type Patient, type PatientGender } from '@/domain'
import { useAuthStore } from '@/stores/auth-store'
import {
  useCreatePatientMutation,
  usePatientBranchesQuery,
  useUpdatePatientMutation,
} from '../queries'
import { createPatientSchema, editPatientSchema, type PatientFormValues } from '../schemas'

const NO_GENDER_VALUE = '__none__'

interface PatientFormDialogProps {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  /** Si se pasa un paciente, el diálogo entra en modo edición; si es `null`, crea uno nuevo. */
  readonly patient?: Patient | null
}

// Diálogo reutilizable para crear y editar pacientes (≈ `add_patient_dialog.dart` en Flutter).
// Usa `Controller` de react-hook-form para los `<Select>` de shadcn (componentes controlados).
export function PatientFormDialog({ open, onOpenChange, patient }: PatientFormDialogProps) {
  const isEditing = Boolean(patient)
  const defaultBranch = useAuthStore((state) => state.profile?.branchName ?? '')
  const branchesQuery = usePatientBranchesQuery()
  const createPatient = useCreatePatientMutation()
  const updatePatient = useUpdatePatientMutation()

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<PatientFormValues>({
    resolver: zodResolver(isEditing ? editPatientSchema : createPatientSchema),
    defaultValues: {
      name: '',
      phone: '',
      secondaryPhone: '',
      gender: '',
      birthDate: '',
      branch: defaultBranch,
      observations: '',
    },
  })

  // Sincroniza los valores del formulario cada vez que se abre el diálogo o cambia el paciente.
  useEffect(() => {
    if (!open) return
    reset({
      name: patient?.name ?? '',
      phone: patient?.phone ?? '',
      secondaryPhone: patient?.secondaryPhone ?? '',
      gender: patient?.gender ?? '',
      birthDate: patient?.birthDate ?? '',
      branch: patient?.branch || defaultBranch,
      observations: patient?.observations ?? '',
    })
  }, [open, patient, defaultBranch, reset])

  const openBranches = (branchesQuery.data ?? []).filter((branch) => branch.active)
  const branchOptions = openBranches.map((branch) => branch.name)
  // Incluye la sucursal actual del paciente aunque esté cerrada, igual que Flutter.
  if (patient?.branch && !branchOptions.includes(patient.branch)) {
    branchOptions.unshift(patient.branch)
  }
  if (!isEditing && defaultBranch && !branchOptions.includes(defaultBranch)) {
    branchOptions.unshift(defaultBranch)
  }

  const onSubmit = async (values: PatientFormValues) => {
    try {
      if (patient) {
        await updatePatient.mutateAsync({ ...values, id: patient.id })
        toast.success('Paciente actualizado', { description: values.name.trim().toUpperCase() })
      } else {
        await createPatient.mutateAsync(values)
        toast.success('Paciente creado', { description: values.name.trim().toUpperCase() })
      }
      onOpenChange(false)
    } catch (err) {
      setError('root', { message: getErrorMessage(err) })
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Editar paciente' : 'Agregar paciente'}</DialogTitle>
          <DialogDescription>Los campos con * son obligatorios.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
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
            <Label htmlFor="patient-name">Apellidos y nombres *</Label>
            <Input
              id="patient-name"
              placeholder="Ej. María Alejandra González"
              disabled={isSubmitting}
              aria-invalid={Boolean(errors.name)}
              {...register('name')}
            />
            {errors.name?.message && (
              <p role="alert" className="text-xs text-destructive">
                {errors.name.message}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="patient-phone">{isEditing ? 'Teléfono' : 'Teléfono *'}</Label>
              <Input
                id="patient-phone"
                type="tel"
                placeholder="999 123 456"
                disabled={isSubmitting}
                aria-invalid={Boolean(errors.phone)}
                {...register('phone')}
              />
              {errors.phone?.message && (
                <p role="alert" className="text-xs text-destructive">
                  {errors.phone.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="patient-phone2">Teléfono secundario</Label>
              <Input
                id="patient-phone2"
                type="tel"
                placeholder="Opcional"
                disabled={isSubmitting}
                aria-invalid={Boolean(errors.secondaryPhone)}
                {...register('secondaryPhone')}
              />
              {errors.secondaryPhone?.message && (
                <p role="alert" className="text-xs text-destructive">
                  {errors.secondaryPhone.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="patient-gender">Género</Label>
              <Controller
                control={control}
                name="gender"
                render={({ field }) => (
                  <Select
                    value={field.value || NO_GENDER_VALUE}
                    onValueChange={(value) =>
                      field.onChange((value === NO_GENDER_VALUE ? '' : value) as PatientGender)
                    }
                    disabled={isSubmitting}
                  >
                    <SelectTrigger id="patient-gender" className="w-full">
                      <SelectValue placeholder="Sin especificar" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NO_GENDER_VALUE}>Sin especificar</SelectItem>
                      {PATIENT_GENDERS.map((gender) => (
                        <SelectItem key={gender} value={gender}>
                          {gender}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="patient-birth-date">Fecha de nacimiento</Label>
              <Input
                id="patient-birth-date"
                type="date"
                disabled={isSubmitting}
                {...register('birthDate')}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="patient-branch">Sucursal *</Label>
              <Controller
                control={control}
                name="branch"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={isSubmitting}
                  >
                    <SelectTrigger
                      id="patient-branch"
                      aria-invalid={Boolean(errors.branch)}
                      className="w-full"
                    >
                      <SelectValue placeholder="Seleccione" />
                    </SelectTrigger>
                    <SelectContent>
                      {branchOptions.map((name) => (
                        <SelectItem key={name} value={name}>
                          {name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.branch?.message && (
                <p role="alert" className="text-xs text-destructive">
                  {errors.branch.message}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="patient-observations">Observaciones</Label>
            <Textarea
              id="patient-observations"
              rows={3}
              placeholder="Notas adicionales sobre el paciente…"
              disabled={isSubmitting}
              {...register('observations')}
            />
          </div>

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
                'Guardar paciente'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
