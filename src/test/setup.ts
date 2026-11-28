import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// Limpia el DOM virtual después de cada test (≈ teardown de `testWidgets` en Flutter).
afterEach(() => {
  cleanup()
})
