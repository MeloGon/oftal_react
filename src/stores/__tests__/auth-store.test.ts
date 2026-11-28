import { describe, expect, it } from 'vitest'
import {
  AppException,
  type AuthRepository,
  type AuthSession,
  type AuthSessionChangeCallback,
  type UserProfile,
} from '@/domain'
import { createAuthStore } from '../auth-store'

function createInMemoryAuthRepository(initialSession: AuthSession | null = null) {
  let currentSession: AuthSession | null = initialSession
  const listeners = new Set<AuthSessionChangeCallback>()

  const demoProfile: UserProfile = {
    id: 'user-1',
    name: 'Carlos Mendoza',
    branchName: 'Matriz',
    role: 'admin',
    email: 'carlos@optinova.com',
    canChangeDate: true,
  }

  const repository: AuthRepository = {
    async signIn(email: string, password: string) {
      if (password !== 'secret123') {
        throw new AppException({
          kind: 'unauthorized',
          message: 'Correo o contraseña incorrectos.',
        })
      }
      currentSession = {
        accessToken: 'token-demo',
        userId: demoProfile.id,
        email,
        expiresAt: null,
      }
      return { session: currentSession, profile: demoProfile }
    },

    async signOut() {
      currentSession = null
    },

    async getCurrentSession() {
      return currentSession
    },

    onSessionChange(callback: AuthSessionChangeCallback) {
      listeners.add(callback)
      return () => {
        listeners.delete(callback)
      }
    },

    async getProfile() {
      return demoProfile
    },

    async verifyCredentials() {
      return true
    },
  }

  return {
    repository,
    emitSessionChange(session: AuthSession | null) {
      currentSession = session
      for (const listener of listeners) {
        listener(session)
      }
    },
    get listenerCount() {
      return listeners.size
    },
  }
}

describe('stores/auth-store', () => {
  it('pasa de checking a unauthenticated cuando no hay sesión y limpia la suscripción', async () => {
    const fake = createInMemoryAuthRepository(null)
    const store = createAuthStore(fake.repository)

    expect(store.getState().status).toBe('checking')

    const cleanup = store.getState().initialize()
    expect(fake.listenerCount).toBe(1)

    await Promise.resolve()
    await Promise.resolve()

    expect(store.getState().status).toBe('unauthenticated')
    expect(store.getState().profile).toBeNull()

    cleanup()
    expect(fake.listenerCount).toBe(0)
  })

  it('autentica y cierra sesión sin depender de Supabase', async () => {
    const fake = createInMemoryAuthRepository(null)
    const store = createAuthStore(fake.repository)

    await store.getState().signIn('carlos@optinova.com', 'secret123')

    expect(store.getState().status).toBe('authenticated')
    expect(store.getState().profile?.role).toBe('admin')

    await store.getState().signOut()

    expect(store.getState().status).toBe('unauthenticated')
    expect(store.getState().session).toBeNull()
    expect(store.getState().profile).toBeNull()
  })

  it('guarda el mensaje de error si fallan las credenciales', async () => {
    const fake = createInMemoryAuthRepository(null)
    const store = createAuthStore(fake.repository)

    await expect(store.getState().signIn('carlos@optinova.com', 'mal')).rejects.toThrow(
      'Correo o contraseña incorrectos.',
    )

    expect(store.getState().status).toBe('unauthenticated')
    expect(store.getState().error).toBe('Correo o contraseña incorrectos.')
  })
})
