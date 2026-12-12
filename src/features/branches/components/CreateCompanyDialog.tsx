import { SharedCreateCompanyDialog } from '@/components/shared/CreateCompanyDialog'
import { useCreateCompanyMutation } from '../queries'

interface CreateCompanyDialogProps {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
}

export function CreateCompanyDialog({ open, onOpenChange }: CreateCompanyDialogProps) {
  const createCompany = useCreateCompanyMutation()

  return (
    <SharedCreateCompanyDialog
      open={open}
      onOpenChange={onOpenChange}
      onCreateCompany={(input) => createCompany.mutateAsync(input)}
    />
  )
}
