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
import { getErrorMessage, ROLE_LABELS, ROLES, type Branch, type ManagedUser } from '@/domain'
import { useCreateManagedUserMutation, useUpdateManagedUserMutation } from '../queries'
import {
  createUserSchema,
  editUserSchema,
  type CreateUserFormValues,
  type EditUserFormValues,
} from '../schemas'

const NO_BRANCH = '__none__'

interface UserFormDialogProps {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly user: ManagedUser | null
  readonly isSelf: boolean
  readonly branches: readonly Branch[]
}

function CreateUserForm({
  branches,
  onSuccess,
  onCancel,
}: {
  readonly branches: readonly Branch[]
  readonly onSuccess: () => void
  readonly onCancel: () => void
}) {
  const createUser = useCreateManagedUserMutation()
  const openBranches = branches.filter((b) => b.active)

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CreateUserFormValues>({
    resolver: zodResolver(createUserSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      branchName: NO_BRANCH,
      role: 'vendedor',
    },
  })

  const onSubmit = async (values: CreateUserFormValues) => {
    try {
      await createUser.mutateAsync({
        name: values.name.trim(),
        email: values.email.trim(),
        password: values.password,
        branchName: values.branchName === NO_BRANCH ? '' : values.branchName,
        role: values.role,
      })
      toast.success('Usuario creado')
      onSuccess()
    } catch (err) {
      setError('root', { message: getErrorMessage(err) })
    }
  }

  return (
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
        <Label htmlFor="user-create-name">Nombre *</Label>
        <Input id="user-create-name" disabled={isSubmitting} {...register('name')} />
        {errors.name?.message && (
          <p role="alert" className="text-xs text-destructive">
            {errors.name.message}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="user-create-email">Correo *</Label>
        <Input id="user-create-email" type="email" disabled={isSubmitting} {...register('email')} />
        {errors.email?.message && (
          <p role="alert" className="text-xs text-destructive">
            {errors.email.message}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="user-create-password">Contraseña *</Label>
        <Input
          id="user-create-password"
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="user-create-branch">Sucursal</Label>
          <Controller
            control={control}
            name="branchName"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange} disabled={isSubmitting}>
                <SelectTrigger id="user-create-branch" aria-label="Sucursal" className="w-full">
                  <SelectValue placeholder="Sin sucursal" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_BRANCH}>Sin sucursal</SelectItem>
                  {openBranches.map((b) => (
                    <SelectItem key={b.id} value={b.name}>
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="user-create-role">Rol</Label>
          <Controller
            control={control}
            name="role"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange} disabled={isSubmitting}>
                <SelectTrigger id="user-create-role" aria-label="Rol" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ROLES.map((role) => (
                    <SelectItem key={role} value={role}>
                      {ROLE_LABELS[role]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </div>
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" disabled={isSubmitting} onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              <span>Guardando…</span>
            </>
          ) : (
            'Crear usuario'
          )}
        </Button>
      </DialogFooter>
    </form>
  )
}

function EditUserForm({
  user,
  isSelf,
  branches,
  onSuccess,
  onCancel,
}: {
  readonly user: ManagedUser
  readonly isSelf: boolean
  readonly branches: readonly Branch[]
  readonly onSuccess: () => void
  readonly onCancel: () => void
}) {
  const updateUser = useUpdateManagedUserMutation()
  const selectableBranches = branches.filter(
    (b) => b.active || (user.branchName && b.name === user.branchName),
  )

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<EditUserFormValues>({
    resolver: zodResolver(editUserSchema),
    defaultValues: {
      name: user.name,
      branchName: user.branchName || NO_BRANCH,
      role: user.role,
    },
  })

  useEffect(() => {
    reset({
      name: user.name,
      branchName: user.branchName || NO_BRANCH,
      role: user.role,
    })
  }, [user, reset])

  const onSubmit = async (values: EditUserFormValues) => {
    try {
      await updateUser.mutateAsync({
        userId: user.id,
        name: values.name.trim(),
        branchName: values.branchName === NO_BRANCH ? '' : values.branchName,
        role: isSelf ? user.role : values.role,
      })
      toast.success('Usuario actualizado')
      onSuccess()
    } catch (err) {
      setError('root', { message: getErrorMessage(err) })
    }
  }

  return (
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
        <Label htmlFor="user-edit-name">Nombre *</Label>
        <Input id="user-edit-name" disabled={isSubmitting} {...register('name')} />
        {errors.name?.message && (
          <p role="alert" className="text-xs text-destructive">
            {errors.name.message}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="user-edit-branch">Sucursal</Label>
          <Controller
            control={control}
            name="branchName"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange} disabled={isSubmitting}>
                <SelectTrigger id="user-edit-branch" aria-label="Sucursal" className="w-full">
                  <SelectValue placeholder="Sin sucursal" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_BRANCH}>Sin sucursal</SelectItem>
                  {selectableBranches.map((b) => (
                    <SelectItem key={b.id} value={b.name}>
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="user-edit-role">Rol</Label>
          <Controller
            control={control}
            name="role"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={field.onChange}
                disabled={isSubmitting || isSelf}
              >
                <SelectTrigger id="user-edit-role" aria-label="Rol" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ROLES.map((role) => (
                    <SelectItem key={role} value={role}>
                      {ROLE_LABELS[role]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          {isSelf && (
            <p className="text-xs text-muted-foreground">No puedes cambiar tu propio rol.</p>
          )}
        </div>
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" disabled={isSubmitting} onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              <span>Guardando…</span>
            </>
          ) : (
            'Guardar cambios'
          )}
        </Button>
      </DialogFooter>
    </form>
  )
}

/** Diálogo para crear o editar un usuario gestionado (≈ `_UserForm` en `oftal_web`). */
export function UserFormDialog({
  open,
  onOpenChange,
  user,
  isSelf,
  branches,
}: UserFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{user ? 'Editar usuario' : 'Nuevo usuario'}</DialogTitle>
          <DialogDescription>
            {user
              ? user.email
              : 'Crea una cuenta con rol y sucursal asignados desde la función de administración.'}
          </DialogDescription>
        </DialogHeader>

        {user ? (
          <EditUserForm
            user={user}
            isSelf={isSelf}
            branches={branches}
            onSuccess={() => onOpenChange(false)}
            onCancel={() => onOpenChange(false)}
          />
        ) : (
          <CreateUserForm
            branches={branches}
            onSuccess={() => onOpenChange(false)}
            onCancel={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
