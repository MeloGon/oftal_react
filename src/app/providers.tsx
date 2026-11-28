import type { ReactNode } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { MissingConfigScreen } from '@/components/shared/MissingConfigScreen'
import { Toaster } from '@/components/ui/sonner'
import { envResult } from '@/lib/env'
import { queryClient } from '@/lib/query-client'
import { RepositoriesProvider } from './RepositoriesProvider'

interface AppProvidersProps {
  readonly children: ReactNode
}

// Composición raíz de providers globales (≈ `ProviderScope` + `ShadApp` en `main.dart`).
export function AppProviders({ children }: AppProvidersProps) {
  // Si faltan variables en `.env.local`, frenamos aquí igual que `AppEnviroment.isConfigured`.
  if (!envResult.ok) {
    return <MissingConfigScreen issues={envResult.issues} />
  }

  return (
    <RepositoriesProvider>
      <QueryClientProvider client={queryClient}>
        {children}
        {/* Toaster global (≈ ScaffoldMessenger). En Fase 4 leerá el tema de `stores/theme-store.ts`. */}
        <Toaster richColors position="top-right" />
        {/* Panel flotante solo en desarrollo para inspeccionar caché, estados y refetch de TanStack Query. */}
        <ReactQueryDevtools initialIsOpen={false} />
      </QueryClientProvider>
    </RepositoriesProvider>
  )
}
