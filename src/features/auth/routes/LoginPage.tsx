import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { AlertCircle, ArrowRight, Eye, EyeOff, Loader2, Lock, Mail } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { BrandMark } from '@/components/shared/BrandMark'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getErrorMessage } from '@/domain'
import { useAuthStore } from '@/stores/auth-store'
import { loginSchema, type LoginFormValues } from '../schemas'

// Pantalla de inicio de sesión dentro de `AuthLayout`
// (≈ `LoginView` + `LoginProvider` en `oftal_web/lib/features/login/`).
//
// Diferencias clave respecto a Flutter:
// - `useForm` + `zodResolver` reemplaza `GlobalKey<FormState>` + `TextEditingController`s + `dispose()`.
// - `register('email')` conecta el `<input>` sin hacer re-render en cada tecla (uncontrolled input).
// - No hace falta llamar a `navigate('/dashboard')` manualmente tras `signIn`: al pasar `status` a
//   `'authenticated'`, el guard `RedirectIfAuthenticated` redirige automáticamente a `/dashboard`
//   (o a la ruta privada previa guardada en `location.state.from`).
export function LoginPage() {
  const [showPassword, setShowPassword] = useState(false)
  const signIn = useAuthStore((state) => state.signIn)

  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  })

  const onSubmit = async (values: LoginFormValues) => {
    clearErrors('root')
    try {
      await signIn(values.email, values.password)
      toast.success('Sesión iniciada correctamente.')
    } catch (err) {
      // `setError('root', ...)` guarda un error general del formulario (ej. credenciales inválidas).
      setError('root', { message: getErrorMessage(err) })
    }
  }

  return (
    <div className="space-y-6">
      {/* Encabezado (≈ bloque superior de `LoginView`) */}
      <div className="space-y-4">
        <BrandMark size="md" />
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Inicia sesión</h1>
          <p className="text-sm text-muted-foreground">
            Usa el correo que te dio tu administrador.
          </p>
        </div>
      </div>

      {/* `noValidate` desactiva los tooltips nativos del navegador para usar los mensajes de zod */}
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        {errors.root?.message && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <span>{errors.root.message}</span>
          </div>
        )}

        {/* Campo correo electrónico */}
        <div className="space-y-2">
          <Label htmlFor="login-email">Correo electrónico</Label>
          <div className="relative">
            <Mail
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="nombre@optinova.pe"
              disabled={isSubmitting}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'login-email-error' : undefined}
              className="pl-9"
              {...register('email', {
                onChange: () => clearErrors('root'),
              })}
            />
          </div>
          {errors.email?.message && (
            <p id="login-email-error" role="alert" className="text-xs text-destructive">
              {errors.email.message}
            </p>
          )}
        </div>

        {/* Campo contraseña con botón mostrar/ocultar */}
        <div className="space-y-2">
          <Label htmlFor="login-password">Contraseña</Label>
          <div className="relative">
            <Lock
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="••••••••"
              disabled={isSubmitting}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? 'login-password-error' : undefined}
              className="pr-10 pl-9"
              {...register('password', {
                onChange: () => clearErrors('root'),
              })}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              disabled={isSubmitting}
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              className="absolute top-1/2 right-1.5 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </Button>
          </div>
          {errors.password?.message && (
            <p id="login-password-error" role="alert" className="text-xs text-destructive">
              {errors.password.message}
            </p>
          )}
        </div>

        {/* Botón enviar */}
        <Button type="submit" size="lg" disabled={isSubmitting} className="mt-2 w-full">
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              <span>Ingresando…</span>
            </>
          ) : (
            <>
              <span>Ingresar</span>
              <ArrowRight className="size-4" />
            </>
          )}
        </Button>
      </form>
    </div>
  )
}

export { LoginPage as Component }
