import { useSyncExternalStore } from 'react'

/**
 * Suscribe un componente a una media query CSS usando `useSyncExternalStore`
 * (≈ `MediaQuery.sizeOf(context).width >= ...` en `oftal_web/lib/shared/widgets/responsive.dart`).
 *
 * `useSyncExternalStore` es el hook recomendado por React 18/19 para leer fuentes externas
 * (como `window.matchMedia`) sin desincronizaciones ni re-renders extra con `useEffect`.
 */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onStoreChange) => {
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
        return () => {}
      }
      const mediaQueryList = window.matchMedia(query)
      mediaQueryList.addEventListener('change', onStoreChange)
      return () => mediaQueryList.removeEventListener('change', onStoreChange)
    },
    () => {
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
        return false
      }
      return window.matchMedia(query).matches
    },
    () => false,
  )
}
