# MIGRATION_LOG — oftal_web (Flutter Web) → oftal_react (Vite + React + TS)

> **Protocolo multi-máquina.** Este archivo es la memoria del proyecto. Al empezar una sesión
> (en PC o MacBook, con Claude Code o Antigravity) se lee completo antes de tocar nada. Al cerrar
> cada fase o bloque de trabajo se añade una entrada en la **Bitácora** (al final) y se actualiza
> **Estado actual**.

---

## Estado actual

| Campo | Valor |
|---|---|
| Fase | **Fase 13 (calidad + preparación Cloudflare Pages) lista** (`AppErrorBoundary` + `RouteErrorFallback`, code-splitting de vendors en Vite bajando el entry chunk de 921 kB a 88.9 kB sin advertencias, skip-link de accesibilidad + favicon Optinova, `public/_headers`, guía de despliegue en `README.md` y 71 tests con Vitest; DEV `optinova-db` sincronizada desde PROD el 2026-12-06). Pendiente: conectar repo en Cloudflare Pages, registrar Redirect URLs en Supabase y Playwright E2E opcional |
| Última máquina | MacBook (2026-12-06) |
| Git | Rama `main` sincronizada con `origin/main` (Fases 1–13) |
| Siguiente tarea | Conectar `MeloGon/oftal_react` en Cloudflare Pages, registrar la URL `*.pages.dev` en Supabase Auth y probar en producción (+ Playwright E2E opcional) |

---

## 1. Contexto del proyecto

- **Origen:** `../oftal_web` (Flutter Web), rama **`feature/paridad-angular`**. Unas 29.5k líneas de Dart en `lib/`.
- **Destino:** `../oftal_react` (esta carpeta), a la misma altura que `oftal_web`.
- **Backend:** el **mismo Supabase** que usa Flutter: proyecto dev `optinova-db` (`dqofpmpyxumkzlsqcjri`).
  Multi-organización con RLS (`organizacion_id` / `sucursal_id` en las tablas, los llena un trigger).
- **Única referencia: `oftal_web` (Flutter).** Cualquier otra app (p. ej. una versión en Angular que
  mencionen los docs de Flutter) se ignora. El proyecto React se construye desde cero.
- **Backend reemplazable:** hoy es Supabase, pero el dueño quiere construir su propio backend más
  adelante. Por eso todo acceso a datos y auth pasa por una capa de infraestructura con interfaces
  (ver sección 3). Supabase no puede aparecer fuera de `src/infrastructure/`.
- **Flutter sigue funcionando en paralelo.** React no modifica el esquema ni las funciones de Supabase;
  solo lee y escribe datos igual que Flutter. Las sesiones son independientes (cada app guarda la suya).
- **Deploy previsto:** Cloudflare Pages o Vercel (SPA estática).

### Lo que hay en Flutter (inventario)

| Área | Flutter | Notas para la migración |
|---|---|---|
| Arquitectura | Clean Architecture: `core/domain` (interfaces de repositorio) + `core/data` (datasources + repos impl) + `features/*/viewmodels` + `views` | Se conserva la separación domain/infraestructura (para poder cambiar de backend), sin `Either`. Ver sección 3 |
| Estado | Riverpod 3 + generator, estados con Freezed | Datos del servidor con TanStack Query, estado de UI con Zustand |
| Errores | `fpdart` `Either<Failure, T>`, `Failure` sealed (server/network/notFound/unknown) | En React lo normal es lanzar el error y que TanStack Query lo exponga como `error` |
| Router | go_router: `ShellRoute` (splash, auth), `StatefulShellRoute.indexedStack` (dashboard), redirect por auth + rol | React Router con layouts anidados y un guard |
| UI | `shadcn_ui` (Flutter) + Lucide + kit propio en `lib/shared/ui/` (AppTable, StatCard, Badge, Paginator, Segmented, Stepper, Skeleton, EmptyState, RowMenu, Tabs, Toast, DateField, Charts, RxTable, SupervisorAuthDialog) | **No se replica el kit propio.** Se usan componentes de shadcn/ui tal como vienen (Table, Card, Badge, Pagination, Tabs, Skeleton, Dialog, DropdownMenu, Sonner, Chart, Calendar…), solo combinados en cada pantalla. Ver "Enfoque de diseño" en la sección 2 |
| Tema | `DsColors` (ThemeExtension claro/oscuro, ~40 tokens semánticos), `AppText` (Geist), `AppSpace`, `AppRadius`, `AppShadows`, `AppSizes`, `primary_scale.dart` (escala OKLCH a partir de un color elegido), `ThemeController` (modo, densidad, primario; guardado con la clave `optinova.theme`) | Solo se traducen las variables estándar de shadcn (fondo, texto, primario, card, muted, borde, ring, destructive, sidebar, charts) + fuente Geist + radio. Lo demás (escala OKLCH, densidad, sombras propias) no se porta |
| Auth | `authProvider`: `signInWithPassword`, luego lee `perfiles` (rol, sucursal, `puede_cambiar_fecha`), guarda token y perfil a mano en SharedPreferences, `checking`/`authenticated`/`notAuthenticated` | Interfaz `AuthRepository` (signIn, signOut, sesión actual, cambios de sesión, perfil). La implementación de Supabase usa la persistencia de supabase-js por dentro; una futura implementación con backend propio usará su JWT/cookie. La UI no nota la diferencia. Sin el `delay` de 1 s |
| Roles | `vendedor < supervisor < admin < megadmin`, `hasRole(role, min)`, menú y guard usan el mismo `minRole` | Se porta igual (`dashboard_nav.dart` → `dashboard-nav.ts`) |
| Autorización de supervisor | `AuthorizationService`: un `SupabaseClient` temporal valida credenciales de otro usuario sin tocar la sesión | En web, el cliente temporal **debe** crearse con `auth: { persistSession: false, storageKey: '…' }`. Si no, pisa la sesión guardada en `localStorage` |
| Modelos | Freezed + json_serializable en `lib/shared/models/` (patient, review, sales, sales_details, mount, resin, seller, profile, payment, expense, expense_category, audit_log, daily_payment, dashboard_summary) | Tipos generados desde la BD + tipos de dominio. Ver Fase 2 |
| IDs grandes | `id::text` en los `select`: un `bigint` de Postgres (hasta 19 dígitos) no cabe en un `number` de JS (exacto solo hasta 2^53 − 1 = 9 007 199 254 740 991). Dart en web compila `int` a número de JS y tiene el mismo problema | **En React aplica igual:** esos ids se tipan como `string`. Ver "Notas de TypeScript" |
| Server-side | RPC: `create_sale`, `register_payment`, `remove_mount`, `remove_resin`, `payments_report`, `sales_by_seller_summary/detail`, `dashboard_summary/activity`, `list_team_vendors`, `set_vendor_change_date_permission`, `crear_sucursal`, `editar_sucursal`, `sale_sellers`, `audit_logs_stats`, `set_branch_discount_auth`. Edge Functions: `patients-lifecycle`, `authorize-discount`, `delete-sale`, `megadmin-users` | Las llamadas se portan tal cual (`supabase.rpc`, `supabase.functions.invoke`) |
| Otros | `pdf` (recibo), `fl_chart`, `intl` + `timeago` (es), `csv`, `mask_text_input_formatter`, `email_validator` | `@react-pdf/renderer` o `jspdf`, Recharts (charts de shadcn), `date-fns` (locale es), zod para validar |
| Env | `--dart-define-from-file=env/dev.json` (`SUPABASE_URL`, `SUPABASE_ANON_KEY`) | `.env.local` con `VITE_SUPABASE_URL` / `VITE_SUPABASE_PUBLISHABLE_KEY` (+ `.env.example` en git) |

### Pantallas (rutas actuales)

| Ruta | Pantalla | Rol mínimo |
|---|---|---|
| `/` | Splash (mientras se verifica la sesión) | — |
| `/auth/login` | Login | — |
| `/dashboard` | Dashboard | vendedor |
| `/dashboard/search-patient` (+ `/:id`) | Buscar paciente, archivados, ficha del paciente (revisiones/recetas, ventas, pagos) | vendedor |
| `/dashboard/sell` | Nueva venta (wizard de 3 pasos: paciente, productos, cobro) | vendedor |
| `/dashboard/sales-history` | Historial de ventas (abono, cambio de fecha, detalle, eliminar) | vendedor |
| `/dashboard/expenses` | Egresos + categorías | vendedor |
| `/dashboard/settings/appearance` | Apariencia (en React: solo modo claro/oscuro/sistema) | vendedor |
| `/dashboard/settings/resins` | Resinas | admin |
| `/dashboard/settings/mounts` | Armazones | admin |
| `/dashboard/settings/payments-report` | Ingresos y egresos | supervisor |
| `/dashboard/settings/sales-by-seller` (+ `/:name`) | Ventas por vendedor | admin |
| `/dashboard/settings/features` | Funcionalidades | supervisor |
| `/dashboard/settings/branches` | Sucursales | admin |
| `/dashboard/settings/audit-logs` | Auditoría | admin |
| `/dashboard/settings/users-management` | Usuarios | megadmin |

Se conservan las mismas URLs.

---

## 2. Stack y decisiones

| Tema | Decisión | Equivalente Flutter | Estado |
|---|---|---|---|
| Versión de Node | **fnm** + archivo `.node-version` (Node 24 LTS) | `fvm` + `.fvmrc` | Decidido |
| Package manager | **pnpm**, fijado con `"packageManager"` en `package.json` (vía corepack) | `pub` + `pubspec.lock` | Decidido |
| Build/dev server | Vite | `flutter run -d web-server` | Decidido |
| Lenguaje | TypeScript `strict`, sin `any` (regla de ESLint `no-explicit-any` en error) | Dart null-safety | Decidido |
| Estilos | Tailwind CSS v4 (config en CSS con `@theme`) | `ThemeData` + `ThemeExtension` | Decidido |
| Componentes | shadcn/ui (Radix + Tailwind; el código se copia al repo) | `shadcn_ui` | Decidido |
| Iconos | `lucide-react` | `LucideIcons` | Decidido |
| Datos del servidor | TanStack Query | `FutureProvider`/`AsyncNotifier` (Riverpod), `FutureBuilder` | Decidido |
| Estado de cliente/UI | Zustand (+ `persist` para tema) | `Notifier` de Riverpod / GetX controller | Decidido |
| Router | **React Router** (`react-router` v8, modo data con `createBrowserRouter` y rutas `lazy`) | go_router | Decidido (Fase 3) |
| Formularios | react-hook-form + zod | `TextEditingController` + `Form`/validators | Decidido |
| Fechas | date-fns (locale `es`) | `intl` + `timeago` | Decidido |
| Charts | Recharts (componente Chart de shadcn) | `fl_chart` | Decidido |
| Toasts | sonner (el que usa shadcn) | `toast.dart` / SnackBar | Decidido |
| PDF de recibo | **`jspdf`** (importado de forma `lazy` al pulsar "Imprimir recibo") | `pdf` | Decidido (Fase 7) |
| Tests | Vitest + Testing Library (+ Playwright más adelante si hace falta) | `flutter_test` | Decidido |
| Lint/format | ESLint (typescript-eslint strict) + Prettier (+ plugin de orden de clases Tailwind) | `flutter_lints` + `riverpod_lint` | Decidido |
| Deploy | **Cloudflare Pages** (modo SPA nativo sin `404.html` + `public/_headers`) | Firebase Hosting | Decidido (Fase 13) |

### Enfoque de diseño (decisión del dueño)

El objetivo principal del proyecto es **aprender React + TypeScript**, no clonar el diseño de Flutter
pixel a pixel ni perder tiempo construyendo un design system desde cero. Por eso usamos shadcn/ui como
base práctica para resolver la UI rápido y enfocar el aprendizaje en React.

- **Se usa:** componentes de shadcn tal como los genera el CLI, más bloques oficiales de shadcn cuando
  encajen (p. ej. el bloque de sidebar o el de login).
- **Parecido "a ojo" con Flutter:** mismos colores principales (primario azul, fondos, bordes,
  claro/oscuro), fuente Geist, radio de bordes parecido, misma estructura de pantallas (sidebar +
  topbar, mismas secciones del menú, mismas tablas y formularios).
- **No se hace:** reconstruir el kit propio de `lib/shared/ui/` (AppTable, StatCard, Segmented…), portar
  la escala OKLCH del primario, la densidad ni las sombras/tipografía a medida.
- **Si una pantalla pide algo que shadcn no trae**, primero se combina lo que hay. Un componente
  propio solo cuando se repite en varias pantallas (p. ej. una tarjeta de KPI = `Card` + texto), y
  siempre delgado, construido sobre shadcn.

---

## 3. Arquitectura objetivo

**Qué se usa en el mercado:** la estructura más común en equipos React es **feature-based**
(popularizada por *bulletproof-react*): una carpeta por feature con sus componentes, hooks y llamadas
a la API. Muchos equipos llaman al backend directo desde la feature, sin interfaces de repositorio.

**Qué usamos aquí y por qué:** feature-based **+ una capa de infraestructura con interfaces**
(patrón *repository* / *ports & adapters*). El motivo es que el dueño quiere cambiar Supabase por un
backend propio más adelante. Con esta capa, ese cambio toca una carpeta (`src/infrastructure/`) y
una línea de configuración, no cada pantalla. Es la misma idea que el `core/domain` + `core/data` de
Flutter, sin `Either` (en TS lo normal es lanzar el error y que TanStack Query lo exponga).

```
src/
├── app/                    # Arranque: providers globales, router                   (≈ main.dart + MyApp)
│   ├── providers.tsx       # QueryClientProvider, Toaster, tema                      (≈ ProviderScope)
│   └── router.tsx          # Árbol de rutas + guards                                 (≈ app_router.dart)
├── domain/                 # NO conoce Supabase ni React                             (≈ core/domain + shared/models)
│   ├── patient.ts          #   type Patient + interface PatientsRepository
│   ├── auth.ts             #   type Session, Profile + interface AuthRepository
│   ├── errors.ts           #   AppError (union discriminada)                         (≈ Failure sealed)
│   └── roles.ts            #   ROLES, hasRole
├── infrastructure/         # ÚNICO lugar que conoce el backend                       (≈ core/data)
│   ├── supabase/
│   │   ├── client.ts
│   │   ├── database.types.ts   # Generado desde Supabase (no se edita a mano)
│   │   ├── mappers/            # fila de BD (snake_case) → tipo de dominio           (≈ fromJson/toJson)
│   │   ├── auth.supabase.ts    # implements AuthRepository
│   │   └── patients.supabase.ts# implements PatientsRepository
│   └── index.ts            # Elige la implementación: `export const repositories = {…}`
│                           #   (≈ infrastructure_providers.dart; cambiar de backend = cambiar aquí)
├── components/
│   ├── ui/                 # Generados por shadcn (button, dialog, table…)
│   └── shared/             # Solo composiciones finas sobre shadcn que se repiten (pocas)
├── features/
│   └── patients/
│       ├── queries.ts      # Hooks de TanStack Query que llaman a `repositories.patients`  (≈ providers)
│       ├── components/     # Componentes propios de la feature                       (≈ views/widgets)
│       ├── routes/         # Páginas (las monta el router)                            (≈ *_view.dart)
│       └── schemas.ts      # zod: validación de formularios
├── layouts/                # AuthLayout, DashboardLayout, Sidebar, Topbar             (≈ lib/shared/layouts)
├── lib/                    # query-client.ts, utils.ts (cn), env.ts
├── stores/                 # Zustand: auth, theme, ui                                 (≈ providers globales)
└── main.tsx
```

**Reglas de dependencia**
- `domain/` no importa nada del proyecto (ni React, ni Supabase).
- Solo `infrastructure/` importa `@supabase/supabase-js` o `database.types.ts`. Se refuerza con una
  regla de ESLint (`no-restricted-imports`) para que no se cuele por accidente.
- `features/A` no importa de `features/B`. Lo compartido sube a `domain`, `components/shared` o `stores`.
- Estado del servidor en TanStack Query; Zustand solo para estado de cliente (tema, sidebar,
  carrito del wizard de venta). Mezclar los dos es el error más común viniendo de Riverpod.

**Qué depende de Supabase aunque tengamos la capa** (para el día del backend propio):
- La seguridad por organización/sucursal vive en la **RLS** de Postgres. Un backend propio tiene que
  reimplementarla.
- Las RPC (`create_sale`, `register_payment`…) y Edge Functions pasan a ser endpoints del backend
  nuevo. En el front solo cambia su implementación en `infrastructure/`.

### Equivalencias base (referencia rápida)

| Flutter | React | Idea clave |
|---|---|---|
| `StatelessWidget` | componente función | Una función que devuelve JSX |
| `StatefulWidget` + `setState` | `useState` | Cambiar el estado vuelve a ejecutar la función completa (re-render) |
| `initState` / `dispose` | `useEffect(() => { …; return () => cleanup }, [])` | El array de dependencias decide cuándo se vuelve a ejecutar |
| `didUpdateWidget` | `useEffect` con `[prop]` en las dependencias | |
| `FutureBuilder` / `AsyncValue.when` | `useQuery` → `{ data, isPending, error }` | Con caché, reintentos y refetch incluidos |
| Llamar a un método que muta + `ref.invalidate` | `useMutation` + `queryClient.invalidateQueries` | |
| `ref.watch(provider)` (estado global) | `useStore(selector)` de Zustand | El selector evita re-renders innecesarios (≈ `select` de Riverpod) |
| `InheritedWidget` / `ProviderScope` | Context / `<Provider>` | |
| `TextEditingController` + `Form` | `useForm` (react-hook-form) + zod | |
| `Theme.of(context).extension<DsColors>()` | clases Tailwind (`bg-primary`) leyendo variables CSS | |
| go_router `redirect` | componente guard con `<Navigate>` o `loader` | |
| `ShellRoute` | ruta layout con `<Outlet />` | `Outlet` ≈ el `child` del shell |
| Freezed `copyWith` | spread `{ ...obj, campo: x }` (inmutable por convención) | |
| `sealed class` + `switch` | union discriminada + `switch` con `never` | |
| `abstract class Repo` + `implements` | `interface Repo` + objeto/clase que la cumple | En TS el tipado es estructural: basta con tener la misma forma, no hace falta `implements` (aunque se puede poner) |

### Notas de TypeScript (para quien viene de Dart)

- **Todo el proyecto es TypeScript**, nunca `.js`. TS es JavaScript con tipos: se compila a JS y lo que
  corre en el navegador es JS. Por eso algunos detalles de JS (como el de los números) afectan aunque
  escribamos TS.
- **Diferencia grande con Dart: los tipos de TS desaparecen al compilar.** En Dart, `json['id'] as int`
  revisa el tipo mientras la app corre y lanza un error si no coincide. En TS, `data as Patient` no
  revisa nada: si el backend manda otra cosa, el error sale más tarde y lejos. Por eso los datos que
  llegan de fuera (API, `localStorage`, formularios) se validan con **zod** en los mappers.
- **Números:** en Dart (móvil) `int` tiene 64 bits. En JS solo existe `number` (un `double`), que guarda
  enteros exactos hasta 9 007 199 254 740 991 (16 dígitos). Un id `bigint` de 17 dígitos como
  `12345678901234567` llega como `12345678901234568`: el JSON lo redondea y se lee otro registro.
  Flutter Web ya lo evita pidiendo `id::text`; en React los ids grandes se tipan como `string`.
- `null` y `undefined`: JS tiene dos "vacíos". Con `strict`, `string | null` se trata como `String?`.

---

## 4. Plan de implementación

Cada fase termina con: actualizar este log, resumen de archivos y conceptos, y **parar a esperar aprobación**.

### Fase 1 — Herramientas, Vite, Tailwind, shadcn/ui y tema

1.1 Versión de Node: instalar **fnm** (Windows: `winget install Schniz.fnm`; Mac: `brew install fnm`),
    configurar el shell (`fnm env --use-on-cd`), crear `.node-version` con Node 24 LTS y activar
    pnpm con `corepack enable`. Documentar los pasos para la Mac.
1.2 `pnpm create vite@latest` (plantilla `react-ts`) dentro de `oftal_react`.
1.3 `tsconfig` estricto (`strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`, `exactOptionalPropertyTypes`
    si no estorba) + alias `@/` → `src/`.
1.4 ESLint (typescript-eslint strict, `no-explicit-any: error`, reglas de hooks) + Prettier + plugin Tailwind.
1.5 Tailwind v4 (`@tailwindcss/vite`).
1.6 `shadcn init` y primeros componentes base (button, card, input, label, dialog, dropdown-menu, sonner).
1.7 **Tema (sencillo):** rellenar solo las variables estándar que genera shadcn en `src/index.css`
    (`--background`, `--foreground`, `--primary`, `--card`, `--muted`, `--border`, `--input`, `--ring`,
    `--destructive`, `--sidebar-*`, `--chart-1..5`, `--radius`) con los valores de `DsColors` claro/oscuro.
    Fuente Geist (`@fontsource-variable/geist`). Como mucho, 2 extras si hacen falta para los badges de
    estado (`--success`, `--warning`). Nada de escala tipográfica ni sombras a medida.
1.8 Página de prueba con algunos componentes de shadcn en claro/oscuro para comparar "a ojo" con Flutter.
1.9 `.gitignore`, `.env.example`, `README.md` con cómo correr el proyecto en PC y Mac.
1.10 `git init`, primer commit. El usuario crea el repo en GitHub y conecta el remoto.

### Fase 2 — Dominio, infraestructura (Supabase), auth y patrón de datos

2.1 `src/lib/env.ts`: validar `import.meta.env` con zod (≈ `AppEnviroment.isConfigured`, con
    pantalla de "falta configuración").
2.2 `src/domain/`: tipos de dominio traducidos de los modelos Dart (`PatientModel` → `Patient`, etc.),
    con nombres en inglés y camelCase, independientes de la BD. Interfaces de repositorio
    (≈ `core/domain/repositories`). `AppError` (≈ `Failure`), `roles.ts` (`ROLES`, `hasRole`, `ROLE_LABELS`).
2.3 `src/infrastructure/supabase/`: generar `database.types.ts` desde el esquema de dev (solo lectura
    del esquema; script `pnpm db:types`), cliente tipado `createClient<Database>()`, mappers con zod
    (fila snake_case → dominio; ≈ `fromJson`/`toJson` de json_serializable). Incluye la regla de ids como texto.
2.4 `AuthRepository` + implementación Supabase: `signIn`, `signOut`, `getCurrentSession`,
    `onSessionChange`, `getProfile` (`perfiles`). Más `verifyCredentials(email, password, minRole)`
    para el diálogo de supervisor (cliente temporal sin persistencia).
2.5 `src/infrastructure/index.ts`: el objeto `repositories` que elige las implementaciones
    (≈ `infrastructure_providers.dart`). Regla ESLint `no-restricted-imports` para Supabase fuera de
    `infrastructure/`.
2.6 `stores/auth-store.ts` (Zustand): `status: 'checking' | 'authenticated' | 'unauthenticated'`,
    sesión + perfil, usando solo `repositories.auth` (≈ `authProvider`).
2.7 `QueryClient` con defaults (staleTime, retry, errores globales a toast).
2.8 Patrón de referencia: una feature pequeña de punta a punta (p. ej. sucursales: dominio →
    repositorio Supabase → query hook) para fijar la plantilla que siguen las demás.
2.9 Tests con Vitest: mappers, `hasRole` y un repositorio falso en memoria (demuestra que la UI no
    depende de Supabase).

### Fase 3 — Navegación y layouts

3.1 Router con las mismas URLs; splash, 404, redirect `/dashboard/settings` → `/dashboard`.
3.2 Guards: `RequireAuth`, `RedirectIfAuthenticated`, `RequireRole(minRole)` (≈ el `redirect` de go_router).
3.3 `AuthLayout`, `DashboardLayout` (sidebar 256/64 px colapsable, topbar 64 px, contenido máx. 1600 px),
    `dashboard-nav.ts` con secciones y roles, título y descripción por página (`pageData`).
3.4 Responsive: sidebar como `Sheet` en móvil (≈ `responsive.dart` + breakpoints).
3.5 Menú de usuario (perfil, logout) y toggle de tema.
3.6 Code-splitting por ruta (`lazy`), algo que Flutter Web no hace igual.

### Fase 4 — Login + Apariencia (modo claro/oscuro)

- Login con react-hook-form + zod; errores de Supabase traducidos.
- `stores/theme-store.ts` (Zustand `persist`): modo claro/oscuro/sistema (patrón estándar de shadcn,
  clase `dark` en `<html>`).
- Pantalla Apariencia con ese selector. El selector de color primario y la densidad de Flutter no
  se portan (opcional al final, si queda tiempo).

### Fase 5 — Dashboard

- RPC `dashboard_summary` / `dashboard_activity`, KPIs con `Card`, `Skeleton`, `Chart` de shadcn, filtro de periodo.

### Fase 6 — Pacientes

- Buscar paciente (búsqueda con debounce, `escape_like`, paginación, archivados).
- Ficha del paciente (`/:id`): datos, revisiones/recetas (`Table` de shadcn; campos de medida como en `measure_fields`), ventas y pagos.
- Diálogo agregar/editar paciente, agregar/editar medida (formulario grande con zod), ciclo de vida
  (Edge Function `patients-lifecycle`).

### Fase 7 — Nueva venta

- Wizard de 3 pasos con estado en Zustand (≈ `sell_provider`), productos (resinas/armazones),
  descuento con autorización (`authorize-discount` + diálogo de supervisor (`Dialog` de shadcn) con cliente temporal sin
  persistencia), RPC `create_sale`, recibo PDF.

### Fase 8 — Historial de ventas

- Lista + filtros (incluye vendedor, `sale_sellers`), detalle, abono (`register_payment`), cambio de
  fecha (permiso por vendedor), eliminar (`delete-sale`).

### Fase 9 — Egresos

- CRUD de egresos y categorías.

### Fase 10 — Inventario

- Resinas y armazones (tabla, alta/edición, `remove_mount` / `remove_resin`).

### Fase 11 — Reportes

- Ingresos y egresos (`payments_report`), ventas por vendedor (+ detalle `/:name`).

### Fase 12 — Administración

- Funcionalidades (`app_config`, permisos por vendedor), Sucursales (`crear_sucursal` / `editar_sucursal`),
  Auditoría (`audit_logs_stats`), Usuarios (Edge Function `megadmin-users`).

### Fase 13 — Calidad y deploy

- Revisión de accesibilidad, bundle y errores; Playwright para flujos críticos (login, venta).
- Deploy en Cloudflare Pages o Vercel: rewrite SPA, variables de entorno, previews por rama.
- Registrar en Supabase las URLs del dominio nuevo (Auth → URL Configuration).

---

## 5. Preguntas abiertas

1. ~~**Router:** React Router v7 (default) o TanStack Router.~~ Decidido en Fase 3: **React Router** (`react-router 8.5.3`, misma API que v7, modo data con `createBrowserRouter` + `lazy`).
2. ~~**Deploy:** Cloudflare Pages o Vercel. Decidir en la Fase 13 (no afecta al código).~~ Decidido en Fase 13: **Cloudflare Pages**.

## 6. Notas de seguridad

- Toda variable `VITE_*` termina en el bundle público. Solo va la **publishable/anon key**, nunca la
  `service_role`. La seguridad real es la RLS de Supabase, igual que en Flutter.
- `.env.local` nunca se sube a git; `.env.example` sí, con valores de ejemplo.

---

## Bitácora

### 2026-11-28 — Fase 0: análisis y plan (PC Windows)

**Archivos creados**
- `oftal_react/MIGRATION_LOG.md` (este archivo).
- `oftal_react/AGENTS.md`: instrucciones para cualquier agente (Claude Code, Antigravity…).
- `oftal_react/CLAUDE.md`: solo importa `AGENTS.md` (Claude Code lee `CLAUDE.md` al arrancar).

**Análisis hecho** (sin escribir código): `lib/` completo por estructura; a fondo `main.dart`,
`app_enviroment.dart`, auth (`auth_provider`, `auth_state`, `authorization_service`), `failures.dart`,
router (`app_router.dart`, `router_name.dart`, `dashboard_nav.dart`), DI (`infrastructure_providers.dart`),
tema (`ds_colors.dart`, `app_tokens.dart`, `primary_scale.dart`), modelos `patient` y `profile`,
`MODULOS.md`, `docs/paridad-angular/01-mapeo-esquema.md` y `02-diseno-y-pantallas.md`.

**Decisiones**
- Nombre `oftal_react`, repo propio. Git se inicializa al final de la Fase 1.
- Rama fuente: `oftal_web` @ `feature/paridad-angular` (último commit visto: `39bf86d`).
- Mismo Supabase (dev `dqofpmpyxumkzlsqcjri`), esquema nuevo en snake_case.
- fnm + `.node-version` como equivalente de fvm. pnpm con corepack.
- `AGENTS.md` como fuente única de instrucciones; `CLAUDE.md` solo lo importa.
- ~~Arquitectura feature-based, sin capa domain/repository~~ (cambiado el mismo día, ver la siguiente entrada).
- ~~Auth: confiar en la sesión de supabase-js~~ (ahora va detrás de `AuthRepository`).

**Entorno de la PC:** Node 24.18.0 global, npm 12; sin fnm ni pnpm todavía.

**Siguiente paso exacto:** con aprobación, Fase 1 paso 1.1 (instalar fnm, `.node-version`, corepack/pnpm).

### 2026-11-28 — Fase 0 (ajustes del dueño) (PC Windows)

**Archivos modificados:** `MIGRATION_LOG.md`, `AGENTS.md`.

**Decisiones**
- **Sin Angular.** Única referencia: `oftal_web`. Los tokens de diseño salen de `ds_colors.dart` /
  `app_tokens.dart` de Flutter. Proyecto React desde cero.
- **Backend reemplazable.** Se añade `src/domain/` (tipos + interfaces) y `src/infrastructure/`
  (implementación Supabase + wiring). Supabase prohibido fuera de `infrastructure/` (regla ESLint).
  Auth detrás de `AuthRepository`. Equivale a `core/domain` + `core/data` de Flutter, sin `Either`.
- **Flutter en paralelo:** React no toca esquema, RPC ni Edge Functions; solo usa datos.
- **Solo TypeScript.** Añadidas "Notas de TypeScript" (tipos que desaparecen al compilar → zod en la
  frontera; ids `bigint` como `string`).

**Siguiente paso exacto:** con aprobación, Fase 1 paso 1.1 (instalar fnm, `.node-version`, corepack/pnpm).

### 2026-11-28 — Fase 0 (enfoque de diseño) (PC Windows)

**Archivos modificados:** `MIGRATION_LOG.md`, `AGENTS.md`.

**Decisión:** no se clona el diseño de Flutter. Se usan componentes de shadcn/ui tal como vienen, para
aprender la librería, con un parecido "a ojo" (colores principales de `DsColors`, Geist, radio,
misma estructura de pantallas). No se porta el kit `lib/shared/ui/`, ni la escala OKLCH, ni la
densidad, ni el selector de color primario. Ver "Enfoque de diseño" en la sección 2.

**Siguiente paso exacto:** con aprobación, Fase 1 paso 1.1 (instalar fnm, `.node-version`, corepack/pnpm).

### 2026-11-28 — Cierre de la planificación (PC Windows, Claude Code)

**Archivos modificados:** `AGENTS.md`, `MIGRATION_LOG.md`.

**Decisiones**
- La planificación se hizo con Claude Code; la ejecución sigue con **Antigravity**. Las reglas viven
  en `AGENTS.md` (válido para ambos) y el contexto en este log.
- Casos de diseño dudosos: el agente propone 2 o 3 opciones con criterio de diseñador senior
  (jerarquía, datos densos, accesibilidad, consistencia, móvil), recomienda una y espera la elección.
  Regla en `AGENTS.md`.

**Siguiente paso exacto:** Fase 1 paso 1.1 (instalar fnm, `.node-version` con Node 24 LTS, `corepack enable`).
La carpeta aún no es repo git; el `git init` está en el paso 1.10.

### 2026-11-28 — Fase 1: herramientas, Vite, Tailwind v4, shadcn/ui y tema (PC Windows, Antigravity)

**Entorno configurado**
- `fnm 1.39.0`, Node `v24.22.3` (`.node-version` fijado en `24`), `pnpm 12.23.0` (`packageManager` en `package.json` vía Corepack).
- Perfil de PowerShell (`$PROFILE`) configurado con `fnm env --use-on-cd --shell powershell | Out-String | Invoke-Expression`. Pasos para Mac documentados en `README.md`.

**Archivos creados / actualizados**
- Config base: `.node-version`, `package.json`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `vite.config.ts`, `eslint.config.ts`, `.prettierrc`, `.prettierignore`, `components.json`, `index.html`, `.gitignore`, `.env.example`, `README.md`.
- Tema y arranque: `src/index.css` (Tailwind v4 + `@fontsource-variable/geist` + variables estándar de shadcn mapeadas desde `DsColors.light`/`DsColors.dark`, `--radius: 0.5rem`, y 2 extras `--success`/`--warning`), `src/main.tsx`, `src/lib/utils.ts`.
- Componentes shadcn/ui (`radix-nova`, Radix UI + Lucide): `src/components/ui/` (`button`, `card`, `input`, `label`, `dialog`, `dropdown-menu`, `sonner`, `badge`).
- Página de prueba: `src/App.tsx` (selector claro/oscuro, swatches de tokens y gráficas, botones, badges, diálogo, dropdown, formulario controlado, toasts Sonner), con comentarios comparativos React ↔ Flutter.

**Decisiones técnicas de la fase**
- `create-vite 9.4` instaló `typescript 7.0.2` y `oxlint`. Se reemplazó `oxlint` por ESLint `10.15` + Prettier (según plan) y se fijó `typescript ^6.0.0` (`6.0.3`) porque `typescript-eslint 8.74` aún requiere la API de TS 6 (cero warnings de peer dependencies).
- En `tsconfig.app.json` se activaron `strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`, `noUnusedLocals`, `noUnusedParameters`, `erasableSyntaxOnly` y `noFallthroughCasesInSwitch`. Se omitió `exactOptionalPropertyTypes` para evitar fricción con las props opcionales de Radix/shadcn.
- En `src/components/ui/sonner.tsx` se quitó `next-themes` (propio de Next.js) y se desinstaló el paquete; `Toaster` recibe `theme` por prop (en Fase 4 se conectará a `stores/theme-store.ts`).

**Verificación**
- `pnpm lint`, `pnpm format:check` y `pnpm build` pasando sin errores ni advertencias.
- `git init -b main` + primer commit local realizado.

**Siguiente paso exacto:** con aprobación del dueño (y opcionalmente tras conectar el remoto en GitHub), iniciar Fase 2 paso 2.1 (`src/lib/env.ts` con zod + `src/domain/` + `src/infrastructure/supabase/`).

### 2026-11-28 — Aclaración de objetivo (PC Windows, Antigravity)

- **Aclaración del dueño:** el objetivo del proyecto es **aprender React + TypeScript**, no aprender shadcn/ui. Se mantiene el uso de shadcn/ui tal como viene únicamente como herramienta práctica para avanzar en UI sin reconstruir `lib/shared/ui/` de Flutter y concentrar el esfuerzo y las explicaciones en React. Actualizados `AGENTS.md` y `MIGRATION_LOG.md`.

### 2026-11-28 — Fase 2: dominio, infraestructura (Supabase), auth y patrón de datos (PC Windows, Antigravity)

**Dependencias instaladas**
- Runtime: `zod 4.6.7`, `@supabase/supabase-js 2.119.2`, `zustand 5.1.0`, `@tanstack/react-query 5.108.4`.
- Dev/Test: `@tanstack/react-query-devtools 5.108.4`, `vitest 5.1.2`, `@testing-library/react 16.3.3`, `@testing-library/jest-dom 8.0.0`, `jsdom 31.0.1`.

**Archivos creados / actualizados**
- Entorno (2.1): `src/lib/env.ts` (validación zod de `import.meta.env`), `src/components/shared/MissingConfigScreen.tsx` (pantalla de falta configuración equivalente a `AppEnviroment.isConfigured`).
- Dominio puro sin dependencias (2.2): `src/domain/` (`errors.ts` con `AppError` unión discriminada + `AppException` + switch exhaustivo `never`; `roles.ts` con `ROLES`, `UserRole`, `ROLE_LABELS`, `hasRole`, `isUserRole`; `auth.ts`, `branch.ts`, `patient.ts`, `review.ts`, `sale.ts`, `inventory.ts`, `finance.ts`, `dashboard.ts`, `index.ts`). Todos los IDs `bigint` tipados como `string`.
- Infraestructura Supabase (2.3–2.5): `src/infrastructure/supabase/database.types.ts` (tipos de esquema dev; script `pnpm db:types` agregado a `package.json` para regenerar en vivo cuando el usuario haga `pnpm dlx supabase login` con la cuenta dueña de `optinova-db`), `client.ts` (cliente lazy tipado + `createEphemeralSupabaseClient()` con `persistSession: false` para autorización de supervisor), `error-mapper.ts`, `mappers/` (`profile.mapper.ts`, `branch.mapper.ts`, `patient.mapper.ts` con `PATIENT_COLUMNS` usando `id:id::text`), `auth.supabase.ts`, `branches.supabase.ts`, y `src/infrastructure/index.ts` (`repositories`).
- Regla ESLint `no-restricted-imports` en `eslint.config.ts`: prohíbe importar `@supabase/supabase-js` o `infrastructure/supabase/*` fuera de `src/infrastructure/`.
- Estado y proveedores (2.6–2.7): `src/stores/auth-store.ts` (Zustand, fábrica `createAuthStore(authRepo)` + `useAuthStore`, sin delay artificial de 1 s), `src/lib/query-client.ts` (`staleTime: 60s`, retry selectivo con `isRetryableError`, toasts globales en `QueryCache`/`MutationCache`), `src/app/repositories-context.ts`, `src/app/RepositoriesProvider.tsx`, `src/app/providers.tsx` (`AppProviders`), actualización de `src/main.tsx`.
- Feature de referencia de punta a punta (2.8): `src/features/branches/` (`schemas.ts`, `queries.ts` con `branchKeys` + `useBranchesQuery` + `useCreateBranchMutation` + `useUpdateBranchMutation`, `components/BranchesPreviewCard.tsx`).
- Tests Vitest (2.9): `vitest.config.ts`, `src/test/setup.ts`, `src/domain/__tests__/roles.test.ts`, `src/lib/__tests__/env.test.ts`, `src/infrastructure/supabase/mappers/__tests__/mappers.test.ts`, `src/stores/__tests__/auth-store.test.ts`, `src/features/branches/__tests__/branches-preview.test.tsx` (con repositorios falsos en memoria, probando que la UI no depende de Supabase).

**Notas técnicas**
- El servidor MCP de Supabase conectado en este equipo corresponde a otra cuenta (`dhyana-web`), por lo que `database.types.ts` se generó inicialmente fiel a `oftal_web/docs/paridad-angular/01-mapeo-esquema.md` y `oftal_web/lib/`; queda listo `pnpm db:types` para sobreescribirlo desde `optinova-db` tras `pnpm dlx supabase login`.
- Se separaron `repositories-context.ts` (Context + hook `useRepositories`) y `RepositoriesProvider.tsx` (componente) para cumplir `react-refresh/only-export-components` y mantener Fast Refresh intacto.

**Verificación**
- `pnpm lint`, `pnpm format:check`, `pnpm test` (5 archivos, 17 tests) y `pnpm build` pasando con 0 errores y 0 advertencias.

**Siguiente paso exacto:** con aprobación del dueño y confirmación de router (React Router v7 por defecto vs TanStack Router), iniciar Fase 3 paso 3.1 (router, guards y layouts).

### 2026-11-29 — Fase 3: navegación, guards y layouts (MacBook, Antigravity)

**Decisión de router**
- Se eligió **React Router** (`react-router 8.5.3`, continuación directa de la API v7) en modo data (`createBrowserRouter` + `RouterProvider` + `lazy` por ruta). Mantiene un modelo mental casi 1-a-1 con `go_router` de Flutter (`<Outlet />` ≈ `child` de `ShellRoute`, `<Navigate replace />` ≈ `redirect`, `createMemoryRouter` para tests) y ofrece code-splitting automático por pantalla sin plugins de generación de código.

**Dependencias y componentes shadcn añadidos**
- Runtime: `react-router 8.5.3`.
- shadcn/ui (`src/components/ui/`): `sheet`, `tooltip`, `separator`, `skeleton`, `avatar`.

**Archivos creados / actualizados**
- Rutas y guards (3.1–3.2):
  - `src/app/routes.ts`: constantes `ROUTES` con las mismas URLs de `RouterName` en Flutter (incluye helpers `patientDetail(id)` y `sellerSales(name)`).
  - `src/app/guards.tsx`: `SplashRoute` (`/`), `RequireAuth`, `RedirectIfAuthenticated` y `RequireRole(minRole)`. Durante `status === 'checking'` se muestra `SplashScreen` sin perder la URL solicitada.
  - `src/app/router.tsx`: `appRoutes` + `router = createBrowserRouter(appRoutes)` con redirect `/dashboard/settings` → `/dashboard`, fallback 404 (`*`) y `HydrateFallback: SplashScreen`.
  - `src/app/providers.tsx` y `src/App.tsx`: `AppLifecycle` inicializa `useAuthStore` al arrancar (`useEffect`), sincroniza `.dark` en `<html>` con `useThemeStore` (incluyendo cambios de `prefers-color-scheme`), conecta `theme` al `<Toaster>`, envuelve con `<TooltipProvider>` y monta `<RouterProvider router={router} />`.
- Navegación, stores y layouts (3.3–3.5):
  - `src/layouts/dashboard-nav.ts`: `DASHBOARD_NAV` (5 secciones con mismos íconos y `minRole` que Flutter), `isNavItemActive`, `getVisibleNavSections` y `getPageMeta` (≈ `pageData`).
  - `src/stores/ui-store.ts`: Zustand `persist` (`optinova.ui`) para preferencia `sidebarCollapsed` en escritorio ancho.
  - `src/stores/theme-store.ts`: Zustand `persist` (`optinova.theme`) con `'light' | 'dark' | 'system'` y `toggleLightDark` (listo para ampliar en la pantalla de Apariencia de Fase 4).
  - `src/hooks/use-media-query.ts`: hook con `useSyncExternalStore` para breakpoints `≥1280 px` y `≥768 px`.
  - `src/layouts/AuthLayout.tsx`: panel de marca con motivo de lente SVG (solo tokens CSS) + columna derecha de 560 px con `<Outlet />`.
  - `src/layouts/Sidebar.tsx`: sidebar 256 px / 64 px con `NavLink`, indicador activo de 3 px y `Tooltip` en modo colapsado.
  - `src/layouts/Topbar.tsx`: barra fija de 64 px con botón de menú, título/descripción, pill de sucursal, toggle de tema y `DropdownMenu` de usuario (perfil, enlace a Apariencia y cerrar sesión con limpieza de `QueryClient`).
  - `src/layouts/DashboardLayout.tsx`: composición responsive (escritorio ancho colapsable, tablet rail 64 px + `Sheet`, móvil `Sheet`), contenido `max-w-[1600px]` y `<Suspense fallback={<RouteSkeleton />}>`.
  - Componentes compartidos: `src/components/shared/BrandMark.tsx`, `SplashScreen.tsx`, `NotFoundPage.tsx`, `RouteSkeleton.tsx`, `ComingSoonPage.tsx`.
- Code-splitting por ruta (3.6): 17 módulos lazy en `src/features/*/routes/` (`LoginPage`, `DashboardPage`, `SearchPatientPage`, `PatientDetailPage`, `SellPage`, `SalesHistoryPage`, `ExpensesPage`, `AppearancePage`, `ResinsPage`, `MountsPage`, `PaymentsReportPage`, `SalesBySellerPage`, `SellerSalesPage`, `FeaturesPage`, `BranchesPage` —reutilizando `BranchesPreviewCard` de Fase 2—, `AuditLogsPage`, `UsersManagementPage`). En `pnpm build` cada pantalla genera su chunk JS independiente.
- Tests Vitest: `src/layouts/__tests__/dashboard-nav.test.ts` (3 tests) y `src/app/__tests__/router-guards.test.tsx` (8 tests: splash, redirects auth/settings, `RequireRole`, `:id`, 404, sidebar por rol, toggle tema, colapso y `Sheet` móvil).

**Verificación**
- `pnpm format:check`, `pnpm lint`, `pnpm test` (7 archivos, 28 tests) y `pnpm build` (17 chunks de ruta generados) pasando con 0 errores y 0 advertencias.

**Siguiente paso exacto:** con aprobación del dueño, iniciar **Fase 4** (Login con `react-hook-form` + `zod` + errores traducidos, y pantalla de Apariencia con selector claro/oscuro/sistema conectado a `stores/theme-store.ts`).

### 2026-11-29 — Fase 4: Login + Apariencia (MacBook, Antigravity)

**Dependencias instaladas**
- Runtime: `react-hook-form 7.92.0`, `@hookform/resolvers 7.0.9`.

**Archivos creados / actualizados**
- Login (`react-hook-form` + `zod`):
  - `src/features/auth/schemas.ts`: `loginSchema` (correo recortado + formato válido, contraseña mínima de 6 caracteres) y tipo inferido `LoginFormValues`.
  - `src/features/auth/routes/LoginPage.tsx`: formulario completo dentro de `AuthLayout` con `useForm` + `zodResolver`, toggle mostrar/ocultar contraseña, alerta inline accesible (`role="alert"`) usando `setError('root', ...)`, estado de carga (`isSubmitting`), toast de confirmación y redirección automática vía `RedirectIfAuthenticated`.
  - `src/infrastructure/supabase/error-mapper.ts`, `src/infrastructure/supabase/auth.supabase.ts`, `src/infrastructure/supabase/mappers/profile.mapper.ts` y `src/infrastructure/supabase/database.types.ts`: ampliación de traducciones al español para errores de Supabase Auth; ajuste de `fetchProfile` a `from('perfiles').select('*')` (igual que Flutter) tomando `email` desde la sesión de `auth.users` (ya que `public.perfiles` no tiene columna `email`).
- Tema y Apariencia:
  - `src/stores/theme-store.ts`: validación con `zod` al rehidratar `localStorage` (`optinova.theme`) para caer de forma segura a `'system'` si el almacenamiento está corrupto.
  - `src/features/appearance/routes/AppearancePage.tsx`: selector accesible (`radiogroup`) con Claro / Oscuro / Sistema, indicador del tema resuelto cuando está en Sistema y tarjeta de vista previa (botones, input, badges, montos y tabla de muestra).
- Tests Vitest:
  - `src/features/auth/__tests__/login-page.test.tsx` (4 tests: validación zod, visibilidad de contraseña, envío con correo recortado y error de auth inline).
  - `src/infrastructure/supabase/__tests__/error-mapper.test.ts` (2 tests: traducción de `AuthApiError` y mapeo de PostgREST/red/Zod).
  - `src/features/appearance/__tests__/appearance-page.test.tsx` (1 test: cambio Claro/Oscuro/Sistema, clase `.dark` en `<html>` y persistencia en `localStorage`).
  - Ajuste en `src/app/__tests__/router-guards.test.tsx` para el título final `Inicia sesión`.

**Verificación**
- `pnpm format:check`, `pnpm lint`, `pnpm test` (10 archivos, 35 tests) y `pnpm build` pasando con 0 errores y 0 advertencias.
- Prueba manual en vivo contra **`optinova-db`** (`dqofpmpyxumkzlsqcjri`): inicio de sesión real y entrada al `DashboardLayout` verificados correctamente. (Recordatorio multi-máquina: `.env.local` no se sube a Git; en cada máquina debe apuntar a `dqofpmpyxumkzlsqcjri` igual que `oftal_web/env/dev.json`, nunca a `oftal-test-web`).

**Siguiente paso exacto:** iniciar **Fase 5 — Dashboard** (RPC `dashboard_summary` y `dashboard_activity`, KPIs con `Card`, `Skeleton`, `Chart` de shadcn/Recharts y filtro de periodo).

### 2026-11-30 — Fase 5: Dashboard (MacBook, Antigravity)

**Dependencias y componentes shadcn añadidos**
- Runtime: `date-fns 4.4.0`, `recharts` (instalado por shadcn `chart`).
- shadcn/ui (`src/components/ui/`): `chart`, `tabs`, `select`.

**Archivos creados / actualizados**
- Dominio y utilidades:
  - `src/domain/dashboard.ts`: `DashboardRepository`, `DashboardSummaryParams`, `DASHBOARD_PERIODS`, `getDashboardPeriodMeta`, `getKpiVariation`, `getDashboardScopeLabel`, `getLowStockItemName`.
  - `src/domain/finance.ts`: `PAYMENT_METHODS`, `PAYMENT_METHOD_LABELS`, `getPaymentMethodLabel`.
  - `src/lib/format.ts`: `formatCurrency` (`S/. 4,870.50`), `pluralizeSales`, `pluralizeUnits`, `formatShortDate`, `formatDateTime`, `formatMonthName`, `formatWeekdayDay` con `date-fns` (`es`).
- Infraestructura Supabase:
  - `src/infrastructure/supabase/database.types.ts`: firmas de las RPC `dashboard_summary` y `dashboard_activity`.
  - `src/infrastructure/supabase/mappers/dashboard.mapper.ts`: mappers con `zod` (`mapDashboardSummaryToDomain`, `mapDashboardActivityToDomain`) con coerción segura de `numeric` y preservación de IDs `bigint` como `string`.
  - `src/infrastructure/supabase/dashboard.supabase.ts` y `src/infrastructure/index.ts`: `supabaseDashboardRepository` (usando `p_tz: 'America/Lima'`) registrado en `repositories.dashboard`.
- Feature `src/features/dashboard/`:
  - `queries.ts`: `dashboardKeys`, `useDashboardSummaryQuery` (con `placeholderData: keepPreviousData` para atenuar el resumen anterior sin condiciones de carrera), `useDashboardActivityQuery` (`enabled: isAdmin`) y `useDashboardBranchesQuery` (`enabled: isAdmin`, usando `repositories.branches` sin importar de `features/branches`).
  - `components/DashboardHeader.tsx`: saludo por hora de Lima, alcance, `Tabs` de periodo (`Hoy` / `7 días` / `Mes`) y `Select` de sucursal para `admin+`.
  - `components/KpiCards.tsx`: tarjetas KPI con `Card` de shadcn, badge de variación porcentual y sparkline SVG ligero.
  - `components/SalesByDayChart.tsx` y `components/DonutBreakdownCard.tsx`: gráficas de barras y donut con Recharts + `ChartContainer` / `ChartTooltip` de shadcn usando los tokens `--chart-1..5`.
  - `components/CollectionsCard.tsx`, `RecentSalesCard.tsx`, `QuickActionsAndStock.tsx`, `RankingsSection.tsx`, `RecentActivityCard.tsx` y `DashboardSkeleton.tsx`.
  - `routes/DashboardPage.tsx`: composición completa responsive con banner de error + reintentar y render condicional por rol (`income`, `paymentMethods`, `sellerRanking`, `expensesMonth`, `activity`).
- Tests Vitest:
  - `src/test/setup.ts`: polyfill de `ResizeObserver` para Recharts en jsdom.
  - `src/infrastructure/supabase/mappers/__tests__/dashboard-mapper.test.ts` (3 tests).
  - `src/features/dashboard/__tests__/dashboard-page.test.tsx` (3 tests: admin completo + cambio de periodo, restricciones de vendedor sin disparar `dashboard_activity`, y error + reintentar).
  - Actualización de stubs de `Repositories` en `branches-preview.test.tsx` y `router-guards.test.tsx`.

**Verificación**
- `pnpm format:check`, `pnpm lint`, `pnpm test` (12 archivos, 41 tests) y `pnpm build` pasando con 0 errores y 0 advertencias.

**Siguiente paso exacto:** con aprobación del dueño, iniciar **Fase 6 — Pacientes** (buscar paciente con debounce, `escape_like`, paginación, archivados, ficha `/:id`, diálogos de alta/edición de paciente y medida con zod, y ciclo de vida `patients-lifecycle`).

### 2026-11-30 — Fase 6: Pacientes (MacBook, Antigravity)

**Componentes shadcn añadidos**
- `src/components/ui/`: `table`, `textarea`, `alert-dialog`.

**Archivos creados / actualizados**
- Dominio y utilidades:
  - `src/lib/escape-like.ts`: `escapeLike` (doble barra para `.ilike()`) y `escapeLikeInOr` (barra simple para `.or()`).
  - `src/hooks/use-debounce.ts`: `useDebouncedValue(value, 300)` con limpieza en `useEffect`.
  - `src/domain/patient.ts` y `src/domain/review.ts`: interfaces `PatientsRepository`, `ReviewsRepository`, tipos de paginación, ciclo de vida (`PatientLifecycleTier`, `PatientLifecycleStatus`, `PatientLifecycleOutcome`) y campos de medida (`ReviewMeasureFields`).
- Infraestructura Supabase:
  - `src/infrastructure/supabase/database.types.ts`: IDs `bigint` de `pacientes`, `revisiones` y `ventas.paciente_id` tipados como `string | number` para filtrar e insertar sin `Number(id)` y preservar precisión exacta de 17+ dígitos.
  - `src/infrastructure/supabase/mappers/`: `review.mapper.ts` (`REVIEW_COLUMNS` con `id:id::text, paciente_id:paciente_id::text`), `sale.mapper.ts` (`SALE_COLUMNS` con `paciente_id:paciente_id::text`) y `payment.mapper.ts` (`perfiles(nombre)` como objeto o arreglo).
  - `src/infrastructure/supabase/patients.supabase.ts`, `reviews.supabase.ts` e `infrastructure/index.ts`: implementación completa (`searchTable` multi-palabra con `escapeLike` + `count: 'exact'`, `getById` con `archivado_en`, `create`/`update` detectando 0 filas por RLS, `resolveLifecycle`/`applyLifecycle`/`restore` vía Edge Function `patients-lifecycle` con extracción de `{ error }` de `FunctionsHttpError`, `getSales`, `getPayments` con `ventas!inner(paciente_id)` y CRUD de `revisiones`).
- Feature `src/features/patients/`:
  - `schemas.ts`: esquemas `zod` para crear paciente (teléfono 6–15 dígitos), editar paciente (sin bloquear teléfonos legados), formulario completo de medida/revisión (27 campos + fecha) y credenciales de supervisor.
  - `queries.ts`: hooks `usePatientsTableQuery`, `usePatientDetailQuery`, `usePatientReviewsQuery`, `usePatientSalesQuery`, `usePatientPaymentsQuery`, `usePatientBranchesQuery` y mutaciones con invalidación dirigida de caché.
  - `hooks/use-patient-lifecycle.ts` y `components/PatientLifecycleDialog.tsx`: flujo completo `none` / `reviews` (autorización de supervisor para vendedor) / `sales` (archivar solo `admin+`) / restaurar.
  - `components/PatientFormDialog.tsx`: alta/edición con `react-hook-form`, `Controller` para `Select`, y sucursales abiertas + sucursal actual.
  - `components/MeasureFormDialog.tsx`: formulario completo de medida con tabla Rx (`ESF`/`CIL` con pasos ±0.25 y normalización al perder foco) y secciones Consulta, Graduación, OD, OI y Datos adicionales.
  - `components/ReviewCard.tsx`: vista de receta/revisión con tabla Rx de shadcn y tablas de lentes de contacto y agudeza visual.
  - `routes/SearchPatientPage.tsx` y `routes/PatientDetailPage.tsx`: pantallas completas conectadas al router lazy.
- Tests Vitest:
  - `src/test/fake-repositories.ts`: fábrica compartida `createFakeRepositories` para desacoplar todos los tests de la lista de repositorios.
  - `src/lib/__tests__/escape-like.test.ts` (2 tests), `src/infrastructure/supabase/mappers/__tests__/patients-mappers.test.ts` (3 tests) y `src/features/patients/__tests__/patients-flow.test.tsx` (2 tests: listado + debounce + alta validada con zod; ficha + tabla Rx + medida ±0.25 + autorización de supervisor para vendedor).

**Verificación**
- `pnpm format:check`, `pnpm lint`, `pnpm test` (15 archivos, 48 tests) y `pnpm build` pasando con 0 errores y 0 advertencias.

**Siguiente paso exacto:** con aprobación del dueño, iniciar **Fase 7 — Nueva venta** (wizard de 3 pasos en Zustand, productos resinas/armazones, descuento con `authorize-discount` + diálogo de supervisor con cliente temporal sin persistencia, RPC `create_sale` y recibo PDF).

### 2026-11-30 — Fase 7: Nueva venta (MacBook, Antigravity)

**Dependencias instaladas**
- Runtime: `jspdf 4.2.1` (elegido sobre `@react-pdf/renderer` por compatibilidad nativa con React 19/Vite, soporte directo de recibo térmico de 80 mm e importación dinámica `lazy` de 0 KB hasta imprimir).

**Archivos creados / actualizados**
- Dominio e infraestructura:
  - `src/domain/inventory.ts` y `src/domain/sale.ts`: contratos `MountsRepository`, `ResinsRepository`, `SalesRepository` y tipos `CreateSaleLineInput`, `CreateSaleInput`, `AuthorizeDiscountInput`.
  - `src/infrastructure/supabase/database.types.ts`: tabla `sucursal_config`, RPC `create_sale` y `armazones.id: string | number`.
  - `src/infrastructure/supabase/mappers/inventory.mapper.ts` (`MOUNT_COLUMNS` con `id:id::text`, `RESIN_COLUMNS`), `inventory.supabase.ts`, `sales.supabase.ts` (`create_sale`, `vendedores`, `sucursal_config`, Edge Function `authorize-discount`) e `infrastructure/index.ts`.
- Estado de cliente y componente compartido:
  - `src/stores/sell-store.ts`: store Zustand (`useSellStore`) para el borrador del wizard (≈ `@Riverpod(keepAlive: true) Sell` — sobrevive cambios de pantalla sin perder el carrito, controla stock restante de armazones y resetea descuento/abono al modificar el carrito).
  - `src/components/shared/SupervisorAuthDialog.tsx`: diálogo reutilizable de autorización de supervisor sobre shadcn `Dialog` + `react-hook-form` + `zod`.
- Feature `src/features/sell/`:
  - `queries.ts`: hooks de TanStack Query para búsqueda de pacientes, revisiones Rx, armazones, resinas, vendedores, sucursales, política de descuentos y mutaciones (`authorizeDiscount`, `createSale`, alta rápida de paciente).
  - `receipt-pdf.ts`: `downloadSaleReceiptPdf` con `await import('jspdf')` generando recibo térmico de 80 mm idéntico a `ReceiptPdfService`.
  - `components/PatientStep.tsx` (Paso 1 + alta rápida + tabla Rx más reciente), `ProductsStep.tsx` (Paso 2 + catálogo paginado Armazón/Resina + steppers de cantidad + carrito), `CheckoutStep.tsx` (Paso 3 + precios editables + descuento con autorización de supervisor + 6 métodos de pago), `SaleDialogs.tsx` (`SalePreviewDialog` estilo ticket + `SaleCreatedDialog` con descarga PDF) y `routes/SellPage.tsx`.
- Tests Vitest:
  - `src/test/fake-repositories.ts`: añadidos defaults de `sales`, `mounts` y `resins`.
  - `src/stores/__tests__/sell-store.test.ts` (2 tests) y `src/features/sell/__tests__/sell-flow.test.tsx` (1 test completo de los 3 pasos con autorización de descuento y creación de venta).

**Verificación**
- `pnpm format:check`, `pnpm lint`, `pnpm test` (17 archivos, 51 tests) y `pnpm build` pasando con 0 errores y 0 advertencias (`jspdf` en chunk lazy independiente).

**Siguiente paso exacto:** con aprobación del dueño, iniciar **Fase 8 — Historial de ventas** (lista + filtros con `sale_sellers`, detalle de ítems, abono `register_payment`, cambio de fecha por permiso individual y eliminar con `delete-sale`).

### 2026-12-03 — Fase 8: Historial de ventas (MacBook, Antigravity)

**Archivos creados / actualizados**
- Dominio (`src/domain/`):
  - `src/domain/sale.ts`: contratos `SaleStatusFilter`, `SaleHistoryFilters`, `SaleStatusCounts`, `SaleSellerSummary`, `DeleteSaleInput`, helpers puros `getSalePaymentStatus` y `getSaleItemDisplay`, y extensión de `SalesRepository` (`searchTable`, `countByStatus`, `listSaleSellers`, `getDetails`, `updateDate`, `delete`).
  - `src/domain/finance.ts`: `RegisterPaymentInput` y `PaymentsRepository` (`listBySale`, `registerPayment`).
  - `src/domain/app-config.ts` e `index.ts`: `AppConfigRepository` (`getAll`) para leer `feature_change_date` (reutilizable en Fase 12).
- Utilidad compartida:
  - `src/lib/receipt-pdf.ts`: recibo PDF térmico de 80 mm promovido desde `features/sell` (evitando imports entre features) soportando tanto líneas de carrito (`downloadSaleReceiptPdf`) como ítems persistidos de `venta_items` (`downloadSaleDetailsReceiptPdf`). `src/features/sell/receipt-pdf.ts` re-exporta para mantener compatibilidad.
- Infraestructura Supabase (`src/infrastructure/`):
  - `database.types.ts`: `venta_items.id_montura` como `string | number | null` y firmas RPC de `sale_sellers` y `register_payment`.
  - `mappers/sale-item.mapper.ts`: `SALE_ITEM_COLUMNS` con `id:id::text` e `id_montura:id_montura::text` (evita redondeo de IDs `bigint` legados > `MAX_SAFE_INTEGER`) y validación `zod` (`mapSaleItemRowToDomain`).
  - `sales.supabase.ts`: implementación de `searchTable` (búsqueda con `escapeLikeInOr`, vendedor exacto insensible a mayúsculas con `escapeLike`, desempate por `id`), `countByStatus` (3 consultas `head: true` en paralelo), `listSaleSellers` (`rpc('sale_sellers')`), `getDetails` (`venta_items`), `updateDate` (detecta 0 filas por RLS) y `delete` (Edge Function `delete-sale` con extracción de `{ error }`).
  - `payments.supabase.ts` (`listBySale` + `rpc('register_payment')`), `app-config.supabase.ts` (`app_config`) y registro en `src/infrastructure/index.ts`.
- Feature `src/features/sales-history/`:
  - `schemas.ts`: esquemas `zod` para abono (validando `0 < monto ≤ saldo`) y cambio de fecha.
  - `queries.ts`: hooks TanStack Query (`useSalesHistoryTableQuery`, `useSalesHistoryCountsQuery` con `keepPreviousData`, `useSaleSellersQuery`, `useSalesHistoryBranchesQuery`, `useSalesHistoryAppConfigQuery`, `useSaleDetailsQuery`, `useSalePaymentsQuery`) y mutaciones (`useRegisterPaymentMutation`, `useUpdateSaleDateMutation`, `useDeleteSaleMutation`) con invalidación de historial, dashboard y pacientes.
  - `components/SaleStatusBadge.tsx`, `SaleHistoryRow.tsx` (copia de folio al portapapeles con `Tooltip`, barra de avance de pago en escritorio, badges en móvil/tablet y menú contextual por rol/permiso), `SaleDetailsDialog.tsx` (`venta_items` + `pagos` + salto directo a abonar), `RegisterPaymentDialog.tsx` (`react-hook-form` + `useWatch` + 6 métodos de pago), `ChangeDateDialog.tsx`, `DeleteSaleDialogs.tsx` (`AlertDialog` para `supervisor+` y `SupervisorAuthDialog` para `vendedor`), y `routes/SalesHistoryPage.tsx`.
- Tests Vitest:
  - `src/test/fake-repositories.ts` (defaults de `payments`, `appConfig` y nuevos métodos de `sales`) y ajuste en `src/features/sell/__tests__/sell-flow.test.tsx`.
  - `src/infrastructure/supabase/mappers/__tests__/sale-item-mapper.test.ts` (3 tests: preservación `bigint` 17 dígitos, resinas y estados de pago).
  - `src/features/sales-history/__tests__/sales-history-flow.test.tsx` (2 tests: flujo completo de supervisor —filtros, detalle, abono, cambio de fecha y eliminación directa— y restricciones de vendedor —sin cambio de fecha + autorización de supervisor al eliminar—).

**Verificación**
- `pnpm format:check`, `pnpm lint`, `pnpm test` (19 archivos, 56 tests) y `pnpm build` pasando con 0 errores y 0 advertencias (`SalesHistoryPage` en chunk lazy de 32.59 kB / 8.41 kB gzip).

**Siguiente paso exacto:** con aprobación del dueño, iniciar **Fase 9 — Egresos** (CRUD de egresos y categorías de egresos).

### 2026-12-03 — Fase 9: Egresos (MacBook, Antigravity)

**Archivos creados / actualizados**
- Dominio (`src/domain/finance.ts`):
  - Contratos `ExpenseTableFilters`, `ExpensePageResult`, `CreateExpenseInput`, `UpdateExpenseInput`, `CreateExpenseCategoryInput`, `ExpensesRepository`, más paleta de datos `EXPENSE_CATEGORY_PRESET_COLORS` y helper `normalizeHexColor`.
- Infraestructura Supabase (`src/infrastructure/`):
  - `database.types.ts`: añadidas columnas opcionales `sucursal` y `registrado_por` en `egresos.Update`.
  - `mappers/expense.mapper.ts`: validación `zod` (`mapExpenseRowToDomain`, `mapExpenseCategoryRowToDomain`) manejando el join `categorias_egresos(nombre, color)` como objeto o arreglo y coerción segura de `monto`.
  - `expenses.supabase.ts` e `infrastructure/index.ts`: `supabaseExpensesRepository` (`searchTable` con `escapeLikeInOr` + `count: 'exact'`, `create`, `update` detectando 0 filas por RLS y limpiando explícitamente opcionales con `null`, `delete`, `listCategories`, `createCategory`, `deleteCategory`).
- Feature `src/features/expenses/`:
  - `schemas.ts`: validación `zod` para formulario de egreso (`expenseFormSchema`) y categoría (`expenseCategorySchema`).
  - `queries.ts`: hooks TanStack Query (`useExpensesTableQuery` con `keepPreviousData`, `useExpenseCategoriesQuery`, `useExpensesBranchesQuery`) y mutaciones de egresos/categorías invalidando `expensesKeys.all` y `['dashboard']`.
  - `components/ExpenseFormDialog.tsx`: alta/edición con `react-hook-form` + `Controller` sobre `Select` de shadcn (categoría con indicador de color, método de pago y sucursal abierta o Global).
  - `components/CategoriesDialog.tsx`: listado, creación inline con `radiogroup` de colores y eliminación con `AlertDialog`; limpieza de estado en `onOpenChange` en vez de `useEffect` (regla `react-hooks/set-state-in-effect`).
  - `routes/ExpensesPage.tsx`: 3 KPIs (`Total de la página`, `Registros`, `Categorías`), filtros por descripción/comprobante y sucursal, tabla shadcn con paginación y confirmación de borrado.
- Tests Vitest:
  - `src/test/fake-repositories.ts` (`defaultExpensesRepo`), ajuste de timeout de carga lazy en `src/app/__tests__/router-guards.test.tsx`.
  - `src/infrastructure/supabase/mappers/__tests__/expense-mapper.test.ts` (2 tests) y `src/features/expenses/__tests__/expenses-flow.test.tsx` (2 tests: CRUD completo de egresos con validación `zod` + CRUD de categorías).

**Verificación**
- `pnpm format:check`, `pnpm lint`, `pnpm test` (21 archivos, 60 tests) y `pnpm build` pasando con 0 errores y 0 advertencias (`ExpensesPage` en chunk lazy de 23.51 kB / 5.91 kB gzip).

**Siguiente paso exacto:** con aprobación del dueño, iniciar **Fase 10 — Inventario** (resinas y armazones: tabla, alta/edición y bajas con `remove_mount` / `remove_resin`).

### 2026-12-03 — Fase 10: Inventario (Armazones y Resinas) (MacBook, Antigravity)

**Archivos creados / actualizados**
- Dominio (`src/domain/`):
  - `src/domain/inventory.ts`: `StockFilter`, `InventoryRemoveOutcome` (`'deleted' | 'archived'`), `StockCounts`, filtros de inventario y extensión de `MountsRepository` y `ResinsRepository` (`listInventory`, `countByStock`, `create`, `update`, `remove`).
  - `src/domain/finance.ts`: contrato `AuditLogsRepository` (`log`) para registrar eventos de inventario (base para Fase 12).
- Infraestructura Supabase (`src/infrastructure/`):
  - `database.types.ts` y `mappers/inventory.mapper.ts` / `mappers/sale-item.mapper.ts`: firmas de las RPC `remove_mount` y `remove_resin`; `resinas.id_oftalmico` y `venta_items.id_oftalmico` pedidos como `id_oftalmico:id_oftalmico::text` y tipados como `string` (`Resin.id`, `SaleItem.resinId`, `CreateSaleLineInput.resinId`) para preservar IDs `bigint` legados > `MAX_SAFE_INTEGER`.
  - `inventory.supabase.ts`: `listInventory` (ordenado por menor stock primero), `countByStock` (3 consultas `head: true` en paralelo para todos / 1–2 / 0), `create`, `update` (detectando 0 filas por RLS) y `remove` (`remove_mount` / `remove_resin`).
  - `audit-log.supabase.ts` e `infrastructure/index.ts`: `supabaseAuditLogsRepository` registrado en `repositories.auditLogs`.
- Feature `src/features/inventory/`:
  - `schemas.ts`: esquemas `zod` para armazones (`mountFormSchema`) y resinas (`resinFormSchema`).
  - `queries.ts`: hooks de TanStack Query con `keepPreviousData` y mutaciones que registran en `audit_logs` (best-effort) e invalidan `inventory`, `sell` y `dashboard`.
  - `components/InventoryShell.tsx`: piezas compartidas dentro de la feature (`InventoryKpiGrid`, `InventoryFiltersBar` con slot `extra` para el filtro de sucursal, `StockValue` y `InventoryPaginator`).
  - `components/MountFormDialog.tsx` y `components/ResinFormDialog.tsx` (concatenando el campo `texto` buscable de resinas igual que Flutter).
  - `routes/MountsPage.tsx` y `routes/ResinsPage.tsx`: pantallas completas con KPIs, tabs de stock, tabla, alta/edición y confirmación de baja con toast diferenciado si el ítem se eliminó o se archivó por tener ventas.
- Tests Vitest:
  - `src/test/fake-repositories.ts` (`auditLogs` + CRUD en `mounts`/`resins`) y spread en `src/features/sell/__tests__/sell-flow.test.tsx`.
  - `src/features/inventory/__tests__/inventory-flow.test.tsx` (2 tests: flujos completos de `MountsPage` y `ResinsPage`, incluyendo filtro por stock, validación `zod`, concatenación de `texto`, resultado `archived`/`deleted` y registro en auditoría).

**Verificación**
- `pnpm format:check`, `pnpm lint`, `pnpm test` (22 archivos, 62 tests) y `pnpm build` pasando con 0 errores y 0 advertencias.

**Siguiente paso exacto:** con aprobación del dueño, iniciar **Fase 11 — Reportes** (Ingresos y egresos con `payments_report` y Ventas por vendedor + detalle `/:name`).

### 2026-12-03 — Fase 11: Reportes (MacBook, Antigravity)

**Archivos creados / actualizados**
- Dominio (`src/domain/`):
  - `src/domain/reports.ts` e `index.ts`: `ReportPeriodFilter`, `PaymentsReportParams`, `PaymentsReportData`, `SellerAggregate`, `SalesBySellerSummaryParams`, `SalesBySellerDetailParams`, `SellerSalesDetail` y `ReportsRepository`.
  - `src/domain/finance.ts`: `DailyPayment.id` tipado como `string | null` para prevenir pérdida de precisión `bigint`.
- Infraestructura Supabase (`src/infrastructure/`):
  - `database.types.ts`: firmas RPC de `payments_report`, `sales_by_seller_summary` y `sales_by_seller_detail`.
  - `mappers/reports.mapper.ts`: mappers `zod` (`mapPaymentsReportToDomain`, `mapSalesBySellerSummaryToDomain`, `mapSalesBySellerDetailToDomain`) con coerción segura de montos e IDs `bigint` como texto.
  - `reports.supabase.ts` e `infrastructure/index.ts`: `supabaseReportsRepository` registrado en `repositories.reports`.
- Feature `src/features/reports/`:
  - `date-helpers.ts`: utilidades de meses en español, rangos mensuales `yyyy-MM-dd` y parseo/serialización de filtros en `URLSearchParams`.
  - `queries.ts`: hooks de TanStack Query con `keepPreviousData` para reporte de pagos, resumen por vendedor, detalle paginado por vendedor, sucursales y detalle de venta.
  - `components/CommissionsDialog.tsx`: simulador interactivo de comisiones por porcentaje.
  - `components/SellerSaleDetailDialog.tsx`: modal de solo lectura con productos y pagos al hacer clic en un folio desde `SellerSalesPage` (sin importar de `features/sales-history`).
  - `routes/PaymentsReportPage.tsx`: filtros Día/Mes/Rango + sucursal (fija para `supervisor`, editable para `admin+`), KPIs (`Ingresos`, `Egresos`, `Neto`) y 3 secciones paginadas (nuevas ventas, saldos pagados, egresos) con chips agrupados por método/categoría.
  - `routes/SalesBySellerPage.tsx` y `routes/SellerSalesPage.tsx`: filtros mes/año/sucursal en `useSearchParams` compartidos entre resumen y detalle `/:name`, KPIs, comisiones y tabla paginada por servidor.
- Tests Vitest:
  - `src/test/fake-repositories.ts` (`defaultReportsRepo`).
  - `src/infrastructure/supabase/mappers/__tests__/reports-mapper.test.ts` (2 tests) y `src/features/reports/__tests__/reports-flow.test.tsx` (2 tests: `PaymentsReportPage` con restricciones de supervisor y flujo completo `SalesBySellerPage` → comisiones → `SellerSalesPage` → detalle de venta).

**Verificación**
- `pnpm format:check`, `pnpm lint`, `pnpm test` (24 archivos, 66 tests) y `pnpm build` pasando con 0 errores y 0 advertencias.

**Siguiente paso exacto:** con aprobación del dueño, iniciar **Fase 12 — Administración** (Funcionalidades `app_config` + permisos por vendedor, Sucursales completo, Auditoría `audit_logs_stats`, Usuarios Edge Function `megadmin-users`).

### 2026-12-03 — Fase 12: Administración (MacBook, Antigravity)

**Componentes UI añadidos**
- `src/components/ui/switch.tsx`: wrapper accesible sobre `Switch` de `radix-ui` usando únicamente tokens CSS del tema.

**Archivos creados / actualizados**
- Dominio (`src/domain/`):
  - `src/domain/admin.ts` e `index.ts`: `AppFeature`, `TeamVendor`, `AuditLogStats`, `AuditLogSearchFilters`, `ManagedUser`, `CreateManagedUserInput`, `UpdateManagedUserInput`, `AdminSettingsRepository` y `UsersAdminRepository`.
  - `src/domain/finance.ts`: extensión de `AuditLogsRepository` con `search(filters)` y `getStats()`.
- Infraestructura Supabase (`src/infrastructure/`):
  - `database.types.ts`: columna `app_config.Row.description` y firmas RPC `list_team_vendors`, `set_vendor_change_date_permission`, `set_branch_discount_auth` y `audit_logs_stats`.
  - `admin-settings.supabase.ts`: `supabaseAdminSettingsRepository` (`listFeatures`, `setFeature`, `listTeamVendors`, `setVendorChangeDate`, `listBranchesRequiringDiscountAuth`, `setBranchDiscountAuth`).
  - `audit-log.supabase.ts`: `search` (búsqueda multi-columna en `.or()` con `escapeLikeInOr` + `count: 'exact'`) y `getStats` (`rpc('audit_logs_stats')`) validados con `zod`.
  - `users-admin.supabase.ts`: `supabaseUsersAdminRepository` sobre Edge Function `megadmin-users` (`list`, `create`, `update`, `set_active`, `reset_password`) con extracción de `{ error }` de `FunctionsHttpError` y validación `zod`.
  - `branches.supabase.ts` e `infrastructure/index.ts`: extracción de `{ error }` en `createCompany` y registro de `adminSettings` y `usersAdmin` en `repositories`.
- Feature `src/features/branches/` (Sucursales completo):
  - `queries.ts` y `schemas.ts`: `useCreateCompanyMutation`, `branchNameFormSchema` y `createCompanySchema` (manteniendo `BranchesPreviewCard.tsx` y esquemas de Fase 2 intactos).
  - `components/BranchFormDialog.tsx`: alta/renombrado de sucursal en mayúsculas.
  - `components/CreateCompanyDialog.tsx`: wizard de 3 pasos (`La empresa` → `Su primera sucursal` → `Su administrador`) con validación por paso vía `trigger(stepFields)` de `react-hook-form`.
  - `routes/BranchesPage.tsx`: gestión completa agrupada por empresa, botón `Nueva empresa` (`megadmin`), `Nueva sucursal` por empresa, renombrar y cerrar (`AlertDialog`) / reabrir.
- Feature `src/features/admin/` (Funcionalidades, Auditoría y Usuarios):
  - `schemas.ts`: `createUserSchema`, `editUserSchema` y `resetPasswordSchema` (con `.refine` de confirmación de contraseña).
  - `queries.ts`: hooks de TanStack Query y mutaciones para features, descuentos por sucursal, permisos de vendedores, búsqueda/estadísticas de auditoría y usuarios administrados (invalidando también `['sales-history']` y `['sell']` al cambiar features o descuentos).
  - `components/UserFormDialog.tsx` (subformularios separados `CreateUserForm` / `EditUserForm`; bloquea cambio de rol cuando `isSelf`) y `components/ResetPasswordDialog.tsx`.
  - `routes/FeaturesPage.tsx`: 3 bloques (`Funciones generales` solo `admin+`, `Descuentos` por sucursal abierta o propia para `supervisor`, y `Permisos de vendedores` para `puede_cambiar_fecha`), deshabilitando solo el switch en guardado (`savingKey`).
  - `routes/AuditLogsPage.tsx`: 3 KPIs (`Registros`, `Más antiguo`, `Por limpiar (> 3 meses)`), filtro sincronizado con `?q=` en URL y tabla paginada con etiquetas en español y `Tooltip` para detalles largos.
  - `routes/UsersManagementPage.tsx`: tabla de usuarios con avatar, marca `(tú)`, rol, último acceso, estado y menú contextual (`Editar`, `Restablecer contraseña`, `Desactivar`/`Activar` oculto para uno mismo y `Ver auditoría` → `/dashboard/settings/audit-logs?q=<email>`).
- Tests Vitest:
  - `src/test/fake-repositories.ts` (`defaultAdminSettingsRepo`, `defaultUsersAdminRepo` y `search`/`getStats` en `defaultAuditLogsRepo`) y spread en `src/features/inventory/__tests__/inventory-flow.test.tsx`.
  - `src/features/admin/__tests__/admin-pages.test.tsx` (3 tests: `FeaturesPage`, `BranchesPage` con renombrar/cerrar y wizard 3 pasos de `Nueva empresa`, `UsersManagementPage` con alta/reset/desactivar y navegación a `AuditLogsPage?q=`).

**Verificación**
- `pnpm format:check`, `pnpm lint`, `pnpm test` (25 archivos, 69 tests) y `pnpm build` pasando con 0 errores y 0 advertencias (`AuditLogsPage` 8.24 kB, `FeaturesPage` 9.34 kB, `BranchesPage` 13.60 kB, `UsersManagementPage` 15.76 kB en chunks lazy).

**Siguiente paso exacto:** con aprobación del dueño (y elección de plataforma: Cloudflare Pages o Vercel), iniciar **Fase 13 — Calidad y deploy** (revisión de accesibilidad, bundle y errores, Playwright para flujos críticos, deploy SPA y registro de URLs en Supabase).

### 2026-12-06 — Sincronización PROD → DEV y Fase 13: Calidad + Cloudflare Pages (MacBook, Antigravity)

**Base de datos DEV sincronizada desde PROD**
- Se ejecutó `optinova-web/scripts/db/clone-prod-to-dev.sh --with-data` (PROD solo lectura, DEV `optinova-db` vaciado y restaurado atómicamente) y se aplicaron las 36 migraciones `#3` (`20261026150000_pacientes_fechas_date.sql`) a `#39` (`20261125130000_sale_sellers.sql`).
- Huella verificada 100% exacta: `24,978` ventas (`S/. 7,022,210.17`), `1,795` pagos (`S/. 474,377.50`), `735` egresos (`S/. 61,799.96`), `15,355` pacientes (`15,158` activos + `197` archivados), `17,453` revisiones, `28,855` `venta_items` + `199` huérfanos (`= 29,054`), `3,164` armazones, `224` resinas y `6` usuarios.

**Archivos creados / actualizados (Fase 13)**
- Resiliencia de errores:
  - `src/components/shared/ErrorBoundary.tsx`: `AppErrorBoundary` global (≈ `ErrorWidget.builder` de Flutter) y `RouteErrorFallback` para `errorElement` de React Router (detecta también fallos de carga de chunks lazy tras un nuevo despliegue y muestra aviso de recarga).
  - `src/App.tsx` y `src/app/router.tsx`: montaje de `AppErrorBoundary` y `errorElement: <RouteErrorFallback />`.
- Optimización de bundle:
  - `vite.config.ts`: `build.rolldownOptions.output.codeSplitting.groups` separando `vendor-react`, `vendor-supabase`, `vendor-query`, `vendor-radix` y `vendor-charts`. El chunk de entrada `index.js` bajó de `921.23 kB` (`271.76 kB` gzip) a `88.89 kB` (`26.49 kB` gzip), eliminando todas las advertencias de tamaño de Vite.
- Accesibilidad, marca y limpieza:
  - `src/layouts/DashboardLayout.tsx`: skip-link de teclado (`Saltar al contenido principal`) y `<main id="main-content" tabIndex={-1}>`.
  - `public/favicon.svg` (reemplaza el rayo por defecto de Vite por el icono de lente Optinova) e `index.html` (`meta description` y `theme-color`).
  - Eliminados archivos sobrantes sin uso: `public/icons.svg` y `src/components/shared/ComingSoonPage.tsx`.
- Cloudflare Pages:
  - `public/_headers`: cabeceras de seguridad (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`), `no-cache` para `/index.html` y caché inmutable de 1 año en `/assets/*`. Sin `404.html` ni `_redirects` catch-all para aprovechar el modo SPA nativo de Cloudflare Pages sin warnings de bucle.
  - `README.md`: sección completa de despliegue en Cloudflare Pages + registro de `Redirect URLs` en Supabase Auth.
- Tests:
  - `src/components/shared/__tests__/error-boundary.test.tsx` (2 tests: captura/recuperación en `AppErrorBoundary` y aviso de nueva versión en `RouteErrorFallback`).

**Verificación**
- `pnpm format:check`, `pnpm lint`, `pnpm test` (26 archivos, 71 tests) y `pnpm build` (425 ms, 0 errores, 0 advertencias) pasando en verde.

**Siguiente paso exacto:** conectar `MeloGon/oftal_react` en Cloudflare Pages con las variables `NODE_VERSION=24`, `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY`, registrar la URL `*.pages.dev` en Supabase Auth (`URL Configuration`) y, si el dueño desea, añadir tests E2E con Playwright.
