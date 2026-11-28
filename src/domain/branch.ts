// Dominio de sucursales (≈ `BranchesRemoteDataSource` en `oftal_web`).
// RLS en BD limita la lista a la organización del usuario; megadmin ve todas.
export interface Branch {
  readonly id: number
  readonly name: string
  readonly active: boolean
  readonly companyId: string
  readonly companyName: string
}

export interface CreateBranchInput {
  readonly name: string
  readonly companyId?: string
}

export interface UpdateBranchInput {
  readonly id: number
  readonly name?: string
  readonly active?: boolean
}

export interface CreateCompanyInput {
  readonly name: string
  readonly branch: string
  readonly adminName: string
  readonly adminEmail: string
  readonly adminPassword: string
}

export interface BranchesRepository {
  list(): Promise<Branch[]>
  create(input: CreateBranchInput): Promise<void>
  update(input: UpdateBranchInput): Promise<void>
  createCompany(input: CreateCompanyInput): Promise<void>
}
