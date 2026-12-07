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

| ID    | Fecha      | Feature / Cambio                                                            | Rama          | Impacto Backend / BD                                                                                                                              | Estado en `oftal_web` |
| ----- | ---------- | --------------------------------------------------------------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| F-001 | 2026-12-07 | Administración dinámica de permisos de módulos por rol y empresa (Megadmin) | `development` | Tabla `rol_modulo_permisos`, `rol_tiene_modulo()`, RPCs `set_role_module_permission` / `reset_role_module_permissions` y sincronización de 7 RPCs | Pendiente             |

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
