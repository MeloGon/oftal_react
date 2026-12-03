import { describe, expect, it } from 'vitest'
import {
  mapPaymentsReportToDomain,
  mapSalesBySellerDetailToDomain,
  mapSalesBySellerSummaryToDomain,
} from '../reports.mapper'

describe('reports.mapper', () => {
  it('mapea payments_report preservando IDs grandes como string y separando pagos/egresos', () => {
    const report = mapPaymentsReportToDomain({
      payments: [
        {
          id: '176374891234567890',
          sale_id: 'sale-1',
          amount: '350.50',
          date: '2026-12-03',
          payment_method: 'yape',
          type: 'nueva_venta',
          patient_name: 'María López',
          folio: 'F-1001',
          branch: 'Matriz',
          sale_total: '500',
          sale_rest: '149.50',
        },
      ],
      expenses: [
        {
          id: 'exp-1',
          date: '2026-12-03',
          category_id: 2,
          category_name: 'Servicios',
          category_color: '#10B981',
          description: 'Luz',
          amount: '120',
          payment_method: 'efectivo',
          branch: 'Matriz',
        },
      ],
    })

    expect(report.payments[0]).toMatchObject({
      id: '176374891234567890',
      saleId: 'sale-1',
      amount: 350.5,
      paymentType: 'nueva_venta',
      balanceDue: 149.5,
    })
    expect(report.expenses[0]).toMatchObject({
      id: 'exp-1',
      categoryName: 'Servicios',
      categoryColor: '#10B981',
      amount: 120,
    })
  })

  it('mapea sales_by_seller_summary y sales_by_seller_detail', () => {
    const summary = mapSalesBySellerSummaryToDomain({
      sellers: [
        { name: 'Mitzi', sales_count: 14, total: '4200.50', account: '3800', rest: '400.50' },
      ],
    })
    expect(summary).toEqual([
      { name: 'Mitzi', salesCount: 14, total: 4200.5, paidAmount: 3800, balanceDue: 400.5 },
    ])

    const detail = mapSalesBySellerDetailToDomain({
      sales: [
        {
          id: 'sale-99',
          folio: 'F-999',
          branch: 'Matriz',
          date: '2026-12-02',
          patient_name: 'Juan Pérez',
          patient_id: '90071992547409931',
          seller_name: 'Mitzi',
          total: 500,
          discount: 50,
          total_with_discount: 450,
          account: 300,
          rest: 150,
        },
      ],
      total_count: 1,
      total: 450,
      account: 300,
      rest: 150,
    })

    expect(detail.totalCount).toBe(1)
    expect(detail.sales[0]?.patientId).toBe('90071992547409931')
    expect(detail.sales[0]?.totalWithDiscount).toBe(450)
  })
})
