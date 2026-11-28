import type { Session } from '@supabase/supabase-js'
import {
  AppException,
  hasRole,
  type AuthRepository,
  type AuthSession,
  type AuthSessionChangeCallback,
  type SignInResult,
  type UserProfile,
  type VerifyCredentialsInput,
} from '@/domain'
import { createEphemeralSupabaseClient, getSupabaseClient } from './client'
import { mapSupabaseError } from './error-mapper'
import { mapProfileRowToDomain } from './mappers/profile.mapper'

function mapSessionToDomain(session: Session | null): AuthSession | null {
  if (!session) {
    return null
  }
  return {
    accessToken: session.access_token,
    userId: session.user.id,
    email: session.user.email ?? '',
    expiresAt: session.expires_at ?? null,
  }
}

async function fetchProfile(userId: string): Promise<UserProfile> {
  const client = getSupabaseClient()
  const { data, error } = await client
    .from('perfiles')
    .select('id, nombre, sucursal, rol, email, puede_cambiar_fecha')
    .eq('id', userId)
    .single()

  if (error) {
    throw mapSupabaseError(error, 'No se pudo cargar el perfil del usuario.')
  }
  return mapProfileRowToDomain(data)
}

/**
 * Implementación de `AuthRepository` con Supabase.
 * La persistencia de sesión (localStorage + refresh automático) la maneja `supabase-js` por dentro;
 * la UI y Zustand solo ven `AuthSession` y `UserProfile` (sin saber que existe Supabase).
 */
export const supabaseAuthRepository: AuthRepository = {
  async signIn(email: string, password: string): Promise<SignInResult> {
    const client = getSupabaseClient()
    const { data, error } = await client.auth.signInWithPassword({ email, password })

    if (error) {
      throw mapSupabaseError(error, 'No se pudo iniciar sesión.')
    }

    const session = mapSessionToDomain(data.session)
    if (!session) {
      throw new AppException({
        kind: 'unauthorized',
        message: 'No se recibió una sesión válida al iniciar sesión.',
      })
    }

    const profile = await fetchProfile(session.userId)
    return { session, profile }
  },

  async signOut(): Promise<void> {
    const client = getSupabaseClient()
    const { error } = await client.auth.signOut()
    if (error) {
      throw mapSupabaseError(error, 'No se pudo cerrar la sesión.')
    }
  },

  async getCurrentSession(): Promise<AuthSession | null> {
    const client = getSupabaseClient()
    const { data, error } = await client.auth.getSession()
    if (error) {
      throw mapSupabaseError(error, 'No se pudo verificar la sesión actual.')
    }
    return mapSessionToDomain(data.session)
  },

  onSessionChange(callback: AuthSessionChangeCallback): () => void {
    const client = getSupabaseClient()
    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, session) => {
      callback(mapSessionToDomain(session))
    })
    return () => {
      subscription.unsubscribe()
    }
  },

  async getProfile(userId: string): Promise<UserProfile> {
    return fetchProfile(userId)
  },

  async verifyCredentials({ email, password, minRole }: VerifyCredentialsInput): Promise<boolean> {
    // Cliente efímero con `persistSession: false` para no pisar la sesión del usuario activo.
    const tempClient = createEphemeralSupabaseClient()
    try {
      const { data, error } = await tempClient.auth.signInWithPassword({ email, password })
      if (error || !data.user) {
        return false
      }

      const { data: profileRow, error: profileError } = await tempClient
        .from('perfiles')
        .select('rol')
        .eq('id', data.user.id)
        .single()

      if (profileError || !profileRow) {
        return false
      }

      return hasRole(profileRow.rol, minRole)
    } catch {
      return false
    } finally {
      await tempClient.auth.signOut().catch(() => undefined)
    }
  },
}
