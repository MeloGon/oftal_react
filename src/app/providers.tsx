import { useEffect, type ReactNode } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { MissingConfigScreen } from '@/components/shared/MissingConfigScreen'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { envResult } from '@/lib/env'
import { queryClient } from '@/lib/query-client'
import { useAuthStore } from '@/stores/auth-store'
import { applyThemeToDocument, useThemeStore } from '@/stores/theme-store'
import { RepositoriesProvider } from './RepositoriesProvider'

interface AppProvidersProps {
  readonly children: ReactNode
}

/**
 * Inicializa la sesión al arrancar la app y sincroniza el tema (`light`/`dark`/`system`) con `<html>`.
 * `useEffect` con `[]` ≈ `initState`; la función que devuelve ≈ `dispose` en Flutter.
 */
function AppLifecycle({ children }: AppProvidersProps) {
  const initializeAuth = useAuthStore((state) => state.initialize)
  const themeMode = useThemeStore((state) => state.mode)

  useEffect(() => initializeAuth(), [initializeAuth])

  useEffect(() => {
    applyThemeToDocument(themeMode)

    if (themeMode !== 'system' || typeof window.matchMedia !== 'function') {
      return undefined
    }

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    const handleSystemChange = () => applyThemeToDocument('system')
    mediaQuery.addEventListener('change', handleSystemChange)
    return () => mediaQuery.removeEventListener('change', handleSystemChange)
  }, [themeMode])

  return (
    <>
      {children}
      {/* Toaster global (≈ ScaffoldMessenger) sincronizado con el tema de `useThemeStore`. */}
      <Toaster theme={themeMode} richColors position="top-right" />
    </>
  )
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
        <TooltipProvider>
          <AppLifecycle>{children}</AppLifecycle>
        </TooltipProvider>
        {/* Panel flotante solo en desarrollo para inspeccionar caché, estados y refetch de TanStack Query. */}
        <ReactQueryDevtools initialIsOpen={false} />
      </QueryClientProvider>
    </RepositoriesProvider>
  )
}
