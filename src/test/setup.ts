import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// Recharts (`ResponsiveContainer`) usa `ResizeObserver`, que jsdom no trae por defecto.
if (typeof globalThis.ResizeObserver === 'undefined') {
  class ResizeObserverStub {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  globalThis.ResizeObserver = ResizeObserverStub
}

// Limpia el DOM virtual después de cada test (≈ teardown de `testWidgets` en Flutter).
afterEach(() => {
  cleanup()
})
