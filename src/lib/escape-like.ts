/**
 * Escapa comodines de Postgres `ILIKE` (`\`, `%`, `_`) para filtros `.or('col.ilike.%texto%')`
 * (≈ `escapeLikeInOr` en `oftal_web/lib/shared/utils/escape_like.dart`).
 */
export function escapeLikeInOr(text: string): string {
  return text.replace(/[\\%_]/g, (match) => `\\${match}`)
}

/**
 * Escapa comodines de Postgres `ILIKE` para `.ilike(columna, patrón)` directo:
 * lleva doble barra porque PostgREST consume una al parsear el filtro
 * (≈ `escapeLike` en `oftal_web/lib/shared/utils/escape_like.dart`).
 */
export function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, (match) => `\\\\${match}`)
}
