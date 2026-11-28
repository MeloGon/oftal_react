import type { ReactNode } from 'react'
import { repositories, type Repositories } from '@/infrastructure'
import { RepositoriesContext } from './repositories-context'

interface RepositoriesProviderProps {
  readonly value?: Repositories
  readonly children: ReactNode
}

// Provider del contexto de repositorios: por defecto usa `repositories` (Supabase),
// y en tests permite inyectar repositorios en memoria sin tocar la UI.
export function RepositoriesProvider({
  value = repositories,
  children,
}: RepositoriesProviderProps) {
  return <RepositoriesContext.Provider value={value}>{children}</RepositoriesContext.Provider>
}
