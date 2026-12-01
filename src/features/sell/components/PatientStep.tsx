import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { AlertCircle, Loader2, Search, UserPlus } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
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
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { getErrorMessage, type Review } from '@/domain'
import { formatShortDate } from '@/lib/format'
import { useAuthStore } from '@/stores/auth-store'
import { useSellStore } from '@/stores/sell-store'
import {
  useCreateQuickPatientMutation,
  useSellPatientReviewsQuery,
  useSellPatientsQuery,
} from '../queries'

const quickPatientSchema = z.object({
  name: z.string().trim().min(1, 'Escribe el nombre del paciente.'),
  phone: z
    .string()
    .trim()
    .refine((value) => /^\d{6,15}$/.test(value.replace(/[\s\-()+]/g, '')), {
      message: 'Escribe un teléfono válido (de 6 a 15 dígitos).',
    }),
})

type QuickPatientValues = z.infer<typeof quickPatientSchema>

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

export function CompactRxTable({
  review,
  title = 'Graduación',
}: {
  readonly review: Review
  readonly title?: string
}) {
  const clean = (v: string | null) => (v ?? '').trim() || '—'
  const dateLabel = formatShortDate(review.date) || review.date || ''

  return (
    <div className="space-y-2">
      <p className="text-xs font-medium text-muted-foreground">
        {title}
        {dateLabel ? ` · ${dateLabel}` : ''}
      </p>
      <div className="overflow-x-auto rounded-md border border-border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-14">Ojo</TableHead>
              <TableHead className="text-right">ESF</TableHead>
              <TableHead className="text-right">CIL</TableHead>
              <TableHead className="text-right">EJE</TableHead>
              <TableHead className="text-right">AV</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell className="font-semibold">OD</TableCell>
              <TableCell className="text-right font-mono text-xs">{clean(review.odEsf)}</TableCell>
              <TableCell className="text-right font-mono text-xs">{clean(review.odCil)}</TableCell>
              <TableCell className="text-right font-mono text-xs">{clean(review.odEje)}</TableCell>
              <TableCell className="text-right font-mono text-xs">{clean(review.odAv)}</TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="font-semibold">OI</TableCell>
              <TableCell className="text-right font-mono text-xs">{clean(review.oiEsf)}</TableCell>
              <TableCell className="text-right font-mono text-xs">{clean(review.oiCil)}</TableCell>
              <TableCell className="text-right font-mono text-xs">{clean(review.oiEje)}</TableCell>
              <TableCell className="text-right font-mono text-xs">{clean(review.oiAv)}</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    </div>
  )
}

export function PatientStep() {
  const patient = useSellStore((state) => state.patient)
  const selectPatient = useSellStore((state) => state.selectPatient)
  const defaultBranch = useAuthStore((state) => state.profile?.branchName ?? '')

  const [inputText, setInputText] = useState('')
  const [submittedQuery, setSubmittedQuery] = useState<string | null>(null)
  const [quickAddOpen, setQuickAddOpen] = useState(false)

  const patientsQuery = useSellPatientsQuery(submittedQuery ?? '', submittedQuery !== null)
  const reviewsQuery = useSellPatientReviewsQuery(patient?.id ?? null)
  const createQuickPatient = useCreateQuickPatientMutation()

  const latestReview = reviewsQuery.data?.[0] ?? null
  const results = patientsQuery.data?.items ?? []

  const quickForm = useForm<QuickPatientValues>({
    resolver: zodResolver(quickPatientSchema),
    defaultValues: { name: '', phone: '' },
  })

  const handleSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmittedQuery(inputText.trim())
  }

  const handleQuickCreate = async (values: QuickPatientValues) => {
    try {
      await createQuickPatient.mutateAsync({
        name: values.name,
        phone: values.phone,
        branch: defaultBranch || 'Matriz',
        birthDate: '',
      })
      const createdName = values.name.trim().toUpperCase()
      toast.success('Paciente creado', { description: createdName })
      setQuickAddOpen(false)
      quickForm.reset()
      setInputText(createdName)
      setSubmittedQuery(createdName)
    } catch (err) {
      quickForm.setError('root', { message: getErrorMessage(err) })
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {/* Buscador de pacientes */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">¿Para quién es la venta?</CardTitle>
          <CardDescription>
            Busca por nombre. Si es un paciente nuevo, agrégalo desde aquí.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="relative flex-1">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                aria-label="Nombre del paciente"
                placeholder="Nombre del paciente"
                value={inputText}
                onChange={(event) => setInputText(event.target.value)}
                className="pl-9"
              />
            </div>
            <Button type="submit">Buscar</Button>
          </form>

          {patientsQuery.isError && (
            <p role="alert" className="text-sm text-destructive">
              {getErrorMessage(patientsQuery.error)}
            </p>
          )}

          {patientsQuery.isFetching ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="flex items-center gap-3 p-2">
                  <Skeleton className="size-8 rounded-full" />
                  <Skeleton className="h-4 w-48" />
                </div>
              ))}
            </div>
          ) : submittedQuery === null ? (
            <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
              <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <Search className="size-5" />
              </div>
              <p className="text-sm font-medium text-foreground">Busca al paciente</p>
              <p className="text-xs text-muted-foreground">
                Escribe un nombre y presiona Buscar (o deja vacío para ver los recientes).
              </p>
            </div>
          ) : results.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 py-8 text-center">
              <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <Search className="size-5" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium text-foreground">Sin resultados</p>
                <p className="text-xs text-muted-foreground">
                  Revisa la ortografía o agrega al paciente nuevo.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  quickForm.reset({ name: inputText.trim(), phone: '' })
                  setQuickAddOpen(true)
                }}
              >
                <UserPlus className="size-4" />
                Agregar paciente nuevo
              </Button>
            </div>
          ) : (
            <ul className="divide-y divide-border rounded-md border border-border">
              {results.map((item) => {
                const isSelected = patient?.id === item.id
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => selectPatient(item)}
                      className={`flex w-full cursor-pointer items-center gap-3 px-3 py-2.5 text-left transition-colors ${
                        isSelected
                          ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                          : 'hover:bg-accent/50'
                      }`}
                    >
                      <Avatar size="sm">
                        <AvatarFallback className="bg-sidebar-accent text-[11px] font-semibold text-sidebar-accent-foreground">
                          {getInitials(item.name) || 'P'}
                        </AvatarFallback>
                      </Avatar>
                      <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
                        {item.name}
                      </span>
                      <span className="shrink-0 text-xs text-muted-foreground">{item.branch}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* Paciente seleccionado + graduación más reciente */}
      {patient ? (
        <Card className="border-2 border-primary">
          <CardHeader className="border-b border-border">
            <div className="flex items-center gap-3">
              <Avatar size="lg" className="size-12">
                <AvatarFallback className="bg-sidebar-accent text-sm font-semibold text-sidebar-accent-foreground">
                  {getInitials(patient.name) || 'P'}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <CardTitle className="truncate text-base">{patient.name}</CardTitle>
                <CardDescription className="truncate">
                  {[patient.branch, patient.phone].filter(Boolean).join(' · ') || 'Sin detalles'}
                </CardDescription>
              </div>
            </div>
          </CardHeader>

          <CardContent className="pt-4">
            {reviewsQuery.isPending ? (
              <Skeleton className="h-24 w-full" />
            ) : latestReview ? (
              <CompactRxTable review={latestReview} title="Graduación que se usará" />
            ) : (
              <p className="text-sm text-muted-foreground">
                Este paciente no tiene medidas registradas todavía.
              </p>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card className="hidden items-center justify-center border-dashed lg:flex">
          <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
            <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Search className="size-5" />
            </div>
            <p className="text-sm font-medium text-foreground">Elige un paciente</p>
            <p className="text-xs text-muted-foreground">
              Aparecerá aquí con su graduación más reciente.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Diálogo rápido para crear paciente */}
      <Dialog open={quickAddOpen} onOpenChange={setQuickAddOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Agregar paciente nuevo</DialogTitle>
            <DialogDescription>
              Registro rápido para continuar con la venta en {defaultBranch || 'tu sucursal'}.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={quickForm.handleSubmit(handleQuickCreate)}
            noValidate
            className="space-y-4"
          >
            {quickForm.formState.errors.root?.message && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <span>{quickForm.formState.errors.root.message}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="quick-patient-name">Apellidos y nombres *</Label>
              <Input
                id="quick-patient-name"
                disabled={quickForm.formState.isSubmitting}
                {...quickForm.register('name')}
              />
              {quickForm.formState.errors.name?.message && (
                <p role="alert" className="text-xs text-destructive">
                  {quickForm.formState.errors.name.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="quick-patient-phone">Teléfono *</Label>
              <Input
                id="quick-patient-phone"
                type="tel"
                disabled={quickForm.formState.isSubmitting}
                {...quickForm.register('phone')}
              />
              {quickForm.formState.errors.phone?.message && (
                <p role="alert" className="text-xs text-destructive">
                  {quickForm.formState.errors.phone.message}
                </p>
              )}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={quickForm.formState.isSubmitting}
                onClick={() => setQuickAddOpen(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={quickForm.formState.isSubmitting}>
                {quickForm.formState.isSubmitting ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    <span>Guardando…</span>
                  </>
                ) : (
                  'Guardar paciente'
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
