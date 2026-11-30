import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type ThemeMode = 'light' | 'dark' | 'system'
export type ResolvedTheme = 'light' | 'dark'

/** Consulta el tema del sistema operativo usando `matchMedia` (≈ `MediaQuery.platformBrightnessOf`). */
export function getSystemTheme(): ResolvedTheme {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return 'light'
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

/** Resuelve `'system'` a `'light'` o `'dark'`. */
export function resolveTheme(mode: ThemeMode): ResolvedTheme {
  return mode === 'system' ? getSystemTheme() : mode
}

/** Aplica o quita la clase `.dark` en `<html>` para activar los tokens oscuros de Tailwind/shadcn. */
export function applyThemeToDocument(mode: ThemeMode): ResolvedTheme {
  const resolved = resolveTheme(mode)
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('dark', resolved === 'dark')
  }
  return resolved
}

export interface ThemeStoreState {
  readonly mode: ThemeMode
  setMode: (mode: ThemeMode) => void
  /** Alterna entre claro y oscuro; si estaba en `'system'`, fija el opuesto al actual. */
  toggleLightDark: () => void
}

// Store de tema persistido en localStorage (≈ `ThemeController` en `oftal_web` con clave `optinova.theme`).
// En Fase 4 la pantalla de Apariencia expondrá el selector completo (claro / oscuro / sistema).
export const useThemeStore = create<ThemeStoreState>()(
  persist(
    (set, get) => ({
      mode: 'system',

      setMode(mode) {
        applyThemeToDocument(mode)
        set({ mode })
      },

      toggleLightDark() {
        const currentResolved = resolveTheme(get().mode)
        const nextMode: ThemeMode = currentResolved === 'dark' ? 'light' : 'dark'
        applyThemeToDocument(nextMode)
        set({ mode: nextMode })
      },
    }),
    {
      name: 'optinova.theme',
    },
  ),
)
