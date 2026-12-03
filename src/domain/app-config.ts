/** Contrato para `app_config` (banderas globales de la organización, p. ej. `feature_change_date`). */
export interface AppConfigRepository {
  getAll(): Promise<Record<string, string>>
}
