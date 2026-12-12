import {
  getSaleItemDisplayLines,
  type CreateSaleLineInput,
  type Sale,
  type SaleItem,
} from '@/domain'
import { formatShortDate } from './format'

export interface SaleReceiptSnapshot {
  readonly sale: Sale
  readonly items: readonly CreateSaleLineInput[]
}

export interface SaleDetailsReceiptSnapshot {
  readonly sale: Sale
  readonly items: readonly SaleItem[]
}

interface NormalizedReceiptLine {
  readonly quantity: string
  readonly description: string
  readonly subline: string | null
  readonly price: number
}

function formatReceiptMoney(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0
  return `S/ ${safe.toFixed(2)}`
}

function normalizeCreateLine(line: CreateSaleLineInput): NormalizedReceiptLine {
  if (line.kind === 'mount') {
    const parts = [line.brand, line.model].filter((part) => part.trim().length > 0).join(' ')
    return {
      quantity: '1',
      description: parts || line.text || 'Montura',
      subline: line.color.trim() ? `Color: ${line.color.trim()}` : null,
      price: line.price,
    }
  }

  const specs = [line.design, line.line, line.material, line.technology]
    .filter((s): s is string => Boolean(s?.trim()))
    .join(' / ')
  const description = line.description?.trim() || line.text?.trim() || specs || 'Lente'
  const subline = specs && (line.description?.trim() || line.text?.trim()) ? specs : null

  return {
    quantity: '1',
    description,
    subline,
    price: line.price,
  }
}

function normalizeSaleItem(item: SaleItem): NormalizedReceiptLine[] {
  return getSaleItemDisplayLines(item).map((display) => ({
    quantity: display.quantity,
    description: display.label,
    subline: display.sublabel,
    price: display.price,
  }))
}

async function generateThermalReceiptPdf(
  sale: Sale,
  lines: readonly NormalizedReceiptLine[],
): Promise<void> {
  // Importación dinámica (`lazy`): `jspdf` pesa ~0 KB en el bundle inicial y se baja solo al imprimir.
  const { jsPDF } = await import('jspdf')

  const widthMm = 80
  const marginX = 5
  const contentW = widthMm - marginX * 2
  const estimatedHeightMm = Math.max(145, 118 + lines.length * 11)

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [widthMm, estimatedHeightMm],
  })

  let y = 8
  const centerX = widthMm / 2

  const drawRule = (thickness = 0.25) => {
    doc.setLineWidth(thickness)
    doc.line(marginX, y, widthMm - marginX, y)
    y += 2.5
  }

  const drawDoubleRule = () => {
    doc.setLineWidth(0.3)
    doc.line(marginX, y, widthMm - marginX, y)
    y += 1.1
    doc.line(marginX, y, widthMm - marginX, y)
    y += 3
  }

  // 1. Cabecera clínica
  const branchName = (sale.branch.trim() || 'OPTINOVA').toUpperCase()
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(12)
  doc.text(branchName, centerX, y, { align: 'center' })
  y += 4.5

  doc.setFontSize(8)
  doc.text('CENTRO ÓPTICO', centerX, y, { align: 'center' })
  y += 4

  // 2. Franja de recibo / folio
  drawDoubleRule()
  doc.setFontSize(8.5)
  doc.text('RECIBO DE VENTA', marginX, y)
  doc.text(`FOLIO: #${sale.folio || '—'}`, widthMm - marginX, y, { align: 'right' })
  y += 2.5
  drawDoubleRule()

  // 3. Fecha y vendedor
  const dateText = formatShortDate(sale.updatedDate || sale.dateLabel) || sale.dateLabel || '—'
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7.5)
  doc.text(`Fecha: ${dateText}`, marginX, y)
  doc.text(`Atención: ${sale.authorName || '—'}`, widthMm - marginX, y, { align: 'right' })
  y += 4

  // 4. Recuadro de paciente
  doc.setLineWidth(0.3)
  doc.roundedRect(marginX, y, contentW, 10, 1.2, 1.2)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(6.5)
  doc.text('PACIENTE:', marginX + 2, y + 3.5)
  doc.setFontSize(8.5)
  doc.text((sale.patientName || '—').toUpperCase().slice(0, 38), marginX + 2, y + 7.8)
  y += 13

  // 5. Cabecera de productos
  drawRule(0.35)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(7)
  doc.text('CANT', marginX, y)
  doc.text('DESCRIPCIÓN', marginX + 9, y)
  doc.text('TOTAL', widthMm - marginX, y, { align: 'right' })
  y += 2
  drawRule(0.35)

  // 6. Ítems
  for (const line of lines) {
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7.5)
    doc.text(line.quantity, marginX, y)
    const wrapped = doc.splitTextToSize(line.description, contentW - 26) as string[]
    doc.text(wrapped, marginX + 9, y)
    doc.text(formatReceiptMoney(line.price), widthMm - marginX, y, { align: 'right' })
    y += Math.max(4, wrapped.length * 3.4)

    if (line.subline) {
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(6.5)
      doc.text(line.subline.slice(0, 44), marginX + 9, y)
      y += 3.2
    }
    y += 1
  }

  drawRule(0.35)

  // 7. Subtotal y descuento (si aplica)
  if (sale.discount > 0) {
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7.5)
    doc.text('Subtotal:', marginX, y)
    doc.text(formatReceiptMoney(sale.total), widthMm - marginX, y, { align: 'right' })
    y += 3.8
    doc.setFont('helvetica', 'bold')
    doc.text('Descuento:', marginX, y)
    doc.text(`-${formatReceiptMoney(sale.discount)}`, widthMm - marginX, y, { align: 'right' })
    y += 4.5
  }

  // 8. Cajas financieras (Total / A cuenta / Saldo)
  const boxW = (contentW - 4) / 3
  const boxes = [
    { title: 'TOTAL VENTA', value: formatReceiptMoney(sale.totalWithDiscount), thick: 0.3 },
    { title: 'A CUENTA', value: formatReceiptMoney(sale.paidAmount), thick: 0.3 },
    { title: 'SALDO RESTA', value: formatReceiptMoney(sale.balanceDue), thick: 0.5 },
  ] as const

  boxes.forEach((box, idx) => {
    const bx = marginX + idx * (boxW + 2)
    doc.setLineWidth(box.thick)
    doc.roundedRect(bx, y, boxW, 11, 1, 1)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(6)
    doc.text(box.title, bx + boxW / 2, y + 3.8, { align: 'center' })
    doc.setFontSize(8)
    doc.text(box.value, bx + boxW / 2, y + 8.5, { align: 'center' })
  })
  y += 14.5

  // 9. Estado de pago
  drawRule(0.4)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8)
  const statusBanner =
    sale.balanceDue > 0
      ? `*** SALDO PENDIENTE: ${formatReceiptMoney(sale.balanceDue)} ***`
      : '*** TOTALMENTE CANCELADO ***'
  doc.text(statusBanner, centerX, y, { align: 'center' })
  y += 2.5
  drawRule(0.4)

  // 10. Aviso de retiro + folio + pie
  doc.setFont('helvetica', 'italic')
  doc.setFontSize(6.5)
  const notice = doc.splitTextToSize(
    'IMPORTANTE: Presentar este recibo original para el retiro de sus lentes.',
    contentW,
  ) as string[]
  doc.text(notice, centerX, y + 1, { align: 'center' })
  y += notice.length * 3.2 + 4

  if (sale.folio) {
    doc.setFont('courier', 'bold')
    doc.setFontSize(8)
    doc.text(`* ${sale.folio} *`, centerX, y, { align: 'center' })
    y += 5
  }

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8)
  doc.text('¡Gracias por su preferencia!', centerX, y, { align: 'center' })
  y += 3.8
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(6.5)
  doc.text(dateText, centerX, y, { align: 'center' })

  doc.save(`recibo_${sale.folio || 'venta'}.pdf`)
}

/** Genera recibo PDF desde el carrito recién creado en Nueva venta. */
export async function downloadSaleReceiptPdf({ sale, items }: SaleReceiptSnapshot): Promise<void> {
  await generateThermalReceiptPdf(sale, items.map(normalizeCreateLine))
}

/** Genera recibo PDF desde los ítems guardados en `venta_items` (Historial de ventas). */
export async function downloadSaleDetailsReceiptPdf({
  sale,
  items,
}: SaleDetailsReceiptSnapshot): Promise<void> {
  await generateThermalReceiptPdf(sale, items.flatMap(normalizeSaleItem))
}
