import { createContext, useContext } from 'react'
import { repositories, type Repositories } from '@/infrastructure'

// React Context ≈ `InheritedWidget` / `ProviderScope` overrides en Riverpod.
// Se separa en un archivo `.ts` (sin componentes) para no romper Fast Refresh (HMR) en Vite.
export const RepositoriesContext = createContext<Repositories>(repositories)

export function useRepositories(): Repositories {
  return useContext(RepositoriesContext)
}
