import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { getErrorMessage, isRetryableError } from '@/domain'

export interface QueryClientOptions {
  /** Permite desactivar toasts globales en tests unitarios o cuando una pantalla ya los muestra. */
  readonly notifyOnError?: boolean
}

/**
 * Crea el `QueryClient` de TanStack Query (≈ el gestor de caché de `FutureProvider`/`AsyncNotifier`
 * en Riverpod, con reintentos, deduplicación y revalidación automática incluidos).
 */
export function createAppQueryClient(options: QueryClientOptions = {}): QueryClient {
  const { notifyOnError = true } = options

  return new QueryClient({
    queryCache: new QueryCache({
      onError(error, query) {
        if (!notifyOnError) return
        // Si la query ya tenía datos en caché (refetch en segundo plano) o falló en carga inicial,
        // mostramos toast salvo que el caller desactive explícitamente con `meta: { silentError: true }`.
        if (query.meta?.silentError === true) return
        toast.error(getErrorMessage(error))
      },
    }),
    mutationCache: new MutationCache({
      onError(error, _variables, _context, mutation) {
        if (!notifyOnError) return
        if (mutation.meta?.silentError === true) return
        toast.error(getErrorMessage(error))
      },
    }),
    defaultOptions: {
      queries: {
        // Los datos se consideran "frescos" 1 minuto antes de volver a consultar en segundo plano.
        staleTime: 60_000,
        // Solo reintenta errores transitorios de red (hasta 2 veces); nunca reintenta 401/403/404.
        retry(failureCount, error) {
          return failureCount < 2 && isRetryableError(error)
        },
        refetchOnWindowFocus: false,
      },
      mutations: {
        retry: false,
      },
    },
  })
}

export const queryClient = createAppQueryClient()
