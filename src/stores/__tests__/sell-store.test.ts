import { beforeEach, describe, expect, it } from 'vitest'
import type { Mount, Resin } from '@/domain'
import {
  getBalanceDue,
  getCartSubtotal,
  getMountCountInCart,
  getTotalWithDiscount,
  useSellStore,
} from '@/stores/sell-store'

const sampleMount: Mount = {
  id: '12345678901234567',
  brand: 'OAKLEY',
  model: 'MOD-14',
  color: 'Negro',
  description: 'Armazón deportivo',
  price: 350,
  branchName: 'Matriz',
  barcode: 'OK-14',
  stock: 2,
}

const sampleResin: Resin = {
  id: '90071992547409942',
  description: 'Policarbonato AR',
  design: 'Monofocal',
  line: 'Premium',
  material: 'Poli',
  technology: 'Blue Cut',
  text: null,
  quantity: 10,
  price: 250,
  internalPrice: 120,
}

beforeEach(() => {
  useSellStore.getState().reset('Matriz')
})

describe('useSellStore', () => {
  it('respeta el stock máximo de armazones y reinicia descuento/abono al cambiar el carrito', () => {
    const store = useSellStore.getState()
    store.addMount(sampleMount)
    store.addMount(sampleMount)
    // Tercer intento excede stock=2: se ignora
    store.addMount(sampleMount)

    expect(getMountCountInCart(useSellStore.getState().cart, sampleMount.id)).toBe(2)

    useSellStore.getState().setDiscount(50, 'Cliente frecuente')
    useSellStore.getState().setPaidAmount(200)
    expect(useSellStore.getState().discount).toBe(50)
    expect(useSellStore.getState().paidAmount).toBe(200)

    // Agregar una resina resetea descuento y a cuenta
    useSellStore.getState().addResin(sampleResin)
    expect(useSellStore.getState().discount).toBe(0)
    expect(useSellStore.getState().paidAmount).toBe(0)
    expect(getCartSubtotal(useSellStore.getState().cart)).toBe(950)
  })

  it('calcula totales, permite editar precio unitario y decrementar unidades', () => {
    useSellStore.getState().addMount(sampleMount)
    useSellStore.getState().addResin(sampleResin)

    const firstLine = useSellStore.getState().cart[0]
    if (!firstLine) throw new Error('Se esperaba una línea en el carrito')

    useSellStore.getState().updateLinePrice(firstLine.localId, 400)
    useSellStore.getState().setDiscount(100)
    useSellStore.getState().setPaidAmount(300)

    const state = useSellStore.getState()
    expect(getCartSubtotal(state.cart)).toBe(650)
    expect(getTotalWithDiscount(state.cart, state.discount)).toBe(550)
    expect(getBalanceDue(state.cart, state.discount, state.paidAmount)).toBe(250)

    state.decrementMount(sampleMount.id)
    expect(useSellStore.getState().cart).toHaveLength(1)
  })
})
