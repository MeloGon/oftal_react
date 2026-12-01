import { useState } from 'react'
import { toast } from 'sonner'
import { getErrorMessage, hasRole, type Patient } from '@/domain'
import { useAuthStore } from '@/stores/auth-store'
import type { PatientLifecycleModalState } from '../components/PatientLifecycleDialog'
import { useResolvePatientLifecycleMutation } from '../queries'

/**
 * Custom hook (≈ mixin/helper con estado) compartido por `SearchPatientPage` y `PatientDetailPage`.
 * Llama primero a `resolveLifecycle(id)` para saber el tier (`none` / `reviews` / `sales`)
 * y abre el diálogo correspondiente según el rol del usuario actual.
 */
export function usePatientLifecycle() {
  const role = useAuthStore((state) => state.profile?.role)
  const resolveLifecycle = useResolvePatientLifecycleMutation()
  const [modalState, setModalState] = useState<PatientLifecycleModalState>({ kind: 'closed' })

  const requestDelete = async (patient: Patient) => {
    try {
      const status = await resolveLifecycle.mutateAsync(patient.id)

      if (status.tier === 'sales') {
        if (!hasRole(role, 'admin')) {
          toast.error('No se puede eliminar', {
            description:
              'Tiene ventas registradas: solo un administrador o superior puede archivarlo.',
          })
          return
        }
        setModalState({
          kind: 'confirm-archive',
          patient,
          saleCount: status.saleCount,
        })
        return
      }

      if (status.tier === 'reviews' && !hasRole(role, 'supervisor')) {
        setModalState({
          kind: 'supervisor-delete',
          patient,
          reviewCount: status.reviewCount,
        })
        return
      }

      setModalState({
        kind: 'confirm-delete',
        patient,
        status,
      })
    } catch (err) {
      toast.error('No se pudo revisar el historial', { description: getErrorMessage(err) })
    }
  }

  const requestRestore = (patient: Patient) => {
    setModalState({ kind: 'confirm-restore', patient })
  }

  const closeModal = () => {
    setModalState({ kind: 'closed' })
  }

  return {
    modalState,
    isResolving: resolveLifecycle.isPending,
    requestDelete,
    requestRestore,
    closeModal,
  }
}
