import { describe, expect, it } from 'vitest'
import { isAppException } from '@/domain'
import { mapBranchRowToDomain } from '../branch.mapper'
import { mapPatientRowToDomain } from '../patient.mapper'
import { mapProfileRowToDomain } from '../profile.mapper'

describe('infrastructure/supabase/mappers', () => {
  describe('mapPatientRowToDomain', () => {
    it('preserva IDs bigint de 17+ dígitos exactos como string y normaliza defaults', () => {
      const patient = mapPatientRowToDomain({
        id: '12345678901234567',
        nombre: 'María Fernanda López',
        sucursal: 'Sucursal Matriz',
        telefono: '5551234567',
        telefono_secundario: null,
        genero: 'Femenino',
        observaciones: null,
        fecha_registro: '2026-11-28',
        fecha_nacimiento: '1992-05-14',
      })

      expect(patient).toEqual({
        id: '12345678901234567',
        name: 'María Fernanda López',
        branch: 'Sucursal Matriz',
        phone: '5551234567',
        secondaryPhone: '',
        gender: 'Femenino',
        observations: '',
        registerDate: '2026-11-28',
        birthDate: '1992-05-14',
      })
    })

    it('normaliza géneros fuera del catálogo a cadena vacía', () => {
      const patient = mapPatientRowToDomain({
        id: '42',
        nombre: 'Juan Pérez',
        genero: 'Desconocido',
      })

      expect(patient.gender).toBe('')
    })

    it('lanza AppException(validation) si el id llega como número en vez de texto', () => {
      try {
        mapPatientRowToDomain({ id: 123456, nombre: 'Sin cast a texto' })
        expect.fail('Debió lanzar AppException')
      } catch (error) {
        expect(isAppException(error)).toBe(true)
        if (isAppException(error)) {
          expect(error.kind).toBe('validation')
        }
      }
    })
  })

  describe('mapProfileRowToDomain', () => {
    it('mapea un perfil snake_case al dominio camelCase', () => {
      const profile = mapProfileRowToDomain({
        id: 'user-uuid-1',
        nombre: 'Ana García',
        sucursal: 'Matriz',
        organizacion_id: 'org-uuid-1',
        rol: 'supervisor',
        email: 'ana@optinova.com',
        puede_cambiar_fecha: true,
      })

      expect(profile).toEqual({
        id: 'user-uuid-1',
        name: 'Ana García',
        branchName: 'Matriz',
        organizationId: 'org-uuid-1',
        role: 'supervisor',
        email: 'ana@optinova.com',
        canChangeDate: true,
      })
    })

    it('rechaza roles no permitidos con AppException(validation)', () => {
      try {
        mapProfileRowToDomain({ id: 'u1', rol: 'rol_inexistente' })
        expect.fail('Debió lanzar AppException')
      } catch (error) {
        expect(isAppException(error)).toBe(true)
        if (isAppException(error)) {
          expect(error.kind).toBe('validation')
        }
      }
    })
  })

  describe('mapBranchRowToDomain', () => {
    it('soporta join de organizaciones como objeto y como arreglo', () => {
      const fromObject = mapBranchRowToDomain({
        id: 1,
        nombre: 'Matriz',
        activa: true,
        organizacion_id: 'org-1',
        organizaciones: { nombre: 'Óptica Central' },
      })

      const fromArray = mapBranchRowToDomain({
        id: 2,
        nombre: 'Sucursal Norte',
        activa: null,
        organizacion_id: 'org-1',
        organizaciones: [{ nombre: 'Óptica Central' }],
      })

      expect(fromObject.companyName).toBe('Óptica Central')
      expect(fromArray).toEqual({
        id: 2,
        name: 'Sucursal Norte',
        active: true,
        companyId: 'org-1',
        companyName: 'Óptica Central',
      })
    })
  })
})
