import { useState } from 'react'
import { Building2, Loader2, MoreHorizontal, Plus, Store } from 'lucide-react'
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
import { getErrorMessage, hasRole, type Branch } from '@/domain'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/auth-store'
import { BranchFormDialog } from '../components/BranchFormDialog'
import { CreateCompanyDialog } from '../components/CreateCompanyDialog'
import { useBranchesQuery, useUpdateBranchMutation } from '../queries'

/**
 * Pantalla completa de Sucursales (≈ `BranchesView` en `oftal_web`).
 * Un `admin` ve las de su empresa; un `megadmin` ve todas agrupadas por empresa y puede crear empresas.
 */
export function BranchesPage() {
  const role = useAuthStore((state) => state.profile?.role)
  const isMegadmin = hasRole(role, 'megadmin')

  const branchesQuery = useBranchesQuery()
  const updateBranch = useUpdateBranchMutation()

  const [branchDialogOpen, setBranchDialogOpen] = useState(false)
  const [branchToEdit, setBranchToEdit] = useState<Branch | null>(null)
  const [targetCompanyId, setTargetCompanyId] = useState<string | undefined>(undefined)
  const [branchToClose, setBranchToClose] = useState<Branch | null>(null)
  const [companyWizardOpen, setCompanyWizardOpen] = useState(false)

  const branches = branchesQuery.data ?? []

  // Agrupamos por `companyId` conservando el orden de aparición.
  const groupsMap = new Map<string, Branch[]>()
  for (const branch of branches) {
    const existing = groupsMap.get(branch.companyId)
    if (existing) {
      existing.push(branch)
    } else {
      groupsMap.set(branch.companyId, [branch])
    }
  }
  const groups = Array.from(groupsMap.entries())

  const openCreateBranch = (companyId?: string) => {
    setBranchToEdit(null)
    setTargetCompanyId(companyId)
    setBranchDialogOpen(true)
  }

  const openRenameBranch = (branch: Branch) => {
    setBranchToEdit(branch)
    setTargetCompanyId(undefined)
    setBranchDialogOpen(true)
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
    <div className="space-y-5">
      {isMegadmin && (
        <div className="flex justify-end">
          <Button type="button" variant="outline" onClick={() => setCompanyWizardOpen(true)}>
            <Building2 className="size-4" />
            Nueva empresa
          </Button>
        </div>
      )}

      {branchesQuery.isError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive"
        >
          <span>{getErrorMessage(branchesQuery.error)}</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void branchesQuery.refetch()}
          >
            Reintentar
          </Button>
        </div>
      )}

      {branchesQuery.isPending ? (
        <Card className="gap-0 overflow-hidden py-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Sucursal</TableHead>
                <TableHead className="w-32">Estado</TableHead>
                <TableHead className="w-16" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {Array.from({ length: 3 }).map((_, idx) => (
                <TableRow key={idx}>
                  <TableCell>
                    <Skeleton className="h-4 w-40" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="h-5 w-16" />
                  </TableCell>
                  <TableCell />
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      ) : groups.length === 0 && !branchesQuery.isError ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Store className="size-6" />
            </div>
            <div className="space-y-1">
              <p className="text-base font-medium text-foreground">Sin sucursales</p>
              <p className="text-sm text-muted-foreground">
                Todavía no hay sucursales registradas.
              </p>
            </div>
            <Button type="button" onClick={() => openCreateBranch()}>
              <Plus className="size-4" />
              Nueva sucursal
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {groups.map(([companyId, companyBranches]) => {
            const companyName = companyBranches[0]?.companyName || 'Organización'
            return (
              <section key={companyId || companyName} className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-semibold text-foreground">{companyName}</h2>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => openCreateBranch(companyId || undefined)}
                  >
                    <Plus className="size-4" />
                    Nueva sucursal
                  </Button>
                </div>

                <Card className="gap-0 overflow-hidden py-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Sucursal</TableHead>
                        <TableHead className="w-32">Estado</TableHead>
                        <TableHead className="w-16 text-right">Acciones</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {companyBranches.map((branch) => (
                        <TableRow key={branch.id}>
                          <TableCell
                            className={cn(
                              'font-medium text-foreground',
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
                          <TableCell className="text-right">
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
                                <DropdownMenuItem onSelect={() => openRenameBranch(branch)}>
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
              </section>
            )
          })}
        </div>
      )}

      <BranchFormDialog
        open={branchDialogOpen}
        onOpenChange={setBranchDialogOpen}
        branch={branchToEdit}
        companyId={targetCompanyId}
      />

      <CreateCompanyDialog open={companyWizardOpen} onOpenChange={setCompanyWizardOpen} />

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

export { BranchesPage as Component }
