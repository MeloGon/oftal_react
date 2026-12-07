import { describe, expect, it } from 'vitest'
import {
  buildRoleModuleMatrix,
  countCustomizedPermissions,
  getDefaultModuleAccess,
  hasModuleAccess,
  type ModulePermissionOverride,
} from '@/domain'

describe('module-permissions domain', () => {
  it('aplica los permisos por defecto cuando no hay overrides', () => {
    expect(getDefaultModuleAccess('vendedor', 'dashboard')).toBe(true)
    expect(getDefaultModuleAccess('vendedor', 'expenses')).toBe(true)
    expect(getDefaultModuleAccess('vendedor', 'payments_report')).toBe(false)
    expect(getDefaultModuleAccess('supervisor', 'payments_report')).toBe(true)
    expect(getDefaultModuleAccess('supervisor', 'resins')).toBe(false)
    expect(getDefaultModuleAccess('admin', 'resins')).toBe(true)
    expect(getDefaultModuleAccess('megadmin', 'audit_logs')).toBe(true)
  })

  it('permite restringir módulos por defecto y otorgar módulos superiores', () => {
    const overrides: ModulePermissionOverride[] = [
      { organizationId: 'org-1', role: 'vendedor', module: 'expenses', enabled: false },
      { organizationId: 'org-1', role: 'vendedor', module: 'payments_report', enabled: true },
      { organizationId: 'org-1', role: 'supervisor', module: 'features', enabled: false },
    ]

    expect(hasModuleAccess('vendedor', 'expenses', overrides)).toBe(false)
    expect(hasModuleAccess('vendedor', 'payments_report', overrides)).toBe(true)
    expect(hasModuleAccess('supervisor', 'features', overrides)).toBe(false)
    // Megadmin nunca pierde acceso aunque existan overrides para otros roles.
    expect(hasModuleAccess('megadmin', 'expenses', overrides)).toBe(true)

    const matrix = buildRoleModuleMatrix(overrides)
    expect(matrix.vendedor.expenses).toBe(false)
    expect(matrix.vendedor.payments_report).toBe(true)
    expect(matrix.supervisor.features).toBe(false)
  })

  it('cuenta solo overrides que difieren del valor por defecto', () => {
    const overrides: ModulePermissionOverride[] = [
      // Igual al default (vendedor ya tiene dashboard=true): no cuenta como personalizado.
      { organizationId: 'org-1', role: 'vendedor', module: 'dashboard', enabled: true },
      // Diferente al default: sí cuenta.
      { organizationId: 'org-1', role: 'vendedor', module: 'expenses', enabled: false },
      { organizationId: 'org-1', role: 'vendedor', module: 'resins', enabled: true },
    ]

    expect(countCustomizedPermissions(overrides)).toBe(2)
  })
})
