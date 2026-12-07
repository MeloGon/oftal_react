import { fireEvent, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppErrorBoundary, RouteErrorFallback } from '../ErrorBoundary'

describe('AppErrorBoundary y RouteErrorFallback', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('atrapa un error de render y permite reintentar', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    let fail = true

    function FlakyWidget() {
      if (fail) {
        throw new Error('Fallo simulado de render')
      }
      return <p>Contenido recuperado</p>
    }

    render(
      <AppErrorBoundary>
        <FlakyWidget />
      </AppErrorBoundary>,
    )

    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(screen.getByText('Ocurrió un error inesperado')).toBeInTheDocument()
    expect(screen.getByText('Fallo simulado de render')).toBeInTheDocument()

    fail = false
    fireEvent.click(screen.getByRole('button', { name: /reintentar/i }))

    expect(screen.getByText('Contenido recuperado')).toBeInTheDocument()
  })

  it('muestra aviso de nueva versión cuando falla la carga de un chunk lazy', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})

    function ChunkFailRoute(): never {
      throw new Error('Failed to fetch dynamically imported module: /assets/Sales.js')
    }

    const router = createMemoryRouter(
      [
        {
          path: '/',
          element: <ChunkFailRoute />,
          errorElement: <RouteErrorFallback />,
        },
      ],
      { initialEntries: ['/'] },
    )

    render(<RouterProvider router={router} />)

    expect(screen.getByText('Nueva versión disponible')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /ir al inicio/i })).toBeInTheDocument()
  })
})
