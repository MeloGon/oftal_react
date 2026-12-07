import { RouterProvider } from 'react-router'
import { router } from '@/app/router'
import { AppErrorBoundary } from '@/components/shared/ErrorBoundary'

// Componente raíz: monta el límite de error global y el árbol de rutas de React Router
// (≈ `ErrorWidget.builder` + `ShadApp.router(routerConfig: appRouter)` en Flutter).
export default function App() {
  return (
    <AppErrorBoundary>
      <RouterProvider router={router} />
    </AppErrorBoundary>
  )
}
