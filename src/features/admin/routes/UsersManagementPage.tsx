import { useState } from 'react'
import { Loader2, MoreHorizontal, Plus, Users } from 'lucide-react'
import { useNavigate } from 'react-router'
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { getErrorMessage, ROLE_LABELS, type ManagedUser, type UserRole } from '@/domain'
import { formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/auth-store'
import { ResetPasswordDialog } from '../components/ResetPasswordDialog'
import { UserFormDialog } from '../components/UserFormDialog'
import {
  useAdminBranchesQuery,
  useManagedUsersQuery,
  useSetManagedUserActiveMutation,
} from '../queries'

const ROLE_BADGE_CLASSES: Readonly<Record<UserRole, string>> = {
  vendedor: 'text-muted-foreground',
  supervisor: 'border-primary/30 bg-primary/10 text-primary',
  admin: 'border-primary/40 bg-primary/15 text-primary',
  megadmin: 'border-success/30 bg-success/15 text-success',
}

function getInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || 'U'
  )
}

/**
 * Pantalla de Gestión de usuarios (≈ `UsersManagementView` en `oftal_web`, solo `megadmin`).
 * Todas las operaciones pasan por la Edge Function `megadmin-users`.
 */
export function UsersManagementPage() {
  const navigate = useNavigate()
  const selfId = useAuthStore((state) => state.profile?.id)

  const usersQuery = useManagedUsersQuery()
  const branchesQuery = useAdminBranchesQuery()
  const setUserActive = useSetManagedUserActiveMutation()

  const [formOpen, setFormOpen] = useState(false)
  const [userToEdit, setUserToEdit] = useState<ManagedUser | null>(null)
  const [userToReset, setUserToReset] = useState<ManagedUser | null>(null)
  const [userToDeactivate, setUserToDeactivate] = useState<ManagedUser | null>(null)

  const users = usersQuery.data ?? []
  const branches = branchesQuery.data ?? []

  const openCreate = () => {
    setUserToEdit(null)
    setFormOpen(true)
  }

  const openEdit = (user: ManagedUser) => {
    setUserToEdit(user)
    setFormOpen(true)
  }

  const handleToggleActive = async (user: ManagedUser) => {
    if (user.active) {
      setUserToDeactivate(user)
      return
    }
    try {
      await setUserActive.mutateAsync({ userId: user.id, active: true })
      toast.success('Usuario activado', { description: user.name })
    } catch (err) {
      toast.error('No se pudo cambiar', { description: getErrorMessage(err) })
    }
  }

  const handleConfirmDeactivate = async () => {
    if (!userToDeactivate) return
    const target = userToDeactivate
    try {
      await setUserActive.mutateAsync({ userId: target.id, active: false })
      toast.success('Usuario desactivado', { description: target.name })
      setUserToDeactivate(null)
    } catch (err) {
      toast.error('No se pudo cambiar', { description: getErrorMessage(err) })
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button type="button" onClick={openCreate}>
          <Plus className="size-4" />
          Nuevo usuario
        </Button>
      </div>

      {usersQuery.isError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive"
        >
          <span>{getErrorMessage(usersQuery.error)}</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void usersQuery.refetch()}
          >
            Reintentar
          </Button>
        </div>
      )}

      {!usersQuery.isPending && users.length === 0 && !usersQuery.isError ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-2 py-12 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Users className="size-6" />
            </div>
            <p className="text-base font-medium text-foreground">Sin usuarios</p>
            <p className="text-sm text-muted-foreground">No hay usuarios registrados.</p>
          </CardContent>
        </Card>
      ) : (
        <Card className="gap-0 overflow-hidden py-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Usuario</TableHead>
                  <TableHead>Correo</TableHead>
                  <TableHead className="w-36">Sucursal</TableHead>
                  <TableHead className="w-32">Rol</TableHead>
                  <TableHead className="w-40">Último acceso</TableHead>
                  <TableHead className="w-28">Estado</TableHead>
                  <TableHead className="w-16 text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {usersQuery.isPending
                  ? Array.from({ length: 4 }).map((_, idx) => (
                      <TableRow key={idx}>
                        <TableCell>
                          <div className="flex items-center gap-2.5">
                            <Skeleton className="size-8 rounded-full" />
                            <Skeleton className="h-4 w-32" />
                          </div>
                        </TableCell>
                        <TableCell>
                          <Skeleton className="h-4 w-40" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="h-4 w-24" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="h-5 w-20" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="h-4 w-28" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="h-5 w-16" />
                        </TableCell>
                        <TableCell />
                      </TableRow>
                    ))
                  : users.map((user) => {
                      const isSelf = user.id === selfId
                      const dimClass = cn(!user.active && 'opacity-60')
                      return (
                        <TableRow key={user.id}>
                          <TableCell className={dimClass}>
                            <div className="flex items-center gap-2.5">
                              <Avatar>
                                <AvatarFallback className="bg-sidebar-accent text-xs font-semibold text-sidebar-accent-foreground">
                                  {getInitials(user.name)}
                                </AvatarFallback>
                              </Avatar>
                              <span className="truncate font-medium text-foreground">
                                {user.name || 'Sin nombre'}
                              </span>
                              {isSelf && (
                                <span className="text-xs text-muted-foreground">(tú)</span>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className={cn('text-muted-foreground', dimClass)}>
                            {user.email || '—'}
                          </TableCell>
                          <TableCell className={dimClass}>
                            {user.branchName || 'Sin sucursal'}
                          </TableCell>
                          <TableCell className={dimClass}>
                            <Badge variant="outline" className={ROLE_BADGE_CLASSES[user.role]}>
                              {ROLE_LABELS[user.role]}
                            </Badge>
                          </TableCell>
                          <TableCell
                            className={cn('text-xs text-muted-foreground tabular-nums', dimClass)}
                          >
                            {user.lastSignInAt ? formatDateTime(user.lastSignInAt) : 'Nunca'}
                          </TableCell>
                          <TableCell className={dimClass}>
                            <Badge
                              variant="outline"
                              className={
                                user.active
                                  ? 'border-success/30 bg-success/15 text-success'
                                  : 'text-muted-foreground'
                              }
                            >
                              {user.active ? 'Activo' : 'Desactivado'}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon-sm"
                                  aria-label={`Acciones para usuario ${user.name || user.email}`}
                                >
                                  <MoreHorizontal className="size-4 text-muted-foreground" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onSelect={() => openEdit(user)}>
                                  Editar
                                </DropdownMenuItem>
                                <DropdownMenuItem onSelect={() => setUserToReset(user)}>
                                  Restablecer contraseña
                                </DropdownMenuItem>
                                {!isSelf && (
                                  <DropdownMenuItem
                                    onSelect={() => {
                                      void handleToggleActive(user)
                                    }}
                                  >
                                    {user.active ? 'Desactivar' : 'Activar'}
                                  </DropdownMenuItem>
                                )}
                                <DropdownMenuItem
                                  onSelect={() => {
                                    void navigate(
                                      `${ROUTES.auditLogs}?q=${encodeURIComponent(user.email)}`,
                                    )
                                  }}
                                >
                                  Ver auditoría
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      )
                    })}
              </TableBody>
            </Table>
          </div>
        </Card>
      )}

      <UserFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        user={userToEdit}
        isSelf={userToEdit?.id === selfId}
        branches={branches}
      />

      <ResetPasswordDialog user={userToReset} onClose={() => setUserToReset(null)} />

      <AlertDialog
        open={Boolean(userToDeactivate)}
        onOpenChange={(next) => {
          if (!next && !setUserActive.isPending) setUserToDeactivate(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Desactivar a {userToDeactivate?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              No podrá iniciar sesión hasta que lo vuelvas a activar. Sus ventas y registros se
              conservan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={setUserActive.isPending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={setUserActive.isPending}
              onClick={(event) => {
                event.preventDefault()
                void handleConfirmDeactivate()
              }}
            >
              {setUserActive.isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>Desactivando…</span>
                </>
              ) : (
                'Desactivar usuario'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

export { UsersManagementPage as Component }
