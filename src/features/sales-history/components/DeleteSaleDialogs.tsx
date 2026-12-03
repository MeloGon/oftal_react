import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { SupervisorAuthDialog } from '@/components/shared/SupervisorAuthDialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { getErrorMessage, hasRole, type Sale, type UserRole } from '@/domain'
import { useDeleteSaleMutation } from '../queries'

const CONSEQUENCES =
  'Se borran sus productos y abonos, los armazones vuelven al stock y queda registrado en Auditoría. No se puede deshacer.'

interface DeleteSaleDialogsProps {
  readonly sale: Sale | null
  readonly userRole: UserRole | undefined
  readonly onClose: () => void
}

/**
 * Flujo de eliminación de venta vía Edge Function `delete-sale`:
 * - Supervisor+: confirmación directa con `AlertDialog`.
 * - Vendedor: solicita correo y contraseña de un supervisor (`SupervisorAuthDialog`).
 */
export function DeleteSaleDialogs({ sale, userRole, onClose }: DeleteSaleDialogsProps) {
  const deleteSale = useDeleteSaleMutation()

  if (!sale) return null

  const label = `${sale.folio || 'sin folio'} · ${sale.patientName || 'sin paciente'}`
  const isSupervisorOrAbove = hasRole(userRole, 'supervisor')

  if (!isSupervisorOrAbove) {
    return (
      <SupervisorAuthDialog
        open
        onOpenChange={(open) => {
          if (!open) onClose()
        }}
        destructive
        description={`Eliminar la venta ${label}. ${CONSEQUENCES}`}
        confirmLabel="Autorizar y eliminar"
        onAuthorize={async (supervisorEmail, supervisorPassword) => {
          await deleteSale.mutateAsync({
            saleId: sale.id,
            supervisorEmail,
            supervisorPassword,
          })
          toast.success('Venta eliminada', { description: label })
          onClose()
        }}
      />
    )
  }

  const handleDirectDelete = async () => {
    try {
      await deleteSale.mutateAsync({ saleId: sale.id })
      toast.success('Venta eliminada', { description: label })
      onClose()
    } catch (err) {
      toast.error('No se pudo eliminar la venta', { description: getErrorMessage(err) })
    }
  }

  return (
    <AlertDialog
      open
      onOpenChange={(open) => {
        if (!open && !deleteSale.isPending) onClose()
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Eliminar esta venta?</AlertDialogTitle>
          <AlertDialogDescription>
            {label}. {CONSEQUENCES}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleteSale.isPending}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={deleteSale.isPending}
            onClick={(event) => {
              // Evitamos que Radix cierre el modal antes de terminar la llamada al servidor.
              event.preventDefault()
              void handleDirectDelete()
            }}
          >
            {deleteSale.isPending ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                <span>Eliminando…</span>
              </>
            ) : (
              'Eliminar venta'
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
