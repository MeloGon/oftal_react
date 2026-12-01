import { AuthApiError } from '@supabase/supabase-js'
import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { mapSupabaseError } from '@/infrastructure/supabase/error-mapper'

describe('mapSupabaseError', () => {
  it('traduce errores comunes de autenticación de Supabase al español', () => {
    const invalidCreds = mapSupabaseError(
      new AuthApiError('Invalid login credentials', 400, 'invalid_credentials'),
    )
    expect(invalidCreds.kind).toBe('unauthorized')
    expect(invalidCreds.message).toBe('Correo o contraseña incorrectos.')

    const unconfirmed = mapSupabaseError(
      new AuthApiError('Email not confirmed', 400, 'email_not_confirmed'),
    )
    expect(unconfirmed.message).toBe('El correo electrónico aún no ha sido confirmado.')

    const rateLimited = mapSupabaseError(
      new AuthApiError('Too many requests', 429, 'over_request_rate_limit'),
    )
    expect(rateLimited.message).toBe(
      'Demasiados intentos. Espera un momento antes de volver a intentar.',
    )

    const banned = mapSupabaseError(new AuthApiError('User is banned', 403, 'user_banned'))
    expect(banned.message).toBe('Tu cuenta está desactivada. Contacta al administrador.')
  })

  it('mapea errores de PostgREST, red y validación Zod a su categoría AppError', () => {
    const notFound = mapSupabaseError({
      code: 'PGRST116',
      message: 'The result contains 0 rows',
      details: '',
      hint: '',
    })
    expect(notFound.kind).toBe('notFound')

    const forbidden = mapSupabaseError({
      code: '42501',
      message: 'permission denied',
      details: '',
      hint: '',
    })
    expect(forbidden.kind).toBe('unauthorized')

    const network = mapSupabaseError(new TypeError('Failed to fetch'))
    expect(network.kind).toBe('network')

    const parsed = z.object({ id: z.string() }).safeParse({ id: 123 })
    if (parsed.success) throw new Error('Se esperaba fallo de validación')
    const validation = mapSupabaseError(parsed.error)
    expect(validation.kind).toBe('validation')
  })
})
