import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AppearancePage } from '@/features/appearance/routes/AppearancePage'
import { useThemeStore } from '@/stores/theme-store'

function mockSystemColorScheme(prefersDark: boolean) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query === '(prefers-color-scheme: dark)' ? prefersDark : false,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }))
}

beforeEach(() => {
  localStorage.clear()
  document.documentElement.classList.remove('dark')
  mockSystemColorScheme(false)
  useThemeStore.setState({ mode: 'light' })
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('AppearancePage y useThemeStore', () => {
  it('cambia entre Claro, Oscuro y Sistema actualizando <html> y localStorage', () => {
    mockSystemColorScheme(true)
    render(<AppearancePage />)

    const lightRadio = screen.getByRole('radio', { name: /Claro/i })
    const darkRadio = screen.getByRole('radio', { name: /Oscuro/i })
    const systemRadio = screen.getByRole('radio', { name: /Sistema/i })

    expect(lightRadio).toHaveAttribute('aria-checked', 'true')
    expect(document.documentElement.classList.contains('dark')).toBe(false)

    // Cambiar a Oscuro
    fireEvent.click(darkRadio)
    expect(darkRadio).toHaveAttribute('aria-checked', 'true')
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(localStorage.getItem('optinova.theme')).toContain('"mode":"dark"')

    // Cambiar a Sistema (con preferencia del SO en oscuro)
    fireEvent.click(systemRadio)
    expect(systemRadio).toHaveAttribute('aria-checked', 'true')
    expect(useThemeStore.getState().mode).toBe('system')
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(screen.getByText(/detectado del sistema operativo/i)).toBeInTheDocument()

    // Volver a Claro
    fireEvent.click(lightRadio)
    expect(document.documentElement.classList.contains('dark')).toBe(false)
  })
})
