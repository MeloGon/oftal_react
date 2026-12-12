import { useEffect, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { AlertCircle, Loader2, MoreHorizontal, Plus, Store } from 'lucide-react'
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
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { getErrorMessage, type Branch } from '@/domain'
import { cn } from '@/lib/utils'
import {
  useAdminBranchesQuery,
  useCreateAdminBranchMutation,
  useUpdateAdminBranchMutation,
} from '../queries'
import { adminBranchNameSchema, type AdminBranchNameFormValues } from '../schemas'

const EMPTY_BRANCHES: readonly Branch[] = []

interface OrgBranchFormDialogProps {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly branch: Branch | null
  readonly organizationId: string
  readonly organizationName?: string
}

function OrgBranchFormDialog({
  open,
  onOpenChange,
  branch,
  organizationId,
  organizationName,
}: OrgBranchFormDialogProps) {
  const createBranch = useCreateAdminBranchMutation()
  const updateBranch = useUpdateAdminBranchMutation()
  const isEditing = Boolean(branch)

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<AdminBranchNameFormValues>({
    resolver: zodResolver(adminBranchNameSchema),
    defaultValues: { name: branch?.name ?? '' },
  })

  useEffect(() => {
    if (open) {
      reset({ name: branch?.name ?? '' })
    }
  }, [open, branch, reset])

  const onSubmit = async (values: AdminBranchNameFormValues) => {
    const normalized = values.name.trim().toUpperCase()
    if (branch && normalized === branch.name) {
      onOpenChange(false)
      return
    }

    try {
      if (branch) {
        await updateBranch.mutateAsync({ id: branch.id, name: normalized })
        toast.success('Sucursal renombrada')
      } else {
        await createBranch.mutateAsync({ name: normalized, companyId: organizationId })
        toast.success('Sucursal creada')
      }
      onOpenChange(false)
    } catch (err) {
      setError('root', { message: getErrorMessage(err) })
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !isSubmitting && onOpenChange(next)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Renombrar sucursal' : 'Nueva sucursal'}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? 'El nombre nuevo también se aplica a su historial.'
              : organizationName
                ? `Se agregará una nueva sucursal en ${organizationName}.`
                : 'Agrega una nueva sucursal a esta empresa.'}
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

          <div className="space-y-1.5">
            <Label htmlFor="org-branch-name">Nombre *</Label>
            <Input
              id="org-branch-name"
              maxLength={60}
              disabled={isSubmitting}
              placeholder="Ej. SUCURSAL NORTE"
              {...register('name')}
            />
            <p className="text-xs text-muted-foreground">Se guarda en mayúsculas.</p>
            {errors.name?.message && (
              <p role="alert" className="text-xs text-destructive">
                {errors.name.message}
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
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>Guardando…</span>
                </>
              ) : isEditing ? (
                'Guardar'
              ) : (
                'Crear sucursal'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

interface OrganizationBranchesPanelProps {
  readonly organizationId: string
  readonly organizationName?: string
}

/** Panel de sucursales acotado a una empresa específica (usado dentro del Hub de Empresas). */
export function OrganizationBranchesPanel({
  organizationId,
  organizationName,
}: OrganizationBranchesPanelProps) {
  const branchesQuery = useAdminBranchesQuery()
  const updateBranch = useUpdateAdminBranchMutation()

  const [dialogOpen, setDialogOpen] = useState(false)
  const [branchToEdit, setBranchToEdit] = useState<Branch | null>(null)
  const [branchToClose, setBranchToClose] = useState<Branch | null>(null)

  const allBranches = branchesQuery.data ?? EMPTY_BRANCHES
  const companyBranches = allBranches.filter((branch) => branch.companyId === organizationId)
  const openCount = companyBranches.filter((branch) => branch.active).length
  const closedCount = companyBranches.length - openCount

  const openCreate = () => {
    setBranchToEdit(null)
    setDialogOpen(true)
  }

  const openRename = (branch: Branch) => {
    setBranchToEdit(branch)
    setDialogOpen(true)
  }

  const handleToggleActive = async (branch: Branch) => {
    if (branch.active) {
      setBranchToClose(branch)
      return
    }
    try {
      await updateBranch.mutateAsync({ id: branch.id, active: true })
      toast.success('Sucursal reabierta')
    } catch (err) {
      toast.error('No se pudo completar', { description: getErrorMessage(err) })
    }
  }

  const handleConfirmClose = async () => {
    if (!branchToClose) return
    try {
      await updateBranch.mutateAsync({ id: branchToClose.id, active: false })
      toast.success('Sucursal cerrada')
      setBranchToClose(null)
    } catch (err) {
      toast.error('No se pudo completar', { description: getErrorMessage(err) })
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="default">
            {openCount} {openCount === 1 ? 'abierta' : 'abiertas'}
          </Badge>
          {closedCount > 0 && (
            <Badge variant="secondary">
              {closedCount} {closedCount === 1 ? 'cerrada' : 'cerradas'}
            </Badge>
          )}
        </div>

        <Button type="button" size="sm" onClick={openCreate}>
          <Plus className="size-4" />
          <span>Nueva sucursal</span>
        </Button>
      </div>

      {branchesQuery.isError && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 p-3.5 text-sm text-destructive"
        >
          {getErrorMessage(branchesQuery.error)}
        </div>
      )}

      {branchesQuery.isPending ? (
        <Card className="gap-0 overflow-hidden py-0">
          <div className="divide-y divide-border">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div key={idx} className="flex items-center justify-between gap-4 px-5 py-4">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-5 w-16 rounded-full" />
              </div>
            ))}
          </div>
        </Card>
      ) : companyBranches.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-2 py-10 text-center">
            <Store className="size-6 text-muted-foreground" />
            <p className="text-sm font-medium text-foreground">Sin sucursales registradas</p>
            <p className="text-xs text-muted-foreground">
              Crea la primera sucursal para empezar a registrar ventas en esta empresa.
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card className="gap-0 overflow-hidden py-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-5">Sucursal</TableHead>
                <TableHead className="w-32">Estado</TableHead>
                <TableHead className="w-20 pr-5 text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {companyBranches.map((branch) => (
                <TableRow key={branch.id}>
                  <TableCell
                    className={cn(
                      'pl-5 font-medium text-foreground',
                      !branch.active && 'opacity-60',
                    )}
                  >
                    {branch.name}
                  </TableCell>
                  <TableCell className={cn(!branch.active && 'opacity-60')}>
                    <Badge
                      variant="outline"
                      className={
                        branch.active
                          ? 'border-success/30 bg-success/15 text-success'
                          : 'text-muted-foreground'
                      }
                    >
                      {branch.active ? 'Abierta' : 'Cerrada'}
                    </Badge>
                  </TableCell>
                  <TableCell className="pr-5 text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Acciones para sucursal ${branch.name}`}
                        >
                          <MoreHorizontal className="size-4 text-muted-foreground" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={() => openRename(branch)}>
                          Renombrar
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onSelect={() => {
                            void handleToggleActive(branch)
                          }}
                        >
                          {branch.active ? 'Cerrar' : 'Reabrir'}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      <OrgBranchFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        branch={branchToEdit}
        organizationId={organizationId}
        organizationName={organizationName}
      />

      <AlertDialog
        open={Boolean(branchToClose)}
        onOpenChange={(next) => {
          if (!next && !updateBranch.isPending) setBranchToClose(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Cerrar esta sucursal?</AlertDialogTitle>
            <AlertDialogDescription>
              «{branchToClose?.name}» dejará de ofrecerse al crear ventas, pacientes y revisiones
              nuevas. Su historial se conserva y puedes reabrirla.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={updateBranch.isPending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={updateBranch.isPending}
              onClick={(event) => {
                event.preventDefault()
                void handleConfirmClose()
              }}
            >
              {updateBranch.isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>Cerrando…</span>
                </>
              ) : (
                'Cerrar sucursal'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
