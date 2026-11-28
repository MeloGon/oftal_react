import { create } from 'zustand'
import { getErrorMessage, type AuthRepository, type AuthSession, type UserProfile } from '@/domain'
import { repositories } from '@/infrastructure'

// Equivalente a `AuthStatus` en `oftal_web/lib/shared/providers/auth_general/auth_state.dart`.
export type AuthStatus = 'checking' | 'authenticated' | 'unauthenticated'

export interface AuthStoreState {
  readonly status: AuthStatus
  readonly session: AuthSession | null
  readonly profile: UserProfile | null
  readonly error: string | null
  /**
   * Comprueba la sesión actual y se suscribe a cambios (≈ `build()` en `auth_provider.dart`,
   * pero sin el `Future.delayed(1s)` artificial). Devuelve la función de limpieza para `useEffect`.
   */
  initialize: () => () => void
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
  clearError: () => void
}

/**
 * Fábrica de store Zustand (≈ `Notifier` de Riverpod / `GetxController`).
 * Recibe `authRepository` por parámetro para poder inyectar un repositorio en memoria en tests.
 *
 * En componentes se consume con selector: `const status = useAuthStore((s) => s.status)`
 * (≈ `ref.watch(authProvider.select((s) => s.status))` en Riverpod; evita re-renders innecesarios).
 */
export function createAuthStore(authRepository: AuthRepository) {
  return create<AuthStoreState>((set, get) => ({
    status: 'checking',
    session: null,
    profile: null,
    error: null,

    initialize() {
      let active = true

      const syncSession = async (session: AuthSession | null) => {
        if (!active) return

        if (!session) {
          set({
            status: 'unauthenticated',
            session: null,
            profile: null,
            error: null,
          })
          return
        }

        try {
          const profile = await authRepository.getProfile(session.userId)
          if (!active) return
          set({
            status: 'authenticated',
            session,
            profile,
            error: null,
          })
        } catch (err) {
          if (!active) return
          set({
            status: 'unauthenticated',
            session: null,
            profile: null,
            error: getErrorMessage(err),
          })
        }
      }

      // 1. Verificar sesión inicial al arrancar la app.
      void authRepository
        .getCurrentSession()
        .then((session) => syncSession(session))
        .catch((err: unknown) => {
          if (!active) return
          set({
            status: 'unauthenticated',
            session: null,
            profile: null,
            error: getErrorMessage(err),
          })
        })

      // 2. Escuchar cambios futuros (login, logout, expiración o refresh de token).
      const unsubscribe = authRepository.onSessionChange((session) => {
        void syncSession(session)
      })

      return () => {
        active = false
        unsubscribe()
      }
    },

    async signIn(email: string, password: string) {
      set({ error: null })
      try {
        const { session, profile } = await authRepository.signIn(email, password)
        set({
          status: 'authenticated',
          session,
          profile,
          error: null,
        })
      } catch (err) {
        const message = getErrorMessage(err)
        set({
          status: 'unauthenticated',
          session: null,
          profile: null,
          error: message,
        })
        throw err
      }
    },

    async signOut() {
      await authRepository.signOut()
      set({
        status: 'unauthenticated',
        session: null,
        profile: null,
        error: null,
      })
    },

    async refreshProfile() {
      const currentSession = get().session
      if (!currentSession) return
      const profile = await authRepository.getProfile(currentSession.userId)
      set({ profile })
    },

    clearError() {
      set({ error: null })
    },
  }))
}

/** Instancia global de la aplicación conectada al `AuthRepository` activo. */
export const useAuthStore = createAuthStore(repositories.auth)
