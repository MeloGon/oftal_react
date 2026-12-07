import type { UserRole } from './roles'

// Tipos de dominio independientes del proveedor de auth (hoy Supabase, mañana backend propio).
// Equivalente a `ProfileModel` + el estado de sesión de `auth_provider.dart`.
export interface AuthSession {
  readonly accessToken: string
  readonly userId: string
  readonly email: string
  readonly expiresAt: number | null
}

export interface UserProfile {
  readonly id: string
  readonly name: string
  readonly branchName: string
  readonly role: UserRole
  readonly email: string
  /** Permiso individual del vendedor para cambiar la fecha de una venta. */
  readonly canChangeDate: boolean
  /** Organización (empresa) a la que pertenece el perfil. */
  readonly organizationId?: string | null
}

export interface SignInResult {
  readonly session: AuthSession
  readonly profile: UserProfile
}

export interface VerifyCredentialsInput {
  readonly email: string
  readonly password: string
  readonly minRole: UserRole
}

export type AuthSessionChangeCallback = (session: AuthSession | null) => void

/**
 * Contrato de autenticación (puerto en arquitectura hexagonal / `abstract class` en Flutter).
 * Ninguna pantalla ni store importa Supabase; todo pasa por esta interfaz.
 */
export interface AuthRepository {
  signIn(email: string, password: string): Promise<SignInResult>
  signOut(): Promise<void>
  getCurrentSession(): Promise<AuthSession | null>
  /** Devuelve una función `unsubscribe` para limpiar la suscripción (≈ `StreamSubscription.cancel`). */
  onSessionChange(callback: AuthSessionChangeCallback): () => void
  getProfile(userId: string): Promise<UserProfile>
  /** Valida credenciales de otro usuario (supervisor/admin) sin tocar la sesión activa. */
  verifyCredentials(input: VerifyCredentialsInput): Promise<boolean>
}
