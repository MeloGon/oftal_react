import { useState } from 'react'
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { SellerAggregate } from '@/domain'
import { formatCurrency } from '@/lib/format'

interface CommissionsDialogProps {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly sellers: readonly SellerAggregate[]
}

/** Simulador interactivo de comisiones por vendedor (≈ `_Commissions` en `oftal_web`). */
export function CommissionsDialog({ open, onOpenChange, sellers }: CommissionsDialogProps) {
  const [percentageInput, setPercentageInput] = useState('')

  const handleOpenChange = (next: boolean) => {
    if (!next) {
      setPercentageInput('')
    }
    onOpenChange(next)
  }

  const parsedPct = Number(percentageInput)
  const validPct = percentageInput.trim().length > 0 && Number.isFinite(parsedPct) && parsedPct > 0
  const calcCommission = (total: number): number | null =>
    validPct ? (total * parsedPct) / 100 : null

  const grandTotal = sellers.reduce((acc, s) => acc + (calcCommission(s.total) ?? 0), 0)

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Cálculo de comisiones</DialogTitle>
          <DialogDescription>
            Un porcentaje sobre el total vendido del período, solo para simular.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="commissions-pct">Porcentaje (%)</Label>
            <Input
              id="commissions-pct"
              type="number"
              inputMode="decimal"
              step="0.1"
              min="0"
              placeholder="Ej. 1.2"
              value={percentageInput}
              onChange={(event) => setPercentageInput(event.target.value)}
            />
          </div>

          <div className="overflow-hidden rounded-md border border-border">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50 hover:bg-muted/50">
                  <TableHead>Vendedor</TableHead>
                  <TableHead className="text-right">Total vendido</TableHead>
                  <TableHead className="text-right">Comisión</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sellers.map((seller) => {
                  const commission = calcCommission(seller.total)
                  return (
                    <TableRow key={seller.name}>
                      <TableCell className="font-medium text-foreground">{seller.name}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatCurrency(seller.total)}
                      </TableCell>
                      <TableCell className="text-right font-semibold tabular-nums">
                        {commission === null ? '—' : formatCurrency(commission)}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>

          <div className="flex items-center justify-between rounded-md border border-success/30 bg-success/15 px-3.5 py-2.5 text-sm text-success">
            <span className="font-medium">Total de comisiones</span>
            <span className="font-bold tabular-nums">{formatCurrency(grandTotal)}</span>
          </div>
        </div>

        <DialogFooter>
          <Button type="button" onClick={() => handleOpenChange(false)}>
            Cerrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
