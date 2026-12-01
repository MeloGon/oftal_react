import { create } from 'zustand'
import type { CreateSaleLineInput, Mount, Patient, PaymentMethod, Resin, Seller } from '@/domain'

export type SellStep = 1 | 2 | 3
export type CatalogKind = 'mount' | 'resin'

export interface CartLine {
  readonly localId: number
  readonly label: string
  readonly line: CreateSaleLineInput
}

function getTodayIso(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function getCartSubtotal(cart: readonly CartLine[]): number {
  return cart.reduce((acc, item) => acc + item.line.price, 0)
}

export function getTotalWithDiscount(cart: readonly CartLine[], discount: number): number {
  return Math.max(0, getCartSubtotal(cart) - Math.max(0, discount))
}

export function getBalanceDue(
  cart: readonly CartLine[],
  discount: number,
  paidAmount: number,
): number {
  return Math.max(0, getTotalWithDiscount(cart, discount) - Math.max(0, paidAmount))
}

export function getMountCountInCart(cart: readonly CartLine[], mountId: string): number {
  return cart.filter((c) => c.line.kind === 'mount' && c.line.mountId === mountId).length
}

export function getResinCountInCart(cart: readonly CartLine[], resinId: number): number {
  return cart.filter((c) => c.line.kind === 'resin' && c.line.resinId === resinId).length
}

export interface SellStoreState {
  readonly step: SellStep
  readonly patient: Patient | null
  readonly catalogKind: CatalogKind
  readonly catalogBranch: string | null
  readonly cart: readonly CartLine[]
  readonly nextLocalId: number
  readonly seller: Seller | null
  readonly branch: string
  readonly date: string
  readonly discount: number
  readonly discountReason: string
  /** Hasta cuánto descuento autorizó un supervisor en esta venta (0 = nada todavía). */
  readonly authorizedDiscount: number
  readonly paidAmount: number
  readonly paymentMethod: PaymentMethod | null

  setStep: (step: SellStep) => void
  selectPatient: (patient: Patient) => void
  setCatalogKind: (kind: CatalogKind) => void
  setCatalogBranch: (branch: string | null) => void
  addMount: (mount: Mount) => void
  decrementMount: (mountId: string) => void
  addResin: (resin: Resin) => void
  decrementResin: (resinId: number) => void
  removeLine: (localId: number) => void
  updateLinePrice: (localId: number, price: number) => void
  setSeller: (seller: Seller | null) => void
  setBranch: (branch: string) => void
  setDate: (date: string) => void
  setDiscount: (amount: number, reason?: string) => void
  setDiscountReason: (reason: string) => void
  recordAuthorizedDiscount: (amount: number) => void
  setPaidAmount: (amount: number) => void
  setPaymentMethod: (method: PaymentMethod | null) => void
  reset: (defaultBranch?: string) => void
}

function createInitialData(defaultBranch = '') {
  return {
    step: 1 as SellStep,
    patient: null as Patient | null,
    catalogKind: 'mount' as CatalogKind,
    catalogBranch: null as string | null,
    cart: [] as readonly CartLine[],
    nextLocalId: 1,
    seller: null as Seller | null,
    branch: defaultBranch,
    date: getTodayIso(),
    discount: 0,
    discountReason: '',
    authorizedDiscount: 0,
    paidAmount: 0,
    paymentMethod: null as PaymentMethod | null,
  }
}

/**
 * Store Zustand para el borrador del wizard de Nueva venta (≈ `@Riverpod(keepAlive: true) Sell`).
 * Vive en Zustand (estado de cliente) para que el carrito NO se pierda si el usuario navega
 * a otra pantalla y regresa; las consultas de pacientes, catálogo y vendedores viven en TanStack Query.
 */
export const useSellStore = create<SellStoreState>((set, get) => ({
  ...createInitialData(),

  setStep: (step) => set({ step }),

  selectPatient: (patient) => set({ patient }),

  setCatalogKind: (catalogKind) => set({ catalogKind }),

  setCatalogBranch: (catalogBranch) => set({ catalogBranch }),

  addMount: (mount) => {
    const state = get()
    const inCart = getMountCountInCart(state.cart, mount.id)
    if (mount.stock - inCart <= 0) return

    const label = `${mount.brand} ${mount.model}`.trim() || mount.description || 'Armazón'
    const newLine: CartLine = {
      localId: state.nextLocalId,
      label,
      line: {
        kind: 'mount',
        mountId: mount.id,
        brand: mount.brand,
        model: mount.model,
        color: mount.color,
        text: mount.description,
        price: mount.price,
      },
    }

    // Igual que Flutter: cambiar el carrito resetea descuento y a cuenta.
    set({
      cart: [...state.cart, newLine],
      nextLocalId: state.nextLocalId + 1,
      discount: 0,
      paidAmount: 0,
    })
  },

  decrementMount: (mountId) => {
    const state = get()
    let targetIndex = -1
    for (let i = state.cart.length - 1; i >= 0; i -= 1) {
      const entry = state.cart[i]
      if (entry && entry.line.kind === 'mount' && entry.line.mountId === mountId) {
        targetIndex = i
        break
      }
    }
    if (targetIndex < 0) return
    set({
      cart: state.cart.filter((_, index) => index !== targetIndex),
      discount: 0,
      paidAmount: 0,
    })
  },

  addResin: (resin) => {
    const state = get()
    const label = (resin.description ?? '').trim() || (resin.text ?? '').trim() || 'Resina'
    const newLine: CartLine = {
      localId: state.nextLocalId,
      label,
      line: {
        kind: 'resin',
        resinId: resin.id,
        description: resin.description,
        design: resin.design,
        line: resin.line,
        material: resin.material,
        technology: resin.technology,
        text: resin.text,
        price: resin.price ?? 0,
      },
    }
    set({
      cart: [...state.cart, newLine],
      nextLocalId: state.nextLocalId + 1,
      discount: 0,
      paidAmount: 0,
    })
  },

  decrementResin: (resinId) => {
    const state = get()
    let targetIndex = -1
    for (let i = state.cart.length - 1; i >= 0; i -= 1) {
      const entry = state.cart[i]
      if (entry && entry.line.kind === 'resin' && entry.line.resinId === resinId) {
        targetIndex = i
        break
      }
    }
    if (targetIndex < 0) return
    set({
      cart: state.cart.filter((_, index) => index !== targetIndex),
      discount: 0,
      paidAmount: 0,
    })
  },

  removeLine: (localId) =>
    set((state) => ({
      cart: state.cart.filter((entry) => entry.localId !== localId),
      discount: 0,
      paidAmount: 0,
    })),

  updateLinePrice: (localId, price) => {
    const safePrice = Number.isFinite(price) && price >= 0 ? price : 0
    set((state) => ({
      cart: state.cart.map((entry) =>
        entry.localId === localId
          ? {
              ...entry,
              line: { ...entry.line, price: safePrice },
            }
          : entry,
      ),
    }))
  },

  setSeller: (seller) => set({ seller }),
  setBranch: (branch) => set({ branch }),
  setDate: (date) => set({ date }),
  setDiscount: (amount, reason) =>
    set((state) => ({
      discount: Number.isFinite(amount) && amount >= 0 ? amount : 0,
      discountReason: reason !== undefined ? reason : state.discountReason,
    })),
  setDiscountReason: (discountReason) => set({ discountReason }),
  recordAuthorizedDiscount: (amount) =>
    set((state) => ({
      authorizedDiscount: Math.max(state.authorizedDiscount, amount),
    })),
  setPaidAmount: (amount) =>
    set({ paidAmount: Number.isFinite(amount) && amount >= 0 ? amount : 0 }),
  setPaymentMethod: (paymentMethod) => set({ paymentMethod }),

  reset: (defaultBranch = '') => set(createInitialData(defaultBranch)),
}))
