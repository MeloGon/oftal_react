import { useEffect } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { AlertCircle, Loader2, ShieldCheck } from 'lucide-react'
import { useForm } from 'react-hook-form'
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
import { getErrorMessage } from '@/domain'

const supervisorCredentialsSchema = z.object({
  email: z.string().trim().min(1, 'Ingresa el correo del supervisor.').email('Correo inválido.'),
  password: z.string().min(1, 'Ingresa la contraseña.'),
})

type SupervisorCredentialsValues = z.infer<typeof supervisorCredentialsSchema>

interface SupervisorAuthDialogProps {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly title?: string
  readonly description: string
  readonly confirmLabel: string
  readonly destructive?: boolean
  readonly onAuthorize: (email: string, password: string) => Promise<void>
}

// Composición reutilizable sobre shadcn Dialog para autorización de supervisor
// (usada en descuentos de Nueva venta, eliminación de ventas y ciclo de vida).
export function SupervisorAuthDialog({
  open,
  onOpenChange,
  title = 'Autorización de supervisor',
  description,
  confirmLabel,
  destructive = false,
  onAuthorize,
}: SupervisorAuthDialogProps) {
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SupervisorCredentialsValues>({
    resolver: zodResolver(supervisorCredentialsSchema),
    defaultValues: { email: '', password: '' },
  })

  useEffect(() => {
    if (open) {
      reset({ email: '', password: '' })
    }
  }, [open, reset])

  const onSubmit = async (values: SupervisorCredentialsValues) => {
    try {
      await onAuthorize(values.email, values.password)
      onOpenChange(false)
    } catch (err) {
      setError('root', { message: getErrorMessage(err) })
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldCheck className="size-4 text-primary" />
            {title}
          </DialogTitle>
          <DialogDescription>{description}</DialogDescription>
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
            <Label htmlFor="supervisor-auth-email">Correo del supervisor</Label>
            <Input
              id="supervisor-auth-email"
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
            <Label htmlFor="supervisor-auth-password">Contraseña</Label>
            <Input
              id="supervisor-auth-password"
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
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              variant={destructive ? 'destructive' : 'default'}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>Verificando…</span>
                </>
              ) : (
                confirmLabel
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
