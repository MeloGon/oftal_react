import { z } from 'zod'
import { ROLES, type UserProfile } from '@/domain'
import { mapSupabaseError } from '../error-mapper'

// En TypeScript los tipos desaparecen al compilar: validamos con zod la fila que devuelve Postgres
// (≈ `ProfileModel.fromJson` generado por `json_serializable` en Flutter, pero con chequeo en runtime).
const profileRowSchema = z.object({
  id: z.string().min(1),
  nombre: z.string().nullable().optional(),
  sucursal: z.string().nullable().optional(),
  organizacion_id: z.string().nullable().optional(),
  rol: z.enum(ROLES),
  email: z.string().nullable().optional(),
  puede_cambiar_fecha: z.boolean().nullable().optional(),
})

export function mapProfileRowToDomain(raw: unknown, fallbackEmail = ''): UserProfile {
  const parsed = profileRowSchema.safeParse(raw)
  if (!parsed.success) {
    throw mapSupabaseError(parsed.error, 'El perfil de usuario recibido no es válido.')
  }

  const row = parsed.data
  return {
    id: row.id,
    name: row.nombre ?? '',
    branchName: row.sucursal ?? '',
    organizationId: row.organizacion_id ?? null,
    role: row.rol,
    email: row.email ?? fallbackEmail,
    canChangeDate: row.puede_cambiar_fecha ?? false,
  }
}
