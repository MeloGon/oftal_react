import { describe, expect, it } from 'vitest'
import { ROUTES } from '@/app/routes'
import {
  DASHBOARD_NAV,
  getPageMeta,
  getVisibleNavSections,
  isNavItemActive,
} from '@/layouts/dashboard-nav'

describe('dashboard-nav', () => {
  it('filtra secciones e ítems según la jerarquía de roles', () => {
    const vendorSections = getVisibleNavSections('vendedor')
    expect(vendorSections.map((s) => s.title)).toEqual(['Menú'])
    expect(vendorSections[0]?.items.map((i) => i.path)).toEqual([
      ROUTES.dashboard,
      ROUTES.searchPatient,
      ROUTES.sell,
      ROUTES.salesHistory,
      ROUTES.expenses,
      ROUTES.appearance,
    ])

    const supervisorSections = getVisibleNavSections('supervisor')
    expect(supervisorSections.map((s) => s.title)).toEqual(['Menú', 'Reportes', 'Administración'])
    expect(supervisorSections[1]?.items.map((i) => i.path)).toEqual([ROUTES.paymentsReport])
    expect(supervisorSections[2]?.items.map((i) => i.path)).toEqual([ROUTES.features])

    const adminSections = getVisibleNavSections('admin')
    expect(adminSections.map((s) => s.title)).toEqual([
      'Menú',
      'Inventario',
      'Reportes',
      'Administración',
    ])

    const megadminSections = getVisibleNavSections('megadmin')
    expect(megadminSections.map((s) => s.title)).toEqual([
      'Menú',
      'Inventario',
      'Reportes',
      'Administración',
      'Súper administración',
    ])

    expect(getVisibleNavSections(null)).toEqual([])
  })

  it('marca activo con coincidencia exacta en Dashboard y por prefijo en subrutas', () => {
    const dashboardItem = DASHBOARD_NAV[0]?.items[0]
    const searchPatientItem = DASHBOARD_NAV[0]?.items[1]
    if (!dashboardItem || !searchPatientItem) {
      throw new Error('Se esperaban ítems base en DASHBOARD_NAV')
    }

    expect(isNavItemActive(dashboardItem, ROUTES.dashboard)).toBe(true)
    expect(isNavItemActive(dashboardItem, ROUTES.expenses)).toBe(false)

    expect(isNavItemActive(searchPatientItem, ROUTES.searchPatient)).toBe(true)
    expect(isNavItemActive(searchPatientItem, ROUTES.patientDetail('123'))).toBe(true)
    expect(isNavItemActive(searchPatientItem, '/dashboard/search-patients')).toBe(false)
  })

  it('devuelve título y descripción correctos para rutas estáticas y dinámicas', () => {
    expect(getPageMeta(ROUTES.sell)).toEqual({
      title: 'Nueva venta',
      description: 'Registra una venta en 3 pasos.',
    })
    expect(getPageMeta(ROUTES.patientDetail('999'))).toEqual({
      title: 'Paciente',
      description: 'Ficha del paciente: revisiones, ventas y pagos.',
    })
    expect(getPageMeta(ROUTES.sellerSales('Ana'))).toEqual({
      title: 'Ventas por vendedor',
      description: 'Ventas de un vendedor en el mes elegido.',
    })
    expect(getPageMeta('/dashboard/desconocida')).toEqual({
      title: 'Dashboard',
      description: 'Resumen de tu sucursal.',
    })
  })
})
