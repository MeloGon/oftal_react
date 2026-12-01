import { useEffect, useState } from 'react'

/**
 * Retrasa la propagación de un valor que cambia rápido (ej. búsqueda mientras el usuario escribe)
 * para evitar disparar una petición al servidor en cada tecla (≈ `Timer` de debounce en Flutter).
 *
 * `useEffect` programa el timeout y su función de limpieza (`return () => clearTimeout`)
 * cancela el timer anterior antes de crear el siguiente.
 */
export function useDebouncedValue<T>(value: T, delayMs = 300): T {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebounced(value)
    }, delayMs)
    return () => clearTimeout(timer)
  }, [value, delayMs])

  return debounced
}
