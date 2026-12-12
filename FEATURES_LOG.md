# FEATURES_LOG — Nuevas funcionalidades en `oftal_react` (post-migración)

> **Propósito:** Registrar todos los features nuevos, mejoras y ajustes que se implementan en
> `oftal_react` **después de culminada la migración** (Fases 1–13 en `MIGRATION_LOG.md`), con el
> detalle necesario para poder **portarlos más adelante a `oftal_web` (Flutter)** sin perder
> contexto.
>
> **Regla de uso:** `MIGRATION_LOG.md` se conserva intacto como archivo histórico de la migración.
> A partir de aquí, todo cambio nuevo en `oftal_react` se documenta en este archivo (tabla de
> paridad + entrada detallada en la bitácora).

---

## Pendientes de portar a `oftal_web` (Flutter)

| ID    | Fecha      | Feature / Cambio                                                                                              | Rama          | Impacto Backend / BD                                                                                                                              | Estado en `oftal_web` |
| ----- | ---------- | ------------------------------------------------------------------------------------------------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| F-001 | 2026-12-07 | Administración dinámica de permisos de módulos por rol y empresa (Megadmin)                                   | `development` | Tabla `rol_modulo_permisos`, `rol_tiene_modulo()`, RPCs `set_role_module_permission` / `reset_role_module_permissions` y sincronización de 7 RPCs | Pendiente             |
| F-002 | 2026-12-07 | Catálogo de vendedores activos/inactivos (independiente de cuentas) + filtro limpio en Historial de ventas    | `development` | Columna `vendedores.activo`, módulo `sellers` en `rol_modulo_permisos`, RPCs `crear_vendedor` / `editar_vendedor` (+ script rollback)             | Pendiente             |
| F-003 | 2026-12-11 | Hub unificado de Empresas para Megadmin (lista + detalle con Tabs: Sucursales, Vendedores y Permisos por rol) | `development` | Ninguno (solo frontend; reutiliza las tablas y RPCs de `F-001` y `F-002`)                                                                         | Pendiente             |
| F-004 | 2026-12-11 | Fix de detalle de ventas históricas combinadas (lente + montura en la misma fila de `venta_items`)            | `development` | Ninguno (solo visualización frontend en diálogos de detalle y recibo PDF)                                                                         | Pendiente             |

Estados posibles: `Pendiente` · `En progreso` · `Portado` · `Solo React`

---

## Plantilla para nuevas entradas

Al implementar un feature o ajuste nuevo, añade una fila en la tabla superior y una sección al
final de la **Bitácora** con este formato:

```markdown
### F-001 · YYYY-MM-DD — Título del feature

- **Rama / Commit:** `development` (`<hash>`)
- **Estado en `oftal_web`:** `Pendiente`
- **Impacto en Backend / Supabase:** Ninguno (solo frontend) | Detallar tabla / RPC / Edge Function

**Qué cambia (comportamiento y UX)**

- ...

**Archivos clave en `oftal_react`**

- `src/...`

**Notas para portar a `oftal_web` (Flutter)**

- Pantallas / providers / modelos equivalentes a tocar y consideraciones especiales.
```

---

## Bitácora de features

### F-001 · 2026-12-07 — Administración dinámica de permisos de módulos por rol y empresa

- **Rama:** `development`
- **Estado en `oftal_web`:** `Pendiente`
- **Impacto en Backend / Supabase:** Migración [`supabase/migrations/20261207120000_role_module_permissions.sql`](supabase/migrations/20261207120000_role_module_permissions.sql) aplicada en DEV (`optinova-db`).
  - Nueva tabla aditiva `public.rol_modulo_permisos` (`organizacion_id`, `rol`, `modulo`, `habilitado`, `updated_at`, `updated_by`) con RLS de lectura por organización y escritura exclusivamente mediante RPCs `SECURITY DEFINER` solo para `megadmin` con registro en `audit_logs`.
  - Función `public.rol_tiene_modulo(p_org, p_rol, p_modulo)` que consulta overrides de la empresa y cae a los defaults originales si no existe fila (y siempre devuelve `true` para `megadmin`).
  - RPCs `public.set_role_module_permission` y `public.reset_role_module_permissions`.
  - Actualización de `payments_report`, `sales_by_seller_summary`, `sales_by_seller_detail`, `list_team_vendors`, `set_vendor_change_date_permission`, `set_branch_discount_auth`, `crear_sucursal` y `editar_sucursal` para validar `rol_tiene_modulo()` en el servidor.

**Qué cambia (comportamiento y UX)**

- Nueva pantalla **Súper administración → Permisos por rol** (`/dashboard/settings/role-permissions`), exclusiva de `megadmin`.
- Selector de **Empresa** + matriz interactiva de los 13 módulos configurables (`Menú`, `Inventario`, `Reportes`, `Administración`) contra los 3 roles configurables (`Vendedor`, `Supervisor`, `Admin`) con `Switch` por celda, contador de módulos activos por rol, badge de personalizaciones y botón **Restablecer por defecto** con confirmación.
- `Megadmin` conserva siempre acceso total a todos los módulos (incluyendo _Usuarios_ y _Permisos por rol_) para no poder bloquearse.
- El menú lateral (`Sidebar`), el menú de usuario (`Topbar` → _Apariencia_), los accesos rápidos del `Dashboard` y el router (`<RequireModule module="..." />`) responden dinámicamente a los overrides de la empresa del usuario. Si `dashboard` queda desactivado, redirige al primer módulo permitido (o muestra estado _Sin módulos habilitados_ si el rol no tiene ninguno, evitando bucles de redirección).

**Archivos clave en `oftal_react`**

- `supabase/migrations/20261207120000_role_module_permissions.sql`
- `src/domain/module-permissions.ts`, `src/domain/auth.ts`, `src/domain/index.ts`
- `src/infrastructure/supabase/module-permissions.supabase.ts`, `src/infrastructure/supabase/database.types.ts`, `src/infrastructure/supabase/mappers/profile.mapper.ts`, `src/infrastructure/index.ts`
- `src/hooks/use-module-permissions.ts`
- `src/app/routes.ts`, `src/app/guards.tsx`, `src/app/router.tsx`
- `src/layouts/dashboard-nav.ts`, `src/layouts/DashboardLayout.tsx`, `src/layouts/Topbar.tsx`
- `src/features/dashboard/components/QuickActionsAndStock.tsx`
- `src/features/admin/queries.ts`, `src/features/admin/routes/RolePermissionsPage.tsx`
- Tests: `src/domain/__tests__/module-permissions.test.ts`, `src/features/admin/__tests__/role-permissions-page.test.tsx`, `src/test/fake-repositories.ts`

**Notas para portar a `oftal_web` (Flutter)**

- La tabla `rol_modulo_permisos` y las RPCs en Supabase serán reutilizables directamente desde Flutter una vez que la migración pase a producción.
- Añadir `organizacionId` a `ProfileModel`, un `ModulePermissionsRepository` + `FutureProvider` en Riverpod que consulte `rol_modulo_permisos`, y reemplazar los chequeos estáticos `hasRole(role, item.minRole)` en `dashboard_nav.dart` y `app_router.dart` por `hasModuleAccess(role, moduleKey, overrides)` con fallback al primer módulo permitido.
- Agregar la pantalla `RolePermissionsView` en `Súper administración` solo para `megadmin`.

### F-002 · 2026-12-07 — Gestión independiente de vendedores activos/inactivos y filtro en Historial de ventas

- **Rama:** `development`
- **Estado en `oftal_web`:** `Pendiente`
- **Impacto en Backend / Supabase:** Migración [`supabase/migrations/20261207180000_vendedores_activo.sql`](supabase/migrations/20261207180000_vendedores_activo.sql) aplicada en DEV (`optinova-db`).
  - Nueva columna `activo boolean not null default true` en `public.vendedores` + índice `(organizacion_id, activo)`. Todos los vendedores existentes quedan activos por defecto y no se toca ninguna venta histórica.
  - Nuevo módulo configurable `sellers` registrado en `rol_modulo_permisos` / `rol_tiene_modulo()` (por defecto `admin+`).
  - Nuevas RPCs auditadas `public.crear_vendedor(p_nombre, p_organizacion)` y `public.editar_vendedor(p_id, p_nombre, p_activo)`.
  - **Rollback listo:** [`supabase/migrations/20261207180000_vendedores_activo.rollback.sql`](supabase/migrations/20261207180000_vendedores_activo.rollback.sql) revierte la BD limpiamente y `git revert` revierte el código sin pérdida de datos.

**Qué cambia (comportamiento y UX)**

- Nueva pantalla **Administración → Vendedores** (`/dashboard/settings/sellers`, por defecto `admin+`, configurable desde _Permisos por rol_): permite crear, renombrar y activar/desactivar vendedores con un `Switch` de forma independiente a las cuentas `perfiles`.
- **Nueva venta** (`listSellers`): ahora filtra `vendedores.activo = true`, mostrando solo vendedores activos.
- **Historial de ventas**: el selector de **Vendedor** muestra por defecto únicamente los **vendedores activos** (`public.vendedores` con `activo = true`), e incluye un switch compacto **Históricos** (desactivado por defecto) que, al encenderse, agrega los nombres históricos de `sale_sellers()` para consultar ventas antiguas si hace falta.

**Archivos clave en `oftal_react`**

- `supabase/migrations/20261207180000_vendedores_activo.sql` y `supabase/migrations/20261207180000_vendedores_activo.rollback.sql`
- `src/domain/seller.ts`, `src/domain/index.ts`, `src/domain/module-permissions.ts`
- `src/infrastructure/supabase/sellers.supabase.ts`, `src/infrastructure/supabase/sales.supabase.ts`, `src/infrastructure/supabase/database.types.ts`, `src/infrastructure/index.ts`
- `src/app/routes.ts`, `src/app/router.tsx`, `src/layouts/dashboard-nav.ts`
- `src/features/admin/schemas.ts`, `src/features/admin/queries.ts`, `src/features/admin/routes/SellersPage.tsx`
- `src/features/sales-history/queries.ts`, `src/features/sales-history/routes/SalesHistoryPage.tsx`
- Tests: `src/features/admin/__tests__/sellers-page.test.tsx`, `src/test/fake-repositories.ts`

**Notas para portar a `oftal_web` (Flutter)**

- Reutilizar `vendedores.activo` y las RPCs `crear_vendedor` / `editar_vendedor`.
- En `SellerRemoteDataSourceImpl.listSellers()`, añadir `.eq('activo', true)`.
- En `SalesHistoryView`, usar la lista de vendedores activos por defecto y añadir un toggle opcional para cargar `sale_sellers()` históricos.
- Agregar pantalla `SellersView` en la sección `Administración`.

### F-003 · 2026-12-11 — Hub unificado de Empresas para Megadmin

- **Rama:** `development`
- **Estado en `oftal_web`:** `Pendiente`
- **Impacto en Backend / Supabase:** Ninguno (solo frontend; reutiliza las tablas y RPCs existentes de organizaciones, sucursales, vendedores y `rol_modulo_permisos`).

**Qué cambia (comportamiento y UX)**

- Nueva sección principal en **Súper administración → Empresas** (`/dashboard/settings/organizations`, exclusiva de `megadmin`), reemplazando el acceso suelto de _Permisos por rol_ en el menú lateral (la ruta `/dashboard/settings/role-permissions` sigue activa por compatibilidad).
- **Nivel 1 (`OrganizationsPage`):** muestra todas las empresas en tarjetas con sus métricas clave (sucursales abiertas/cerradas, vendedores activos y cantidad de permisos personalizados) + botón **Nueva empresa** (wizard de 3 pasos compartido).
- **Nivel 2 (`OrganizationDetailPage` — `/dashboard/settings/organizations/:orgId`):** al entrar a una empresa muestra su panel unificado con 3 tabs sincronizados con `?tab=branches|sellers|permissions`:
  1. **Sucursales:** crear, renombrar, cerrar y reabrir sucursales de esa empresa.
  2. **Vendedores:** catálogo activo/inactivo de vendedores de esa empresa (un vendedor puede vender en cualquiera de sus sucursales).
  3. **Permisos por rol:** matriz dinámica de módulos × roles de esa empresa y botón para restablecer por defecto.
- Los roles `admin` y `supervisor` siguen viendo directamente sus vistas de _Sucursales_ y _Vendedores_ sin selector de empresa, reutilizando los mismos paneles por dentro.

**Archivos clave en `oftal_react`**

- `src/components/shared/CreateCompanyDialog.tsx` y `src/features/branches/components/CreateCompanyDialog.tsx`
- `src/features/admin/components/OrganizationBranchesPanel.tsx`, `SellersPanel.tsx`, `RolePermissionsPanel.tsx`
- `src/features/admin/routes/OrganizationsPage.tsx`, `OrganizationDetailPage.tsx`, `SellersPage.tsx`, `RolePermissionsPage.tsx`
- `src/features/admin/queries.ts`, `src/features/admin/schemas.ts`
- `src/app/routes.ts`, `src/app/router.tsx`, `src/layouts/dashboard-nav.ts`
- Tests: `src/features/admin/__tests__/organizations-hub.test.tsx`

**Notas para portar a `oftal_web` (Flutter)**

- Crear `OrganizationsView` (lista + botón Nueva empresa) y `OrganizationDetailView` con `ShadTabs` (`Sucursales`, `Vendedores`, `Permisos por rol`) reutilizando los widgets ya construidos para cada sección.

### F-004 · 2026-12-11 — Fix de visualización para filas históricas combinadas en `venta_items`

- **Rama:** `development`
- **Estado en `oftal_web`:** `Pendiente`
- **Impacto en Backend / Supabase:** Ninguno (solo capa de dominio/visualización en frontend).

**Qué cambia (comportamiento y UX)**

- En ventas históricas (~13,879 filas de `venta_items`), una sola fila contenía simultáneamente los datos del lente/oftálmico (`descripcion`, `diseno`, `material`, `tecnologia`, `precio`) y de la montura (`montura_marca`, `montura_modelo`, `montura_color`, `montura_precio`).
- `getSaleItemDisplayLines(item)` ahora desdobla esa fila en **2 renglones** independientes (uno para el lente con sus especificaciones y precio, y otro para la montura con marca/modelo/color y su precio), haciendo que el desglose sea completo y cuadre con el Total de la venta.
- Aplicado en **Historial de ventas** (`SaleDetailsDialog`), **Ventas por vendedor** (`SellerSaleDetailDialog`) y **Recibo PDF** (`downloadSaleDetailsReceiptPdf`).

**Archivos clave en `oftal_react`**

- `src/domain/sale.ts` (`getSaleItemDisplayLines`)
- `src/features/sales-history/components/SaleDetailsDialog.tsx`
- `src/features/reports/components/SellerSaleDetailDialog.tsx`
- `src/lib/receipt-pdf.ts`
- `src/infrastructure/supabase/mappers/__tests__/sale-item-mapper.test.ts`

**Notas para portar a `oftal_web` (Flutter)**

- En `lib/features/sales_history/views/dialogs/sale_details_dialog.dart` y `lib/shared/services/receipt_pdf_service.dart`, replicar el desdoblamiento cuando un `SalesDetailsModel` traiga tanto datos de lente/oftálmico como de montura en la misma fila.
