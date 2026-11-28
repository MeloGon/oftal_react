import { z } from 'zod'

// En Vite, las variables expuestas al navegador viven en `import.meta.env` y DEBEN empezar con `VITE_`.
// Equivalente a `AppEnviroment` con `String.fromEnvironment(...)` en Flutter.
// Validamos en runtime con zod porque en TypeScript los tipos desaparecen al compilar.
const envSchema = z.object({
  VITE_SUPABASE_URL: z
    .string()
    .trim()
    .min(1, 'Falta VITE_SUPABASE_URL')
    .pipe(z.url('VITE_SUPABASE_URL debe ser una URL válida (https://...)')),
  VITE_SUPABASE_PUBLISHABLE_KEY: z.string().trim().min(1, 'Falta VITE_SUPABASE_PUBLISHABLE_KEY'),
})

export type AppEnv = z.infer<typeof envSchema>

export type EnvParseResult =
  | { readonly ok: true; readonly data: AppEnv }
  | { readonly ok: false; readonly issues: readonly string[] }

export function parseEnv(raw: Record<string, unknown>): EnvParseResult {
  const result = envSchema.safeParse(raw)
  if (result.success) {
    return { ok: true, data: result.data }
  }

  return {
    ok: false,
    issues: result.error.issues.map((issue) => {
      const key = issue.path.join('.')
      return key ? `${key}: ${issue.message}` : issue.message
    }),
  }
}

export const envResult: EnvParseResult = parseEnv(import.meta.env)

/** Sin respaldo a propósito: nunca nos conectamos a una base que no se eligió. */
export const isEnvConfigured: boolean = envResult.ok

export function getEnv(): AppEnv {
  if (!envResult.ok) {
    throw new Error(
      `Configuración de entorno incompleta:\n${envResult.issues.map((i) => `- ${i}`).join('\n')}`,
    )
  }
  return envResult.data
}
