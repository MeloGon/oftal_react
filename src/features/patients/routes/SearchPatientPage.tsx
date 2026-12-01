import { useState } from 'react'
import {
  Archive,
  ArchiveRestore,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ClipboardPlus,
  Eye,
  MapPin,
  MoreHorizontal,
  Search,
  SearchX,
  SquarePen,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react'
import { Link } from 'react-router'
import { ROUTES } from '@/app/routes'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { getErrorMessage, hasRole, type Patient } from '@/domain'
import { useDebouncedValue } from '@/hooks/use-debounce'
import { formatShortDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/auth-store'
import { MeasureFormDialog } from '../components/MeasureFormDialog'
import { PatientFormDialog } from '../components/PatientFormDialog'
import { PatientLifecycleDialog } from '../components/PatientLifecycleDialog'
import { usePatientLifecycle } from '../hooks/use-patient-lifecycle'
import { usePatientsTableQuery } from '../queries'

const PAGE_SIZE_OPTIONS = [10, 25, 50] as const

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

// Pantalla de búsqueda y listado de pacientes (≈ `SearchPatientView` en `oftal_web`).
// Combina búsqueda con debounce (300 ms) + envío inmediato con Enter, paginación server-side,
// filtro de archivados (solo admin+) y diálogos declarativos de alta/edición/medida/ciclo de vida.
export function SearchPatientPage() {
  const role = useAuthStore((state) => state.profile?.role)
  const canSeeArchived = hasRole(role, 'admin')

  const [searchInput, setSearchInput] = useState('')
  const debouncedQuery = useDebouncedValue(searchInput.trim(), 300)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(25)
  const [archived, setArchived] = useState(false)

  // Estados declarativos de los diálogos (en React se controla `open` por estado, no `showDialog()`).
  const [patientDialogOpen, setPatientDialogOpen] = useState(false)
  const [patientToEdit, setPatientToEdit] = useState<Patient | null>(null)
  const [measurePatient, setMeasurePatient] = useState<Patient | null>(null)

  const lifecycle = usePatientLifecycle()

  const query = usePatientsTableQuery({
    query: debouncedQuery,
    page,
    pageSize,
    archived,
  })

  const patients = query.data?.items ?? []
  const total = query.data?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const effectivePage = Math.min(page, totalPages)

  const handleSearchChange = (value: string) => {
    setSearchInput(value)
    setPage(1)
  }

  const handleToggleArchived = () => {
    setArchived((prev) => !prev)
    setPage(1)
  }

  const openCreateDialog = () => {
    setPatientToEdit(null)
    setPatientDialogOpen(true)
  }

  const openEditDialog = (patient: Patient) => {
    setPatientToEdit(patient)
    setPatientDialogOpen(true)
  }

  return (
    <div className="space-y-4">
      {/* Barra de búsqueda y acciones */}
      <Card className="py-0">
        <CardContent className="p-4">
          <form
            onSubmit={(event) => {
              event.preventDefault()
              setPage(1)
            }}
            className="flex flex-col gap-3 lg:flex-row lg:items-center"
          >
            <div className="relative flex-1">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                aria-label="Buscar paciente"
                placeholder="Buscar por nombre del paciente…"
                value={searchInput}
                onChange={(event) => handleSearchChange(event.target.value)}
                className="pr-9 pl-9"
              />
              {searchInput.length > 0 && (
                <button
                  type="button"
                  onClick={() => handleSearchChange('')}
                  aria-label="Limpiar búsqueda"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-xs p-0.5 text-muted-foreground hover:text-foreground"
                >
                  <X className="size-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!archived && (
                <Button type="button" onClick={openCreateDialog}>
                  <UserPlus className="size-4" />
                  Agregar paciente
                </Button>
              )}

              {canSeeArchived && (
                <Button
                  type="button"
                  variant={archived ? 'secondary' : 'outline'}
                  onClick={handleToggleArchived}
                  className={cn(
                    archived &&
                      'bg-sidebar-accent text-sidebar-accent-foreground hover:bg-sidebar-accent/80',
                  )}
                >
                  <Archive className="size-4" />
                  {archived ? 'Viendo archivados' : 'Ver archivados'}
                </Button>
              )}

              {query.data && (
                <span className="px-2 text-sm font-medium text-muted-foreground tabular-nums">
                  {total} {total === 1 ? 'paciente' : 'pacientes'}
                </span>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      {query.isError && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive"
        >
          {getErrorMessage(query.error)}
        </div>
      )}

      {/* Resultados */}
      {!query.isPending && patients.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              {debouncedQuery ? (
                <SearchX className="size-6" />
              ) : archived ? (
                <Archive className="size-6" />
              ) : (
                <Users className="size-6" />
              )}
            </div>

            {debouncedQuery ? (
              <>
                <div className="space-y-1">
                  <p className="text-base font-medium text-foreground">Sin resultados</p>
                  <p className="max-w-md text-sm text-muted-foreground">
                    No encontramos pacientes con «{debouncedQuery}». Revisa la ortografía o prueba
                    con otro nombre.
                  </p>
                </div>
                <Button type="button" variant="outline" onClick={() => handleSearchChange('')}>
                  Limpiar búsqueda
                </Button>
              </>
            ) : archived ? (
              <div className="space-y-1">
                <p className="text-base font-medium text-foreground">Sin pacientes archivados</p>
                <p className="text-sm text-muted-foreground">
                  Los pacientes que se archiven por tener ventas aparecerán aquí.
                </p>
              </div>
            ) : (
              <>
                <div className="space-y-1">
                  <p className="text-base font-medium text-foreground">Aún no hay pacientes</p>
                  <p className="text-sm text-muted-foreground">
                    Los pacientes que registres aparecerán aquí.
                  </p>
                </div>
                <Button type="button" onClick={openCreateDialog}>
                  <UserPlus className="size-4" />
                  Agregar paciente
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card className="gap-0 overflow-hidden py-0">
          <div
            className={cn(
              'overflow-x-auto transition-opacity duration-150',
              query.isPlaceholderData && query.isFetching && 'opacity-60',
            )}
          >
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Paciente</TableHead>
                  <TableHead className="w-44">Teléfono</TableHead>
                  <TableHead className="w-28 text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {query.isPending
                  ? Array.from({ length: 8 }).map((_, index) => (
                      <TableRow key={index}>
                        <TableCell>
                          <div className="flex items-center gap-3 py-1">
                            <Skeleton className="size-8 rounded-full" />
                            <div className="space-y-1.5">
                              <Skeleton className="h-3.5 w-44" />
                              <Skeleton className="h-4 w-56" />
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Skeleton className="h-3.5 w-24" />
                        </TableCell>
                        <TableCell />
                      </TableRow>
                    ))
                  : patients.map((patient) => (
                      <TableRow key={patient.id}>
                        <TableCell>
                          <div className="flex items-center gap-3 py-0.5">
                            <Avatar>
                              <AvatarFallback className="bg-sidebar-accent text-xs font-semibold text-sidebar-accent-foreground">
                                {getInitials(patient.name) || 'P'}
                              </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0 space-y-1">
                              <Link
                                to={ROUTES.patientDetail(patient.id)}
                                className="block truncate font-medium text-foreground hover:text-primary hover:underline"
                              >
                                {patient.name}
                              </Link>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <Badge variant="outline" className="gap-1 font-normal">
                                  <MapPin className="size-3 text-muted-foreground" />
                                  {patient.branch || '—'}
                                </Badge>
                                <Badge variant="secondary" className="gap-1 font-normal">
                                  <Calendar className="size-3 text-muted-foreground" />
                                  {formatShortDate(patient.registerDate) ||
                                    patient.registerDate ||
                                    '—'}
                                </Badge>
                              </div>
                            </div>
                          </div>
                        </TableCell>

                        <TableCell className="text-sm text-foreground tabular-nums">
                          {patient.phone || '—'}
                        </TableCell>

                        <TableCell className="text-right">
                          {archived ? (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => lifecycle.requestRestore(patient)}
                            >
                              <ArchiveRestore className="size-3.5" />
                              Restaurar
                            </Button>
                          ) : (
                            <div className="inline-flex items-center justify-end gap-1">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                onClick={() => openEditDialog(patient)}
                                aria-label={`Editar a ${patient.name}`}
                              >
                                <SquarePen className="size-4 text-muted-foreground" />
                              </Button>

                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon-sm"
                                    aria-label={`Más acciones para ${patient.name}`}
                                  >
                                    <MoreHorizontal className="size-4 text-muted-foreground" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem asChild>
                                    <Link to={ROUTES.patientDetail(patient.id)}>
                                      <Eye className="size-4" />
                                      Ver ficha y medidas
                                    </Link>
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onSelect={() => setMeasurePatient(patient)}>
                                    <ClipboardPlus className="size-4" />
                                    Agregar medida
                                  </DropdownMenuItem>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem
                                    variant="destructive"
                                    disabled={lifecycle.isResolving}
                                    onSelect={() => {
                                      void lifecycle.requestDelete(patient)
                                    }}
                                  >
                                    <Trash2 className="size-4" />
                                    Eliminar…
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
              </TableBody>
            </Table>
          </div>

          {/* Paginador */}
          {query.data && total > 0 && (
            <div className="flex flex-col gap-3 border-t border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span>Filas por página</span>
                <Select
                  value={String(pageSize)}
                  onValueChange={(value) => {
                    setPageSize(Number(value))
                    setPage(1)
                  }}
                >
                  <SelectTrigger aria-label="Filas por página" className="h-8 w-20">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PAGE_SIZE_OPTIONS.map((size) => (
                      <SelectItem key={size} value={String(size)}>
                        {size}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center justify-between gap-3 sm:justify-end">
                <span className="text-xs text-muted-foreground tabular-nums">
                  Página {effectivePage} de {totalPages}
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    disabled={effectivePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    aria-label="Página anterior"
                  >
                    <ChevronLeft className="size-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    disabled={effectivePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    aria-label="Página siguiente"
                  >
                    <ChevronRight className="size-4" />
                  </Button>
                </div>
              </div>
            </div>
          )}
        </Card>
      )}

      {/* Diálogos declarativos */}
      <PatientFormDialog
        open={patientDialogOpen}
        onOpenChange={setPatientDialogOpen}
        patient={patientToEdit}
      />

      {measurePatient && (
        <MeasureFormDialog
          open={Boolean(measurePatient)}
          onOpenChange={(open) => {
            if (!open) setMeasurePatient(null)
          }}
          patient={measurePatient}
        />
      )}

      <PatientLifecycleDialog state={lifecycle.modalState} onClose={lifecycle.closeModal} />
    </div>
  )
}

export { SearchPatientPage as Component }
