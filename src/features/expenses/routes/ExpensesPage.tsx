import { ComingSoonPage } from '@/components/shared/ComingSoonPage'

export function ExpensesPage() {
  return (
    <ComingSoonPage
      title="Egresos"
      description="Registro y consulta de gastos de la sucursal y sus categorías."
      phase="Fase 9"
      minRole="vendedor"
    />
  )
}

export { ExpensesPage as Component }
