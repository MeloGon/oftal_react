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

async function fetchProfile(userId: string, fallbackEmail?: string): Promise<UserProfile> {
  const client = getSupabaseClient()
  // Igual que `oftal_web` (`from('perfiles').select()`): usamos `*` para no acoplarnos a columnas
  // opcionales que pueden variar entre entornos (p. ej. `puede_cambiar_fecha`); zod normaliza defaults.
  // `perfiles.id` es UUID (texto), así que no hay problema de precisión `bigint`.
  const { data, error } = await client.from('perfiles').select('*').eq('id', userId).single()

  if (error) {
    if (error.code === 'PGRST116') {
      throw new AppException({
        kind: 'notFound',
        message: 'Tu cuenta no tiene un perfil asignado en Optinova. Contacta al administrador.',
        cause: error,
      })
    }
    throw mapSupabaseError(error, 'No se pudo cargar el perfil del usuario.')
  }

  let email = fallbackEmail
  if (email === undefined) {
    const { data: sessionData } = await client.auth.getSession()
    email = sessionData.session?.user.email ?? ''
  }

  return mapProfileRowToDomain(data, email)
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

    const profile = await fetchProfile(session.userId, session.email)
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
