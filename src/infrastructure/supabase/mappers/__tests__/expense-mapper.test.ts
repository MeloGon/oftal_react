import { describe, expect, it } from 'vitest'
import { AppException, DEFAULT_EXPENSE_CATEGORY_COLOR } from '@/domain'
import { mapExpenseCategoryRowToDomain, mapExpenseRowToDomain } from '../expense.mapper'

describe('expense.mapper', () => {
  it('mapea un egreso con categoría embebida como objeto o arreglo y coerción segura de monto', () => {
    const expense = mapExpenseRowToDomain({
      id: 'exp-uuid-1',
      fecha: '2026-12-03',
      categoria_id: 4,
      descripcion: 'Pago de luz',
      monto: '185.50',
      metodo_pago: 'transferencia',
      comprobante: 'F001-123',
      sucursal: 'Matriz',
      registrado_por: 'Ana',
      notas: 'Recibo mensual',
      created_at: '2026-12-03T12:00:00Z',
      categorias_egresos: { nombre: 'Servicios', color: '#10B981' },
    })

    expect(expense).toMatchObject({
      id: 'exp-uuid-1',
      date: '2026-12-03',
      categoryId: 4,
      categoryName: 'Servicios',
      categoryColor: '#10B981',
      description: 'Pago de luz',
      amount: 185.5,
      paymentMethod: 'transferencia',
      receipt: 'F001-123',
      branchName: 'Matriz',
      registeredBy: 'Ana',
      notes: 'Recibo mensual',
    })

    const expenseWithArrayJoin = mapExpenseRowToDomain({
      id: 'exp-uuid-2',
      fecha: '2026-12-03',
      descripcion: 'Movilidad',
      monto: 25,
      categorias_egresos: [{ nombre: 'Transporte', color: 'color-invalido' }],
    })

    expect(expenseWithArrayJoin.categoryName).toBe('Transporte')
    expect(expenseWithArrayJoin.categoryColor).toBe(DEFAULT_EXPENSE_CATEGORY_COLOR)
  })

  it('mapea categorías y lanza AppException cuando faltan datos obligatorios', () => {
    const category = mapExpenseCategoryRowToDomain({
      id: 3,
      nombre: 'Alquiler',
      color: '#EF4444',
    })
    expect(category).toEqual({ id: 3, name: 'Alquiler', color: '#EF4444' })

    expect(() => mapExpenseRowToDomain({ id: '' })).toThrow(AppException)
    expect(() => mapExpenseCategoryRowToDomain({ id: 'abc' })).toThrow(AppException)
  })
})
