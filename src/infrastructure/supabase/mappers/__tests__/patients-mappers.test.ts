import { describe, expect, it } from 'vitest'
import { mapPaymentRowToDomain } from '../payment.mapper'
import { mapReviewRowToDomain } from '../review.mapper'
import { mapSaleRowToDomain } from '../sale.mapper'

describe('mappers de revisiones, ventas y pagos del paciente', () => {
  it('mapea Review preservando id y paciente_id bigint como string', () => {
    const review = mapReviewRowToDomain({
      id: '90071992547409931',
      paciente_id: '90071992547409999',
      paciente_nombre: 'MARÍA LÓPEZ',
      sucursal: 'Matriz',
      fecha: '2026-11-30',
      motivo_consulta: 'Control anual',
      od_esf: '-1.25',
      od_cil: '-0.50',
      od_eje: '180°',
      od_av: '20/20',
      adicion: '+2.00',
      dip: '62',
    })

    expect(review.id).toBe('90071992547409931')
    expect(review.patientId).toBe('90071992547409999')
    expect(review.odEsf).toBe('-1.25')
    expect(review.add).toBe('+2.00')
  })

  it('mapea Sale preservando paciente_id como texto y valores numéricos', () => {
    const sale = mapSaleRowToDomain({
      id: '501',
      folio: 'V-000501',
      sucursal: 'Matriz',
      fecha_actualizada: '2026-11-30',
      paciente_nombre: 'MARÍA LÓPEZ',
      paciente_id: '90071992547409999',
      autor_nombre: 'Ana',
      total: '650.00',
      descuento: 50,
      total_con_descuento: 600,
      a_cuenta: 200,
      resta: 400,
    })

    expect(sale.patientId).toBe('90071992547409999')
    expect(sale.totalWithDiscount).toBe(600)
    expect(sale.balanceDue).toBe(400)
  })

  it('mapea Payment soportando perfiles(nombre) como objeto o arreglo', () => {
    const paymentObj = mapPaymentRowToDomain({
      id: 10,
      id_remision: '501',
      monto: 200,
      fecha_pago: '2026-11-30',
      metodo_pago: 'yape',
      tipo_pago: 'nueva_venta',
      perfiles: { nombre: 'Ana Pérez' },
    })
    const paymentArr = mapPaymentRowToDomain({
      id: 11,
      id_remision: '501',
      monto: '150.50',
      fecha_pago: '2026-12-01',
      metodo_pago: 'efectivo',
      tipo_pago: 'abono_saldo',
      perfiles: [{ nombre: 'Luis Gómez' }],
    })

    expect(paymentObj.paymentType).toBe('nueva_venta')
    expect(paymentObj.registeredByName).toBe('Ana Pérez')
    expect(paymentArr.amount).toBe(150.5)
    expect(paymentArr.registeredByName).toBe('Luis Gómez')
  })
})
