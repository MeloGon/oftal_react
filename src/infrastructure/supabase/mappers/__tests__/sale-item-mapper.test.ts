import { describe, expect, it } from 'vitest'
import {
  AppException,
  getSaleItemDisplay,
  getSaleItemDisplayLines,
  getSalePaymentStatus,
} from '@/domain'
import { mapSaleItemRowToDomain } from '../sale-item.mapper'

describe('sale-item.mapper & sale helpers', () => {
  it('preserva id e id_montura bigint de 17+ dígitos como string y resuelve display de montura', () => {
    const item = mapSaleItemRowToDomain({
      id: '176374891234567890',
      venta_id: 'sale-1',
      folio_venta: 'V-001',
      fecha_ventas_actualizada: '2026-11-30',
      paciente_nombre: 'Ana Torres',
      id_oftalmico: null,
      descripcion: null,
      cantidad: null,
      precio: null,
      id_montura: '12345678901234567',
      montura: null,
      montura_marca: 'Ray-Ban',
      montura_modelo: 'RB5228',
      montura_color: 'Negro',
      montura_cantidad: '1',
      montura_precio: '450.50',
      montura_texto: 'Armazón clásico',
    })

    expect(item.id).toBe('176374891234567890')
    expect(item.mountId).toBe('12345678901234567')
    expect(item.mountPrice).toBe(450.5)

    const display = getSaleItemDisplay(item)
    expect(display).toEqual({
      label: 'Ray-Ban RB5228',
      sublabel: 'Color: Negro',
      quantity: '1',
      price: 450.5,
    })
  })

  it('mapea ítems de resina con especificaciones y calcula estados de pago', () => {
    const item = mapSaleItemRowToDomain({
      id: 43,
      venta_id: 'sale-1',
      id_oftalmico: '90071992547409977',
      descripcion: 'Monofocal AR',
      diseno: 'Esférico',
      linea: 'Premium',
      material: 'Policarbonato',
      tecnologia: 'BlueCut',
      cantidad: '2',
      precio: 280,
      id_montura: null,
    })

    expect(item.resinId).toBe('90071992547409977')

    expect(getSaleItemDisplay(item)).toEqual({
      label: 'Monofocal AR',
      sublabel: 'Esférico / Premium / Policarbonato / BlueCut',
      quantity: '2',
      price: 280,
    })

    expect(getSalePaymentStatus({ balanceDue: 0, paidAmount: 500 })).toBe('paid')
    expect(getSalePaymentStatus({ balanceDue: 500, paidAmount: 0 })).toBe('pending')
    expect(getSalePaymentStatus({ balanceDue: 200, paidAmount: 300 })).toBe('balance')
  })

  it('desdobla en 2 líneas una fila histórica que trae lente oftálmico y montura juntos', () => {
    const item = mapSaleItemRowToDomain({
      id: '240724134007466',
      venta_id: '240724133836466',
      id_oftalmico: '191106183347',
      descripcion: 'OFTALMICOS',
      diseno: 'PROGRESIVO',
      linea: null,
      material: 'RESINA',
      tecnologia: 'BLUE DEFENSE',
      serie: null,
      texto: 'PROGRESIVO POLYCARBONATYO BLUE DEFENSE SERIE',
      cantidad: '1',
      precio: 430,
      id_montura: '230506190103847',
      montura: null,
      montura_marca: 'MARIA CRISTINA',
      montura_modelo: 'MC083',
      montura_color: 'C1',
      montura_cantidad: '1',
      montura_precio: 140,
      montura_texto: 'MARIA CRISTINA MC083 C1',
    })

    const lines = getSaleItemDisplayLines(item)
    expect(lines).toEqual([
      {
        key: '240724134007466:lens',
        kind: 'lens',
        label: 'OFTALMICOS',
        sublabel: 'PROGRESIVO / RESINA / BLUE DEFENSE',
        quantity: '1',
        price: 430,
      },
      {
        key: '240724134007466:mount',
        kind: 'mount',
        label: 'MARIA CRISTINA MC083',
        sublabel: 'Color: C1',
        quantity: '1',
        price: 140,
      },
    ])
  })

  it('lanza AppException si el registro de venta_items es inválido', () => {
    expect(() => mapSaleItemRowToDomain({ id: null })).toThrow(AppException)
  })
})
