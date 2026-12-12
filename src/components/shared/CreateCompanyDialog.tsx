import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { AlertCircle, Loader2 } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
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
import { getErrorMessage, type CreateCompanyInput } from '@/domain'

const createCompanySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Ingresa el nombre de la empresa.')
    .max(100, 'Máximo 100 caracteres.'),
  branch: z
    .string()
    .trim()
    .min(1, 'Ingresa el nombre de la sucursal.')
    .max(60, 'Máximo 60 caracteres.'),
  adminName: z.string().trim().min(1, 'Ingresa el nombre.'),
  adminEmail: z.string().trim().min(1, 'Ingresa el correo.').email('Correo inválido.'),
  adminPassword: z
    .string()
    .min(1, 'Ingresa una contraseña.')
    .min(6, 'Debe tener al menos 6 caracteres.'),
})

type CreateCompanyFormValues = z.infer<typeof createCompanySchema>

const STEP_TITLES = ['La empresa', 'Su primera sucursal', 'Su administrador'] as const

const STEP_FIELDS: readonly (readonly (keyof CreateCompanyFormValues)[])[] = [
  ['name'],
  ['branch'],
  ['adminName', 'adminEmail', 'adminPassword'],
]

export interface SharedCreateCompanyDialogProps {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly onCreateCompany: (input: CreateCompanyInput) => Promise<void>
}

/**
 * Wizard compartido de 3 pasos para crear empresa + primera sucursal + administrador (solo `megadmin`).
 * Reutilizado tanto desde el Hub de Empresas (`features/admin`) como desde Sucursales (`features/branches`).
 */
export function SharedCreateCompanyDialog({
  open,
  onOpenChange,
  onCreateCompany,
}: SharedCreateCompanyDialogProps) {
  const [step, setStep] = useState(0)

  const {
    register,
    trigger,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CreateCompanyFormValues>({
    resolver: zodResolver(createCompanySchema),
    defaultValues: {
      name: '',
      branch: '',
      adminName: '',
      adminEmail: '',
      adminPassword: '',
    },
  })

  const handleOpenChange = (next: boolean) => {
    if (isSubmitting) return
    if (!next) {
      setStep(0)
      reset()
    }
    onOpenChange(next)
  }

  const isLastStep = step === STEP_TITLES.length - 1

  const handleNextStep = async () => {
    const fields = STEP_FIELDS[step] ?? []
    const valid = await trigger([...fields])
    if (valid) {
      setStep((s) => Math.min(STEP_TITLES.length - 1, s + 1))
    }
  }

  const onSubmit = async (values: CreateCompanyFormValues) => {
    try {
      await onCreateCompany({
        name: values.name.trim(),
        branch: values.branch.trim().toUpperCase(),
        adminName: values.adminName.trim(),
        adminEmail: values.adminEmail.trim(),
        adminPassword: values.adminPassword,
      })
      toast.success('Empresa creada', { description: 'Ya puede entrar su administrador.' })
      handleOpenChange(false)
    } catch (err) {
      setError('root', { message: getErrorMessage(err) })
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Nueva empresa</DialogTitle>
          <DialogDescription>
            Paso {step + 1} de {STEP_TITLES.length} · {STEP_TITLES[step]}
          </DialogDescription>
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

          {step === 0 && (
            <div className="space-y-1.5">
              <Label htmlFor="company-name">Nombre de la empresa *</Label>
              <Input
                id="company-name"
                maxLength={100}
                disabled={isSubmitting}
                {...register('name')}
              />
              {errors.name?.message && (
                <p role="alert" className="text-xs text-destructive">
                  {errors.name.message}
                </p>
              )}
            </div>
          )}

          {step === 1 && (
            <div className="space-y-1.5">
              <Label htmlFor="company-branch">Nombre de la primera sucursal *</Label>
              <Input
                id="company-branch"
                maxLength={60}
                disabled={isSubmitting}
                {...register('branch')}
              />
              <p className="text-xs text-muted-foreground">
                Toda empresa nace con una sucursal. Después podrás crear más. Se guarda en
                mayúsculas.
              </p>
              {errors.branch?.message && (
                <p role="alert" className="text-xs text-destructive">
                  {errors.branch.message}
                </p>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="company-admin-name">Nombre *</Label>
                <Input id="company-admin-name" disabled={isSubmitting} {...register('adminName')} />
                {errors.adminName?.message && (
                  <p role="alert" className="text-xs text-destructive">
                    {errors.adminName.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="company-admin-email">Correo *</Label>
                <Input
                  id="company-admin-email"
                  type="email"
                  disabled={isSubmitting}
                  {...register('adminEmail')}
                />
                {errors.adminEmail?.message && (
                  <p role="alert" className="text-xs text-destructive">
                    {errors.adminEmail.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="company-admin-password">Contraseña *</Label>
                <Input
                  id="company-admin-password"
                  type="password"
                  autoComplete="new-password"
                  disabled={isSubmitting}
                  {...register('adminPassword')}
                />
                <p className="text-xs text-muted-foreground">
                  Es el administrador de la empresa: podrá crear y cerrar sus sucursales.
                </p>
                {errors.adminPassword?.message && (
                  <p role="alert" className="text-xs text-destructive">
                    {errors.adminPassword.message}
                  </p>
                )}
              </div>
            </div>
          )}

          <DialogFooter>
            {step === 0 ? (
              <Button
                type="button"
                variant="outline"
                disabled={isSubmitting}
                onClick={() => handleOpenChange(false)}
              >
                Cancelar
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                disabled={isSubmitting}
                onClick={() => setStep((s) => Math.max(0, s - 1))}
              >
                Anterior
              </Button>
            )}

            {isLastStep ? (
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    <span>Creando…</span>
                  </>
                ) : (
                  'Crear empresa'
                )}
              </Button>
            ) : (
              <Button type="button" onClick={() => void handleNextStep()}>
                Siguiente
              </Button>
            )}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
