import { MapPin, SquarePen, Trash2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { Review } from '@/domain'
import { formatShortDate } from '@/lib/format'

interface ReviewCardProps {
  readonly review: Review
  readonly onEdit: (review: Review) => void
  readonly onDelete: (review: Review) => void
}

function clean(value: string | null | undefined): string {
  return (value ?? '').trim()
}

function hasAny(values: readonly (string | null | undefined)[]): boolean {
  return values.some((value) => clean(value).length > 0)
}

interface MiniTableRow {
  readonly label: string
  readonly od: string | null
  readonly oi: string | null
}

function MiniEyeTable({
  title,
  rows,
}: {
  readonly title: string
  readonly rows: readonly MiniTableRow[]
}) {
  const visibleRows = rows.filter((row) => hasAny([row.od, row.oi]))
  if (visibleRows.length === 0) return null

  return (
    <div className="space-y-1.5">
      <p className="text-xs font-medium text-muted-foreground">{title}</p>
      <div className="overflow-x-auto rounded-md border border-border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-28" />
              <TableHead>OD</TableHead>
              <TableHead>OI</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visibleRows.map((row) => (
              <TableRow key={row.label}>
                <TableCell className="font-medium">{row.label}</TableCell>
                <TableCell className="font-mono text-xs">{clean(row.od) || '—'}</TableCell>
                <TableCell className="font-mono text-xs">{clean(row.oi) || '—'}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}

function KeyValueLine({ label, value }: { readonly label: string; readonly value: string | null }) {
  const text = clean(value)
  if (!text) return null
  return (
    <p className="text-sm text-muted-foreground">
      <span className="font-medium text-foreground">{label}: </span>
      {text}
    </p>
  )
}

// Tarjeta de una revisión/receta optométrica (≈ `_ReviewBody` + `RxView` en `patient_detail_view.dart`).
export function ReviewCard({ review, onEdit, onDelete }: ReviewCardProps) {
  const hasRx = hasAny([
    review.odEsf,
    review.oiEsf,
    review.odCil,
    review.oiCil,
    review.odEje,
    review.oiEje,
    review.odAv,
    review.oiAv,
  ])

  const hasLc = hasAny([review.odCbLc, review.oiCbLc, review.odDiamLc, review.oiDiamLc])
  const hasAvSinRx = hasAny([
    review.avSinRxOdLejos,
    review.avSinRxOiLejos,
    review.cvOdLejos,
    review.cvOiLejos,
    review.avSinRxOdCerca,
    review.avSinRxOiCerca,
  ])
  const hasAvConRx = hasAny([review.avConRxOdCerca, review.avConRxOiCerca])

  const dateLabel = formatShortDate(review.date) || clean(review.date) || '—'

  return (
    <Card className="gap-0 overflow-hidden py-0">
      <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-border bg-muted/40 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium text-foreground tabular-nums">{dateLabel}</span>
          {clean(review.branchName) && (
            <Badge variant="outline" className="gap-1">
              <MapPin className="size-3" />
              {clean(review.branchName)}
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => onEdit(review)}
            aria-label={`Editar medida del ${dateLabel}`}
          >
            <SquarePen className="size-4 text-muted-foreground" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => onDelete(review)}
            aria-label={`Eliminar medida del ${dateLabel}`}
            className="hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 className="size-4 text-muted-foreground" />
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 p-4">
        <div className="space-y-1">
          <KeyValueLine label="Motivo" value={review.reasonConsult} />
          <KeyValueLine label="Historia clínica" value={review.clinicHistory} />
          <KeyValueLine label="Tipo de graduación" value={review.graduationType} />
        </div>

        {hasRx && (
          <div className="overflow-x-auto rounded-md border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-16">Ojo</TableHead>
                  <TableHead className="text-right">ESF</TableHead>
                  <TableHead className="text-right">CIL</TableHead>
                  <TableHead className="text-right">EJE</TableHead>
                  <TableHead className="text-right">AV</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell className="font-semibold">OD</TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums">
                    {clean(review.odEsf) || '—'}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums">
                    {clean(review.odCil) || '—'}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums">
                    {clean(review.odEje) || '—'}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums">
                    {clean(review.odAv) || '—'}
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-semibold">OI</TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums">
                    {clean(review.oiEsf) || '—'}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums">
                    {clean(review.oiCil) || '—'}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums">
                    {clean(review.oiEje) || '—'}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums">
                    {clean(review.oiAv) || '—'}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        )}

        {(hasLc || hasAvSinRx || hasAvConRx) && (
          <div className="grid gap-4 md:grid-cols-2">
            {hasLc && (
              <MiniEyeTable
                title="Lentes de contacto"
                rows={[
                  { label: 'CB LC', od: review.odCbLc, oi: review.oiCbLc },
                  { label: 'DIAM LC', od: review.odDiamLc, oi: review.oiDiamLc },
                ]}
              />
            )}
            {hasAvSinRx && (
              <MiniEyeTable
                title="AV sin RX"
                rows={[
                  { label: 'Lejos', od: review.avSinRxOdLejos, oi: review.avSinRxOiLejos },
                  { label: 'CV lejos', od: review.cvOdLejos, oi: review.cvOiLejos },
                  { label: 'Cerca', od: review.avSinRxOdCerca, oi: review.avSinRxOiCerca },
                ]}
              />
            )}
            {hasAvConRx && (
              <MiniEyeTable
                title="AV con RX"
                rows={[{ label: 'Cerca', od: review.avConRxOdCerca, oi: review.avConRxOiCerca }]}
              />
            )}
          </div>
        )}

        {hasAny([review.add, review.dip]) && (
          <div className="flex flex-wrap gap-x-6 gap-y-1">
            <KeyValueLine label="ADD" value={review.add} />
            <KeyValueLine label="DIP" value={review.dip} />
          </div>
        )}

        <KeyValueLine label="Diagnóstico optométrico" value={review.optometricDiagnosis} />

        {clean(review.observations) && (
          <div className="rounded-md bg-muted/50 p-3">
            <p className="text-xs font-medium text-muted-foreground">Observaciones</p>
            <p className="mt-0.5 text-sm text-foreground">{clean(review.observations)}</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
