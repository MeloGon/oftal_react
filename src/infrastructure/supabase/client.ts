import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { getEnv } from '@/lib/env'
import type { Database } from './database.types'

let cachedClient: SupabaseClient<Database> | null = null

/**
 * Cliente principal tipado con `<Database>` (≈ `supabaseClientProvider` en Flutter).
 * Se inicializa de forma perezosa (lazy) para que importar este módulo cuando falta `.env.local`
 * no lance un error antes de mostrar `MissingConfigScreen`.
 */
export function getSupabaseClient(): SupabaseClient<Database> {
  if (!cachedClient) {
    const env = getEnv()
    cachedClient = createClient<Database>(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY)
  }
  return cachedClient
}

/**
 * Cliente temporal SIN persistencia para validar credenciales de un supervisor/admin
 * (≈ `AuthorizationService` en Flutter).
 *
 * En web es CRÍTICO pasar `persistSession: false` y un `storageKey` distinto:
 * de lo contrario, iniciar sesión con otro usuario sobrescribiría la sesión activa en `localStorage`.
 */
export function createEphemeralSupabaseClient(): SupabaseClient<Database> {
  const env = getEnv()
  return createClient<Database>(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
      storageKey: 'optinova-ephemeral-auth',
    },
  })
}
