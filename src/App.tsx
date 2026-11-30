import { RouterProvider } from 'react-router'
import { router } from '@/app/router'

// Componente raíz: monta el árbol de rutas de React Router
// (≈ `ShadApp.router(routerConfig: appRouter)` en `oftal_web/lib/main.dart`).
export default function App() {
  return <RouterProvider router={router} />
}
