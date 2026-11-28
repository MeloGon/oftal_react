import { describe, expect, it } from 'vitest'
import { hasRole, isUserRole, ROLE_LABELS, ROLES } from '../roles'

describe('domain/roles', () => {
  it('mantiene la jerarquía vendedor < supervisor < admin < megadmin', () => {
    expect(ROLES).toEqual(['vendedor', 'supervisor', 'admin', 'megadmin'])

    expect(hasRole('vendedor', 'vendedor')).toBe(true)
    expect(hasRole('vendedor', 'supervisor')).toBe(false)

    expect(hasRole('supervisor', 'vendedor')).toBe(true)
    expect(hasRole('supervisor', 'supervisor')).toBe(true)
    expect(hasRole('supervisor', 'admin')).toBe(false)

    expect(hasRole('admin', 'supervisor')).toBe(true)
    expect(hasRole('admin', 'admin')).toBe(true)
    expect(hasRole('admin', 'megadmin')).toBe(false)

    expect(hasRole('megadmin', 'vendedor')).toBe(true)
    expect(hasRole('megadmin', 'megadmin')).toBe(true)
  })

  it('devuelve false para roles nulos, indefinidos o desconocidos', () => {
    expect(hasRole(null, 'vendedor')).toBe(false)
    expect(hasRole(undefined, 'vendedor')).toBe(false)
    expect(hasRole('', 'vendedor')).toBe(false)
    expect(hasRole('superadmin', 'vendedor')).toBe(false)
  })

  it('estrecha tipos correctamente con isUserRole y expone etiquetas en español', () => {
    expect(isUserRole('admin')).toBe(true)
    expect(isUserRole('otro')).toBe(false)
    expect(isUserRole(123)).toBe(false)
    expect(ROLE_LABELS.supervisor).toBe('Supervisor')
  })
})
