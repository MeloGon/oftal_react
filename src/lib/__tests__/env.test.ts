import { describe, expect, it } from 'vitest'
import { parseEnv } from '../env'

describe('lib/env', () => {
  it('acepta variables válidas de Supabase', () => {
    const result = parseEnv({
      VITE_SUPABASE_URL: 'https://optinova.supabase.co',
      VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_demo_key',
    })

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.data.VITE_SUPABASE_URL).toBe('https://optinova.supabase.co')
      expect(result.data.VITE_SUPABASE_PUBLISHABLE_KEY).toBe('sb_publishable_demo_key')
    }
  })

  it('rechaza configuración incompleta o URL inválida', () => {
    const result = parseEnv({
      VITE_SUPABASE_URL: 'no-es-una-url',
      VITE_SUPABASE_PUBLISHABLE_KEY: '',
    })

    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.issues.length).toBeGreaterThanOrEqual(2)
    }
  })
})
