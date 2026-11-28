// Roles de `perfiles.rol` ordenados de menor a mayor permiso (≈ `roles` en `dashboard_nav.dart`).
// `as const` hace la tupla inmutable y permite derivar el tipo unión `UserRole` automáticamente.
export const ROLES = ['vendedor', 'supervisor', 'admin', 'megadmin'] as const

export type UserRole = (typeof ROLES)[number]

export const ROLE_LABELS: Record<UserRole, string> = {
  vendedor: 'Vendedor',
  supervisor: 'Supervisor',
  admin: 'Admin',
  megadmin: 'Megadmin',
}

/** Type guard: estrecha un `string` arbitrario al tipo `UserRole` en tiempo de ejecución. */
export function isUserRole(value: unknown): value is UserRole {
  return typeof value === 'string' && ROLES.some((role) => role === value)
}

/**
 * ¿`role` tiene al menos los permisos de `minRole`? (`admin` cumple `supervisor`, etc.).
 * Si `role` es null/undefined o inválido, devuelve `false`.
 */
export function hasRole(role: string | null | undefined, minRole: UserRole): boolean {
  if (!isUserRole(role)) {
    return false
  }
  return ROLES.indexOf(role) >= ROLES.indexOf(minRole)
}
