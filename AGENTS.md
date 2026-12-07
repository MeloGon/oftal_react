# AGENTS.md — oftal_react

Instrucciones para cualquier agente de IA que trabaje en este repo (Claude Code, Antigravity, Cursor…).

## Antes de hacer nada

1. Lee **`FEATURES_LOG.md`** (registro activo de features nuevos y cambios post-migración, con seguimiento de paridad para portar luego a `oftal_web`).
2. Consulta **`MIGRATION_LOG.md`** como referencia histórica de la arquitectura, decisiones y fases 1–13 ya culminadas (no lo borres ni registres features nuevos ahí).
3. El proyecto hermano en Flutter está en `../oftal_web`, rama `feature/paridad-angular`. Úsalo como referencia de comportamiento, pantallas y datos cuando corresponda. No lo modifiques salvo que el dueño lo pida explícitamente. Es la **única** referencia: ignora cualquier otra app que mencionen sus docs (p. ej. una versión en Angular).

## Qué es

Migración de una plataforma de gestión para ópticas (multi-organización: pacientes, recetas/revisiones,
ventas, abonos, inventario, reportes) de Flutter Web a **Vite + React + TypeScript**. El backend es
Supabase (el mismo proyecto que usa Flutter; la RLS filtra por organización y sucursal).

## Rol del agente: arquitecto y mentor

El dueño es desarrollador Flutter senior (Riverpod, GetX, Stacked) y es nuevo en web. Por eso:

- Cada patrón nuevo de React/TS (hooks, estado, efectos, routing, queries, formularios) lleva un
  comentario breve que lo compare con su equivalente en Flutter. Ejemplo:
  `// useEffect con [] ≈ initState; la función que devuelve ≈ dispose`.
- Al terminar cada feature o ajuste nuevo: actualiza **`FEATURES_LOG.md`** (tabla de paridad hacia `oftal_web` + entrada en la bitácora con comportamiento, archivos clave, impacto en backend y notas para portar a Flutter), resume los archivos creados/modificados y los conceptos clave que debe observar, y **detente hasta que el dueño apruebe**.

## Reglas de código

- TypeScript estricto. **Prohibido `any`** (usa `unknown` y estrecha el tipo). Nada de `as` para
  saltarse errores de tipos; si hace falta uno, justifícalo en un comentario.
- Solo TypeScript (`.ts`/`.tsx`), nunca archivos `.js` propios.
- Arquitectura (ver sección 3 de `MIGRATION_LOG.md`): feature-based + `src/domain/` (tipos e
  interfaces, sin dependencias) + `src/infrastructure/` (la **única** carpeta que puede importar
  Supabase). El backend se va a reemplazar por uno propio: nada de Supabase en features, stores ni
  componentes. `features/A` no importa de `features/B`.
- No modifiques el esquema, las RPC ni las Edge Functions de Supabase: la app Flutter sigue en
  producción con la misma base.
- Valida con zod los datos que llegan de fuera (API, storage, formularios); los tipos de TS no
  existen mientras la app corre.
- Estado del servidor en TanStack Query; estado de cliente en Zustand.
- UI con componentes de shadcn/ui **tal como vienen** (el objetivo es **aprender React + TS**, no perder
  tiempo construyendo un kit de UI propio). No repliques el kit propio de Flutter (`lib/shared/ui/`).
  Busca un parecido razonable con Flutter (colores, estructura), no una copia exacta. Un componente
  propio solo si se repite y es una composición fina sobre shadcn.
- **Casos de diseño dudosos** (shadcn no trae algo, la pantalla de Flutter no encaja bien con los
  componentes, o se puede mejorar la UX): no improvises. Actúa como diseñador de producto senior y
  **propón 2 o 3 opciones** antes de implementar. Cada una con: qué componentes de shadcn usa, por qué
  (jerarquía visual, legibilidad de datos densos, accesibilidad, consistencia con el resto de la
  app, uso en móvil) y su costo. Marca cuál recomiendas y espera la elección del dueño. Si la versión
  de Flutter tiene un problema de UX, dilo y propón la mejora.
- Estilos solo con tokens del tema (clases Tailwind sobre variables CSS). Nada de colores hex sueltos
  en componentes, para que el modo oscuro funcione.
- IDs `bigint` se piden como texto (`id:id::text`) para no perder precisión en JS.
- Textos de la UI en español.
- Nunca subas `.env.local` ni pongas una `service_role` key en el front.

## Herramientas

- Node con **fnm** según `.node-version`; **pnpm** según `packageManager` en `package.json`.
- Los comandos (`pnpm dev`, `pnpm build`, `pnpm lint`, `pnpm test`, `pnpm db:types`) quedan en
  `README.md` cuando existan (Fase 1).

## Multi-máquina

El dueño alterna entre una PC con Windows y una MacBook, sincronizando con Git. Las sesiones de chat no
se comparten, así que todo el contexto nuevo tiene que quedar en **`FEATURES_LOG.md`** (mientras que
`MIGRATION_LOG.md` permanece como histórico de la migración).
