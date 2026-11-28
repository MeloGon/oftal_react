// Equivalente a `sealed class Failure` (Freezed) en `oftal_web/lib/core/errors/failures.dart`.
// En TypeScript una "union discriminada" (campo literal `kind`) da el mismo exhaustiveness check
// en `switch` que `sealed class` en Dart.
export type AppError =
  | { readonly kind: 'server'; readonly message: string; readonly cause?: unknown }
  | { readonly kind: 'network'; readonly message: string; readonly cause?: unknown }
  | { readonly kind: 'notFound'; readonly message: string; readonly cause?: unknown }
  | { readonly kind: 'unauthorized'; readonly message: string; readonly cause?: unknown }
  | { readonly kind: 'validation'; readonly message: string; readonly cause?: unknown }
  | { readonly kind: 'unknown'; readonly message: string; readonly cause?: unknown }

/**
 * En React/TanStack Query lo idiomático es lanzar excepciones (en vez de `Either<Failure, T>`).
 * `AppException` envuelve `AppError` como una instancia real de `Error` para preservar stack traces.
 */
export class AppException extends Error {
  readonly appError: AppError

  constructor(appError: AppError) {
    super(appError.message)
    this.name = 'AppException'
    this.appError = appError
  }

  get kind(): AppError['kind'] {
    return this.appError.kind
  }
}

export function isAppException(error: unknown): error is AppException {
  return error instanceof AppException
}

/** Extrae un mensaje seguro para mostrar al usuario desde cualquier error lanzado. */
export function getErrorMessage(error: unknown): string {
  if (isAppException(error)) {
    return error.appError.message
  }
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message
  }
  return 'Ocurrió un error inesperado. Intenta de nuevo.'
}

/**
 * Ejemplo de switch exhaustivo sobre `AppError` usando `never` (≈ pattern matching de sealed class).
 * Si se añade un nuevo `kind` a `AppError` y no se maneja aquí, TypeScript falla al compilar.
 */
export function isRetryableError(error: unknown): boolean {
  if (!isAppException(error)) {
    return false
  }

  switch (error.appError.kind) {
    case 'network':
      return true
    case 'server':
    case 'notFound':
    case 'unauthorized':
    case 'validation':
    case 'unknown':
      return false
    default: {
      const exhaustiveCheck: never = error.appError
      return exhaustiveCheck
    }
  }
}
