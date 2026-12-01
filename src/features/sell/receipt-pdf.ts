import type { CreateSaleLineInput, Sale } from '@/domain'
import { formatShortDate } from '@/lib/format'

export interface SaleReceiptSnapshot {
  readonly sale: Sale
  readonly items: readonly CreateSaleLineInput[]
}

function formatReceiptMoney(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0
  return `S/ ${safe.toFixed(2)}`
}

function getLineDescription(line: CreateSaleLineInput): string {
  if (line.kind === 'mount') {
    const parts = [line.brand, line.model].filter((part) => part.trim().length > 0).join(' ')
    return parts || line.text || 'Montura'
  }
  if (line.description?.trim()) return line.description.trim()
  if (line.text?.trim()) return line.text.trim()
  const specs = [line.design, line.line, line.material, line.technology]
    .filter((s): s is string => Boolean(s?.trim()))
    .join(' / ')
  return specs || 'Lente'
}

function getLineSubline(line: CreateSaleLineInput): string | null {
  if (line.kind === 'mount') {
    return line.color.trim() ? `Color: ${line.color.trim()}` : null
  }
  const specs = [line.design, line.line, line.material, line.technology]
    .filter((s): s is string => Boolean(s?.trim()))
    .join(' / ')
  if (specs && (line.description?.trim() || line.text?.trim())) {
    return specs
  }
  return null
}

/**
 * Genera y descarga el recibo térmico monocromático de 80 mm (≈ `ReceiptPdfService` en Flutter).
 * Usa importación dinámica `await import('jspdf')` para no sumar `jspdf` al bundle hasta que
 * el usuario haga clic en "Imprimir recibo".
 */
export async function downloadSaleReceiptPdf({ sale, items }: SaleReceiptSnapshot): Promise<void> {
  const { jsPDF } = await import('jspdf')

  const widthMm = 80
  const marginX = 5
  const contentW = widthMm - marginX * 2
  // Altura estimada dinámica según cantidad de ítems + margen cómodo.
  const estimatedHeightMm = Math.max(145, 118 + items.length * 11)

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
  for (const line of items) {
    const desc = getLineDescription(line)
    const subline = getLineSubline(line)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7.5)
    doc.text('1', marginX, y)
    const wrapped = doc.splitTextToSize(desc, contentW - 26) as string[]
    doc.text(wrapped, marginX + 9, y)
    doc.text(formatReceiptMoney(line.price), widthMm - marginX, y, { align: 'right' })
    y += Math.max(4, wrapped.length * 3.4)

    if (subline) {
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(6.5)
      doc.text(subline.slice(0, 44), marginX + 9, y)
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
