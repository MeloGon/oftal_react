import { describe, expect, it } from 'vitest'
import { isAppException } from '@/domain'
import { mapDashboardActivityToDomain, mapDashboardSummaryToDomain } from '../dashboard.mapper'

describe('infrastructure/supabase/mappers/dashboard.mapper', () => {
  it('mapea un resumen completo de admin preservando ids como texto y convirtiendo numéricos', () => {
    const summary = mapDashboardSummaryToDomain({
      scope: 'all',
      branch: null,
      today: '2026-11-30',
      period: 'week',
      kpis: {
        my_sales: {
          total: '1500.50',
          previous_total: 1000,
          count: 4,
          series: [{ total: 200 }, { total: 500 }, { total: 800.5 }],
        },
        income: {
          total: 2400,
          previous_total: 2000,
          // `dashboard_summary` no envía `count` en `kpis.income`; debe defaulting a 0.
          series: [{ total: 1000 }, { total: 1400 }],
        },
        receivable: 350.25,
        patients: 128,
      },
      collections: {
        total: 350.25,
        count: 2,
        buckets: [{ key: 'recent', count: 2, total: 350.25 }],
        top: [
          {
            id: '90071992547409931',
            folio: 'V-000901',
            branch: 'Matriz',
            date: '2026-11-29',
            patient: 'Carlos Ruiz',
            patient_id: '90071992547409999',
            seller: 'Ana',
            total: 500,
            discount: 0,
            total_with_discount: 500,
            account: 149.75,
            rest: 350.25,
            age_days: 1,
          },
        ],
      },
      low_stock: {
        count: 1,
        out_count: 2,
        items: [
          {
            id: '12345678901234567',
            brand: 'OAKLEY',
            model: 'MOD-014',
            color: 'Negro',
            description: '',
            code: 'OK-14',
            branch: 'Matriz',
            stock: 1,
          },
        ],
      },
      top_products: {
        brands: [{ name: 'OAKLEY', total: 900, units: 3 }],
        models: [{ name: 'OAKLEY MOD-014', total: 600, units: 2 }],
      },
      seller_ranking: [{ name: 'Ana', total: 1500.5, count: 4 }],
      sales_by_day: [{ date: '2026-11-30', count: 2, total: 800.5 }],
      payment_methods: [{ method: 'yape', total: 1200 }],
      expenses_month: [{ category: 'Alquiler', total: 800, color: '#1f6fe5' }],
      recent_sales: [
        {
          id: '90071992547409931',
          folio: 'V-000901',
          fecha: '2026-11-30',
          patient: 'Carlos Ruiz',
          seller: 'Ana',
          total: 500,
          rest: 350.25,
        },
      ],
    })

    expect(summary.scope).toBe('all')
    expect(summary.period).toBe('week')
    expect(summary.mySales.total).toBe(1500.5)
    expect(summary.income?.total).toBe(2400)
    expect(summary.topDebts[0]?.sale.id).toBe('90071992547409931')
    expect(summary.topDebts[0]?.sale.patientId).toBe('90071992547409999')
    expect(summary.lowStock[0]?.id).toBe('12345678901234567')
    expect(summary.sellerRanking?.[0]?.label).toBe('Ana')
    expect(summary.expensesMonth?.[0]?.color).toBe('#1f6fe5')
  })

  it('mantiene como null las secciones restringidas para roles menores', () => {
    const summary = mapDashboardSummaryToDomain({
      scope: 'mine',
      branch: 'Matriz',
      today: '2026-11-30',
      period: 'today',
      kpis: {
        my_sales: { total: 400, previous_total: 0, count: 1, series: [] },
        income: null,
        receivable: 0,
        patients: 12,
      },
      seller_ranking: null,
      payment_methods: null,
      expenses_month: null,
    })

    expect(summary.income).toBeNull()
    expect(summary.sellerRanking).toBeNull()
    expect(summary.paymentMethods).toBeNull()
    expect(summary.expensesMonth).toBeNull()
  })

  it('mapea dashboard_activity y lanza AppException(validation) ante payload inválido', () => {
    const activity = mapDashboardActivityToDomain([
      {
        action: 'create_sale',
        entity_id: 901,
        user_email: 'ana@optinova.pe',
        detail: { folio: 'V-000901', vendedor: 'Ana' },
        created_at: '2026-11-30T15:00:00Z',
      },
    ])

    expect(activity).toHaveLength(1)
    expect(activity[0]?.entityId).toBe('901')
    expect(activity[0]?.createdAt).toBeInstanceOf(Date)

    try {
      mapDashboardSummaryToDomain({ invalid: true })
      expect.fail('Debió lanzar AppException')
    } catch (error) {
      expect(isAppException(error)).toBe(true)
      if (isAppException(error)) {
        expect(error.kind).toBe('validation')
      }
    }
  })
})
