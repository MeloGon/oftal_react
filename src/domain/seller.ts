// Dominio de vendedores de tienda (catálogo independiente de cuentas `perfiles`).
// Un vendedor puede compartir cuenta de inicio de sesión; `activo` controla si aparece
// disponible en Nueva venta y en el filtro por defecto del Historial de ventas sin alterar
// las ventas históricas registradas previamente.
export interface ManagedSeller {
  readonly id: number
  readonly name: string
  readonly active: boolean
  readonly companyId: string
  readonly companyName: string
}

export interface CreateSellerInput {
  readonly name: string
  readonly companyId?: string
}

export interface UpdateSellerInput {
  readonly id: number
  readonly name?: string
  readonly active?: boolean
}

export interface SellersRepository {
  list(): Promise<ManagedSeller[]>
  create(input: CreateSellerInput): Promise<void>
  update(input: UpdateSellerInput): Promise<void>
}
