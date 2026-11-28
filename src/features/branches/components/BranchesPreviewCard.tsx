import { useState } from 'react'
import { Building2, Plus, RefreshCw } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { getErrorMessage } from '@/domain'
import { useBranchesQuery, useCreateBranchMutation } from '../queries'
import { createBranchSchema } from '../schemas'

/**
 * Componente de referencia de la Fase 2: demuestra cómo una UI consume `useQuery` y `useMutation`
 * usando únicamente `BranchesRepository` (sin importar ni conocer Supabase).
 */
export function BranchesPreviewCard() {
  // Estado efímero local del input (cliente) -> `useState`.
  const [branchName, setBranchName] = useState('')
  const [validationError, setValidationError] = useState<string | null>(null)

  // Estado del servidor -> TanStack Query (`isPending`, `isError`, `data` ≈ `AsyncValue.when`).
  const { data: branches, isPending, isError, error, refetch, isFetching } = useBranchesQuery()
  const createBranch = useCreateBranchMutation()

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const parsed = createBranchSchema.safeParse({ name: branchName })
    if (!parsed.success) {
      setValidationError(parsed.error.issues[0]?.message ?? 'Nombre inválido.')
      return
    }

    setValidationError(null)
    createBranch.mutate(parsed.data, {
      onSuccess: () => {
        setBranchName('')
      },
    })
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="size-4 text-primary" />
            Sucursales (patrón de referencia)
          </CardTitle>
          <CardDescription>
            Dominio → Repositorio → TanStack Query (`useQuery` + `useMutation` + invalidación).
          </CardDescription>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void refetch()}
          disabled={isFetching}
        >
          <RefreshCw className={`size-3.5 ${isFetching ? 'animate-spin' : ''}`} />
          Recargar
        </Button>
      </CardHeader>

      <CardContent className="space-y-4">
        <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row">
          <Input
            aria-label="Nombre de la nueva sucursal"
            placeholder="Nueva sucursal (ej. Sucursal Norte)"
            value={branchName}
            onChange={(event) => setBranchName(event.target.value)}
            disabled={createBranch.isPending}
          />
          <Button type="submit" disabled={createBranch.isPending}>
            <Plus className="size-4" />
            {createBranch.isPending ? 'Creando...' : 'Crear'}
          </Button>
        </form>

        {validationError ? (
          <p role="alert" className="text-xs text-destructive">
            {validationError}
          </p>
        ) : null}

        {isPending ? (
          <p className="text-sm text-muted-foreground">Cargando sucursales...</p>
        ) : isError ? (
          <div
            role="alert"
            className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
          >
            {getErrorMessage(error)}
          </div>
        ) : branches.length === 0 ? (
          <p className="text-sm text-muted-foreground">No hay sucursales registradas.</p>
        ) : (
          <ul className="divide-y divide-border rounded-md border border-border">
            {branches.map((branch) => (
              <li
                key={branch.id}
                className="flex items-center justify-between gap-2 px-3 py-2.5 text-sm"
              >
                <div>
                  <p className="font-medium">{branch.name}</p>
                  {branch.companyName ? (
                    <p className="text-xs text-muted-foreground">{branch.companyName}</p>
                  ) : null}
                </div>
                <Badge
                  className={
                    branch.active ? 'bg-success/15 text-success' : 'bg-muted text-muted-foreground'
                  }
                >
                  {branch.active ? 'Activa' : 'Inactiva'}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
