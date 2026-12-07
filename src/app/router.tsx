import { createBrowserRouter, Navigate, type RouteObject } from 'react-router'
import { RouteErrorFallback } from '@/components/shared/ErrorBoundary'
import { NotFoundPage } from '@/components/shared/NotFoundPage'
import { SplashScreen } from '@/components/shared/SplashScreen'
import { AuthLayout } from '@/layouts/AuthLayout'
import { DashboardLayout } from '@/layouts/DashboardLayout'
import { RedirectIfAuthenticated, RequireAuth, RequireRole, SplashRoute } from './guards'
import { ROUTES } from './routes'

// Árbol de rutas de la aplicación (≈ `appRouter` en `oftal_web/lib/router/app_router.dart`).
//
// Equivalencias clave con go_router:
// - `ShellRoute` / `StatefulShellRoute` → ruta padre con `element: <Layout />` que renderiza `<Outlet />`.
// - `redirect` por sesión y rol → componentes guard (`RequireAuth`, `RedirectIfAuthenticated`, `RequireRole`).
// - `lazy: () => import(...)` → code-splitting por ruta: Vite genera un archivo JS separado por pantalla
//   y el navegador solo descarga cada vista cuando el usuario navega a ella (Flutter Web carga todo junto).
//
// Se exporta `appRoutes` separado de `router` para poder montar `createMemoryRouter(appRoutes)` en Vitest.
export const appRoutes: RouteObject[] = [
  {
    HydrateFallback: SplashScreen,
    errorElement: <RouteErrorFallback />,
    children: [
      {
        path: ROUTES.splash,
        element: <SplashRoute />,
      },
      {
        path: '/auth',
        element: <RedirectIfAuthenticated />,
        children: [
          {
            element: <AuthLayout />,
            children: [
              {
                path: 'login',
                lazy: () => import('@/features/auth/routes/LoginPage'),
              },
            ],
          },
        ],
      },
      {
        path: ROUTES.dashboard,
        element: <RequireAuth />,
        children: [
          {
            element: <DashboardLayout />,
            children: [
              {
                index: true,
                lazy: () => import('@/features/dashboard/routes/DashboardPage'),
              },
              {
                path: 'search-patient',
                lazy: () => import('@/features/patients/routes/SearchPatientPage'),
              },
              {
                path: 'search-patient/:id',
                lazy: () => import('@/features/patients/routes/PatientDetailPage'),
              },
              {
                path: 'sell',
                lazy: () => import('@/features/sell/routes/SellPage'),
              },
              {
                path: 'sales-history',
                lazy: () => import('@/features/sales-history/routes/SalesHistoryPage'),
              },
              {
                path: 'expenses',
                lazy: () => import('@/features/expenses/routes/ExpensesPage'),
              },
              {
                path: 'settings',
                children: [
                  {
                    // `/dashboard/settings` no tiene pantalla propia: redirige a `/dashboard`.
                    index: true,
                    element: <Navigate to={ROUTES.dashboard} replace />,
                  },
                  {
                    path: 'appearance',
                    lazy: () => import('@/features/appearance/routes/AppearancePage'),
                  },
                  {
                    element: <RequireRole minRole="supervisor" />,
                    children: [
                      {
                        path: 'payments-report',
                        lazy: () => import('@/features/reports/routes/PaymentsReportPage'),
                      },
                      {
                        path: 'features',
                        lazy: () => import('@/features/admin/routes/FeaturesPage'),
                      },
                    ],
                  },
                  {
                    element: <RequireRole minRole="admin" />,
                    children: [
                      {
                        path: 'resins',
                        lazy: () => import('@/features/inventory/routes/ResinsPage'),
                      },
                      {
                        path: 'mounts',
                        lazy: () => import('@/features/inventory/routes/MountsPage'),
                      },
                      {
                        path: 'sales-by-seller',
                        lazy: () => import('@/features/reports/routes/SalesBySellerPage'),
                      },
                      {
                        path: 'sales-by-seller/:name',
                        lazy: () => import('@/features/reports/routes/SellerSalesPage'),
                      },
                      {
                        path: 'branches',
                        lazy: () => import('@/features/branches/routes/BranchesPage'),
                      },
                      {
                        path: 'audit-logs',
                        lazy: () => import('@/features/admin/routes/AuditLogsPage'),
                      },
                    ],
                  },
                  {
                    element: <RequireRole minRole="megadmin" />,
                    children: [
                      {
                        path: 'users-management',
                        lazy: () => import('@/features/admin/routes/UsersManagementPage'),
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        path: '*',
        element: <NotFoundPage />,
      },
    ],
  },
]

export const router = createBrowserRouter(appRoutes)
