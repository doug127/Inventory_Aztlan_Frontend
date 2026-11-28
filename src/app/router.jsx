import { lazy, Suspense } from 'react'
import { createBrowserRouter, Navigate } from 'react-router-dom'
import { AppLayout } from '@/components/layouts/AppLayout'
import { ProtectedRoute, SessionRoute } from '@/features/auth/ProtectedRoute'
import { PublicRoute } from '@/features/auth/PublicRoute'
import { LoadingSpinner } from '@/components/common/LoadingSpinner'
import { HIERARCHY } from '@/lib/constants'
import { ForbiddenPage } from '@/components/common/ForbiddenPage'
import { PermissionRoute } from '@/features/auth/PermissionRoute'

// Lazy imports — cada módulo se carga solo cuando se navega a él
const LoginPage = lazy(() =>
  import('@/features/auth/pages/LoginPage').then((m) => ({ default: m.LoginPage }))
)
const ForgotPasswordPage = lazy(() =>
  import('@/features/auth/pages/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage }))
)
const ResetPasswordPage = lazy(() =>
  import('@/features/auth/pages/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage }))
)
const ChangePasswordPage = lazy(() =>
  import('@/features/auth/pages/ChangePasswordPage').then((m) => ({ default: m.ChangePasswordPage }))
)
const DashboardPage = lazy(() =>
  import('@/features/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage }))
)
const MovementsPage = lazy(() =>
  import('@/features/movements/MovementsPage').then((m) => ({ default: m.MovementsPage }))
)
const KardexPage = lazy(() => import('@/features/stock/KardexPage').then((m) => ({ default: m.KardexPage })))
const StockPage = lazy(() =>
  import('@/features/stock/StockPage').then((m) => ({ default: m.StockPage }))
)
const ProductsPage = lazy(() =>
  import('@/features/products/ProductsPage').then((m) => ({ default: m.ProductsPage }))
)
const ProductCategoriesPage = lazy(() =>
  import('@/features/product-categories/ProductCategoriesPage').then((m) => ({ default: m.ProductCategoriesPage }))
)
const UnitsPage = lazy(() =>
  import('@/features/units/UnitsPage').then((m) => ({ default: m.UnitsPage }))
)
const WarehousesPage = lazy(() =>
  import('@/features/warehouses/WarehousesPage').then((m) => ({ default: m.WarehousesPage }))
)
const AssetCategoriesPage = lazy(() =>
  import('@/features/asset-categories/AssetCategoriesPage').then((m) => ({ default: m.AssetCategoriesPage }))
)
const WithdrawalPage = lazy(() =>
  import('@/features/movements/WithdrawalPage').then((m) => ({ default: m.WithdrawalPage }))
)
const EntryPage = lazy(() => import('@/features/movements/EntryPage').then((m) => ({ default: m.EntryPage })))
const StockPrintPage = lazy(() => import('@/features/stock/StockPrintPage').then((m) => ({ default: m.StockPrintPage })))
const KardexPrintPage = lazy(() => import('@/features/stock/KardexPrintPage').then((m) => ({ default: m.KardexPrintPage })))
const ReportsPage = lazy(() => import('@/features/reports/ReportsPage').then((m) => ({ default: m.ReportsPage })))
const ConsumptionReportPage = lazy(() => import('@/features/reports/ConsumptionReportPage').then((m) => ({ default: m.ConsumptionReportPage })))
const ConsumptionPrintPage = lazy(() => import('@/features/reports/ConsumptionPrintPage').then((m) => ({ default: m.ConsumptionPrintPage })))
const MovementsReportPage = lazy(() => import('@/features/reports/MovementsReportPage').then((m) => ({ default: m.MovementsReportPage })))
const MovementsPrintPage = lazy(() => import('@/features/reports/MovementsPrintPage').then((m) => ({ default: m.MovementsPrintPage })))
const MovementPrintPage = lazy(() => import('@/features/movements/MovementPrintPage').then((m) => ({ default: m.MovementPrintPage })))
const CorrectionPage = lazy(() => import('@/features/movements/CorrectionPage').then((m) => ({ default: m.CorrectionPage })))
const ReturnPage = lazy(() => import('@/features/movements/ReturnPage').then((m) => ({ default: m.ReturnPage })))
const AdjustmentPage = lazy(() => import('@/features/movements/AdjustmentPage').then((m) => ({ default: m.AdjustmentPage })))
const TransferPage = lazy(() => import('@/features/movements/TransferPage').then((m) => ({ default: m.TransferPage })))
const MovementDetailPage = lazy(() =>
  import('@/features/movements/MovementDetailPage').then((m) => ({ default: m.MovementDetailPage }))
)
const AssetsPage = lazy(() =>
  import('@/features/assets/AssetsPage').then((m) => ({ default: m.AssetsPage }))
)
const AssetDetailPage = lazy(() =>
  import('@/features/assets/AssetDetailPage').then((m) => ({ default: m.AssetDetailPage }))
)
const SecurityLogPage = lazy(() =>
  import('@/features/security-log/SecurityLogPage').then((m) => ({ default: m.SecurityLogPage }))
)
const UsersPage = lazy(() =>
  import('@/features/users/UsersPage').then((m) => ({ default: m.UsersPage }))
)

// Wrapper para suspense en lazy loading
const Page = ({ children }) => <Suspense fallback={<LoadingSpinner />}>{children}</Suspense>

export const router = createBrowserRouter([
  // ─── Acceso sin sesión ────────────────────────────────────────────────────
  {
    element: <PublicRoute />,
    children: [
      { path: '/login', element: <Page><LoginPage /></Page> },
      { path: '/forgot-password', element: <Page><ForgotPasswordPage /></Page> },
    ],
  },
  // Enlace del correo de recuperación: funciona con o sin sesión iniciada.
  { path: '/reset-password', element: <Page><ResetPasswordPage /></Page> },

  // ─── Con sesión, aunque falte cambiar la contraseña temporal ─────────────
  {
    element: <SessionRoute />,
    children: [{ path: '/change-password', element: <Page><ChangePasswordPage /></Page> }],
  },

  // ─── Ruta 403 Forbidden ───────────────────────────────────────────────────────

  { path: '/403', element: <Page><ForbiddenPage /></Page> },

  // ─── Rutas protegidas ─────────────────────────────────────────────────────
  {
    element: <ProtectedRoute />,
    children: [
      // HU-410: hoja imprimible de un movimiento, sin menú ni barra superior (todos los roles).
      { path: '/movements/:id/print', element: <Page><MovementPrintPage /></Page> },
      // Hojas imprimibles de Existencias y del Kardex, con los filtros de la pantalla (todos los roles).
      { path: '/stock/print', element: <Page><StockPrintPage /></Page> },
      { path: '/kardex/print', element: <Page><KardexPrintPage /></Page> },
      // HU-501: hoja imprimible del reporte de consumo.
      { path: '/reports/consumption/print', element: <Page><ConsumptionPrintPage /></Page> },
      { path: '/reports/movements/print', element: <Page><MovementsPrintPage /></Page> },
      {
        element: <AppLayout />,
        children: [
          {
            path: '/',
            element: (
              <Page>
                <DashboardPage />
              </Page>
            ),
          },
          {
            path: '/movements',
            element: (
              <Page>
                <MovementsPage />
              </Page>
            ),
          },
          // HU-401 a HU-403: orden de retiro, entrada y traslado (ALMACENISTA o superior; el backend también lo exige)
          {
            element: <PermissionRoute minHierarchy={HIERARCHY.ALMACENISTA} />,
            children: [
              { path: '/movements/new/withdrawal', element: <Page><WithdrawalPage /></Page> },
              { path: '/movements/new/entry', element: <Page><EntryPage /></Page> },
              { path: '/movements/new/transfer', element: <Page><TransferPage /></Page> },
              // HU-405: devolución de préstamos (entrada con motivo DEVOLUCION)
              { path: '/movements/new/return', element: <Page><ReturnPage /></Page> },
            ],
          },
          // HU-404 y HU-406: ajuste por conteo físico y corrección de movimientos, solo ADMIN y SUPERADMIN
          {
            element: <PermissionRoute minHierarchy={HIERARCHY.ADMIN} />,
            children: [
              { path: '/movements/new/adjustment', element: <Page><AdjustmentPage /></Page> },
              // HU-406: corrección con un movimiento inverso (REV-{documento})
              { path: '/movements/:id/correct', element: <Page><CorrectionPage /></Page> },
            ],
          },
          {
            path: '/movements/:id',
            element: (
              <Page>
                <MovementDetailPage />
              </Page>
            ),
          },
          {
            path: '/stock',
            element: (
              <Page>
                <StockPage />
              </Page>
            ),
          },
          // HU-409: kardex de un producto (todos los roles)
          { path: '/kardex', element: <Page><KardexPage /></Page> },
          // Reportes (Sprint 7, todos los roles). HU-501: consumo por activo y por categoría de activo.
          { path: '/reports', element: <Page><ReportsPage /></Page> },
          { path: '/reports/consumption', element: <Page><ConsumptionReportPage /></Page> },
          { path: '/reports/movements', element: <Page><MovementsReportPage /></Page> },
          {
            path: '/products',
            element: (
              <Page>
                <ProductsPage />
              </Page>
            ),
          },
          {
            path: '/product-categories',
            element: (
              <Page>
                <ProductCategoriesPage />
              </Page>
            ),
          },
          {
            path: '/units',
            element: (
              <Page>
                <UnitsPage />
              </Page>
            ),
          },
          {
            path: '/warehouses',
            element: (
              <Page>
                <WarehousesPage />
              </Page>
            ),
          },
          {
            path: '/asset-categories',
            element: (
              <Page>
                <AssetCategoriesPage />
              </Page>
            ),
          },
          {
            path: '/assets',
            element: (
              <Page>
                <AssetsPage />
              </Page>
            ),
          },
          // HU-304: ficha del activo con su consumo neto e historial
          {
            path: '/assets/:id',
            element: (
              <Page>
                <AssetDetailPage />
              </Page>
            ),
          },
          // Solo admins pueden ver la lista de usuarios
          {
            element: <PermissionRoute minHierarchy={HIERARCHY.ADMIN} />,
            children: [
              { path: '/users', element: <Page><UsersPage /></Page> },
            ],
          },
          // Bitácora de seguridad: solo el SUPERADMIN (el backend también lo exige)
          {
            element: <PermissionRoute minHierarchy={HIERARCHY.SUPERADMIN} />,
            children: [{ path: '/admin/security-log', element: <Page><SecurityLogPage /></Page> }],
          },
        ],
      },
    ],
  },

  // ─── Fallback ─────────────────────────────────────────────────────────────
  { path: '*', element: <Navigate to='/' /> },
])

// RouterProvider conserva la primera instancia del router: con HMR, una ruta nueva no se registraba
// (el menú mostraba el enlace, pero la ruta caía en el comodín y volvía al dashboard). Si cambia
// este archivo, se recarga la página completa.
if (import.meta.hot) {
  import.meta.hot.accept(() => window.location.reload())
}
