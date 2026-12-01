import { AuthError, FunctionsHttpError, type PostgrestError } from '@supabase/supabase-js'
import { ZodError } from 'zod'
import { AppException, isAppException } from '@/domain/errors'

function translateAuthMessage(message: string): string {
  const normalized = message.toLowerCase()
  if (normalized.includes('invalid login credentials')) {
    return 'Correo o contraseña incorrectos.'
  }
  if (normalized.includes('email not confirmed')) {
    return 'El correo electrónico aún no ha sido confirmado.'
  }
  if (normalized.includes('too many requests') || normalized.includes('rate limit')) {
    return 'Demasiados intentos. Espera un momento antes de volver a intentar.'
  }
  if (normalized.includes('user not found')) {
    return 'No se encontró una cuenta con ese correo.'
  }
  if (normalized.includes('user is banned') || normalized.includes('user banned')) {
    return 'Tu cuenta está desactivada. Contacta al administrador.'
  }
  if (normalized.includes('invalid email') || normalized.includes('unable to validate email')) {
    return 'El formato del correo electrónico no es válido.'
  }
  if (normalized.includes('failed to fetch') || normalized.includes('network')) {
    return 'Sin conexión con el servidor de autenticación. Verifica tu internet e intenta de nuevo.'
  }
  if (normalized.includes('session') && normalized.includes('expired')) {
    return 'Tu sesión ha expirado. Vuelve a iniciar sesión.'
  }
  return message
}

function isPostgrestError(error: unknown): error is PostgrestError {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    'message' in error &&
    'details' in error
  )
}

/**
 * Normaliza errores de Supabase / red / Zod a `AppException` (`AppError`).
 * Así ninguna capa fuera de `infrastructure/` necesita importar errores de `@supabase/supabase-js`.
 */
export function mapSupabaseError(
  error: unknown,
  fallbackMessage = 'Error al comunicarse con el servidor.',
): AppException {
  if (isAppException(error)) {
    return error
  }

  if (error instanceof ZodError) {
    const details = error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ')
    return new AppException({
      kind: 'validation',
      message: `Los datos recibidos del servidor no tienen el formato esperado (${details}).`,
      cause: error,
    })
  }

  if (error instanceof AuthError) {
    return new AppException({
      kind: 'unauthorized',
      message: translateAuthMessage(error.message),
      cause: error,
    })
  }

  if (error instanceof FunctionsHttpError) {
    return new AppException({
      kind: 'server',
      message: error.message || fallbackMessage,
      cause: error,
    })
  }

  if (isPostgrestError(error)) {
    if (error.code === 'PGRST116') {
      return new AppException({
        kind: 'notFound',
        message: 'No se encontró el registro solicitado.',
        cause: error,
      })
    }
    if (error.code === '42501') {
      return new AppException({
        kind: 'unauthorized',
        message: 'No tienes permisos para realizar esta acción.',
        cause: error,
      })
    }
    return new AppException({
      kind: 'server',
      message: error.message || fallbackMessage,
      cause: error,
    })
  }

  if (error instanceof TypeError && error.message.toLowerCase().includes('fetch')) {
    return new AppException({
      kind: 'network',
      message: 'Sin conexión con el servidor. Verifica tu internet e intenta de nuevo.',
      cause: error,
    })
  }

  if (error instanceof Error) {
    return new AppException({
      kind: 'unknown',
      message: error.message || fallbackMessage,
      cause: error,
    })
  }

  return new AppException({
    kind: 'unknown',
    message: fallbackMessage,
    cause: error,
  })
}
