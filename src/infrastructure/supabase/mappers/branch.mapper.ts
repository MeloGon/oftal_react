import { z } from 'zod'
import type { Branch } from '@/domain'
import { mapSupabaseError } from '../error-mapper'

// En PostgREST, un join `organizaciones(nombre)` suele llegar como objeto `{ nombre }`
// o como arreglo de 1 elemento según la cardinalidad inferida; aceptamos ambos de forma segura.
const organizationJoinSchema = z.union([
  z.object({ nombre: z.string().nullable().optional() }),
  z.array(z.object({ nombre: z.string().nullable().optional() })),
  z.null(),
  z.undefined(),
])

const branchRowSchema = z.object({
  id: z.number().int(),
  nombre: z.string(),
  activa: z.boolean().nullable().optional(),
  organizacion_id: z.string().nullable().optional(),
  organizaciones: organizationJoinSchema,
})

function extractCompanyName(join: z.infer<typeof organizationJoinSchema>): string {
  if (!join) {
    return ''
  }
  if (Array.isArray(join)) {
    return join[0]?.nombre ?? ''
  }
  return join.nombre ?? ''
}

export function mapBranchRowToDomain(raw: unknown): Branch {
  const parsed = branchRowSchema.safeParse(raw)
  if (!parsed.success) {
    throw mapSupabaseError(parsed.error, 'La sucursal recibida no tiene el formato esperado.')
  }

  const row = parsed.data
  return {
    id: row.id,
    name: row.nombre,
    active: row.activa ?? true,
    companyId: row.organizacion_id ?? '',
    companyName: extractCompanyName(row.organizaciones),
  }
}
