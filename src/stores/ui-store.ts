import { create } from 'zustand'
import { persist } from 'zustand/middleware'

// Estado de cliente para preferencias de UI (≈ Notifier de Riverpod para estado local).
// Zustand solo guarda estado de cliente; los datos del servidor siempre van en TanStack Query.
export interface UiStoreState {
  /** Preferencia de sidebar colapsada en escritorio ancho (≥1280 px). */
  readonly sidebarCollapsed: boolean
  toggleSidebarCollapsed: () => void
  setSidebarCollapsed: (collapsed: boolean) => void
}

export const useUiStore = create<UiStoreState>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      toggleSidebarCollapsed: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
    }),
    {
      name: 'optinova.ui',
    },
  ),
)
