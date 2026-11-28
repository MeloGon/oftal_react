# oftal_react (Optinova Web)

Migración a **Vite + React + TypeScript** de la aplicación Flutter Web (`../oftal_web`, rama `feature/paridad-angular`).

## Requisitos previos

El proyecto fija **Node 24 LTS** (`.node-version`) y **pnpm** (`packageManager` en `package.json`), equivalente a `fvm` + `pub` en Flutter.

### Windows (PC)

1. Instalar `fnm`:
   ```powershell
   winget install Schniz.fnm
   ```
2. Agregar el cambio automático de versión al perfil de PowerShell (`notepad $PROFILE`):
   ```powershell
   fnm env --use-on-cd --shell powershell | Out-String | Invoke-Expression
   ```
3. Abrir una terminal nueva, entrar al repo e instalar Node 24 + habilitar `pnpm`:
   ```powershell
   cd oftal_react
   fnm install
   fnm use
   corepack enable pnpm
   ```

### macOS (MacBook)

1. Instalar `fnm` con Homebrew:
   ```bash
   brew install fnm
   ```
2. Agregar el cambio automático de versión a `~/.zshrc`:
   ```bash
   eval "$(fnm env --use-on-cd --shell zsh)"
   ```
3. Recargar la terminal (`source ~/.zshrc`), entrar al repo e instalar Node 24 + habilitar `pnpm`:
   ```bash
   cd oftal_react
   fnm install
   fnm use
   corepack enable pnpm
   ```

## Primer arranque

```bash
pnpm install
cp .env.example .env.local   # Rellenar con credenciales de dev (necesario a partir de Fase 2)
pnpm dev
```

## Scripts disponibles

| Comando             | Qué hace                                                                                                     | Equivalente Flutter                                 |
| ------------------- | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------- |
| `pnpm dev`          | Servidor de desarrollo con HMR                                                                               | `flutter run -d web-server`                         |
| `pnpm build`        | Chequeo de tipos (`tsc -b`) + build de producción                                                            | `flutter build web`                                 |
| `pnpm preview`      | Sirve localmente el build de `dist/`                                                                         | —                                                   |
| `pnpm lint`         | Ejecuta ESLint (strict + sin `any` + reglas de arquitectura)                                                 | `flutter analyze`                                   |
| `pnpm format`       | Formatea con Prettier + orden de clases Tailwind                                                             | `dart format .`                                     |
| `pnpm format:check` | Verifica formato sin modificar archivos                                                                      | `dart format --output=none --set-exit-if-changed .` |
| `pnpm test`         | Ejecuta la suite de tests (Vitest + Testing Library)                                                         | `flutter test`                                      |
| `pnpm test:watch`   | Corre Vitest en modo interactivo                                                                             | —                                                   |
| `pnpm db:types`     | Regenera `src/infrastructure/supabase/database.types.ts` desde dev (solo lectura; requiere `supabase login`) | —                                                   |

## Documentación del proyecto

- [`AGENTS.md`](./AGENTS.md): reglas de arquitectura, estilo y mentoría.
- [`MIGRATION_LOG.md`](./MIGRATION_LOG.md): decisiones tomadas, plan por fases y bitácora multi-máquina.
