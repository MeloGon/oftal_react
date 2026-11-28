// Traducción de `ReviewModel` (`oftal_web/lib/shared/models/review_model.dart`).
// Tanto `id` como `patientId` son `string` porque son `bigint` en Postgres.
export interface Review {
  readonly id: string
  readonly patientId: string | null
  readonly patientName: string | null
  readonly branchName: string | null
  readonly date: string | null
  readonly reasonConsult: string | null
  readonly clinicHistory: string | null
  readonly graduationType: string | null
  readonly optometricDiagnosis: string | null
  readonly odEsf: string | null
  readonly odCil: string | null
  readonly odEje: string | null
  readonly odAv: string | null
  readonly oiEsf: string | null
  readonly oiCil: string | null
  readonly oiEje: string | null
  readonly oiAv: string | null
  readonly add: string | null
  readonly dip: string | null
  readonly odCbLc: string | null
  readonly odDiamLc: string | null
  readonly oiCbLc: string | null
  readonly oiDiamLc: string | null
  readonly avSinRxOdLejos: string | null
  readonly avSinRxOiLejos: string | null
  readonly cvOdLejos: string | null
  readonly cvOiLejos: string | null
  readonly avSinRxOdCerca: string | null
  readonly avSinRxOiCerca: string | null
  readonly avConRxOdCerca: string | null
  readonly avConRxOiCerca: string | null
  readonly observations: string | null
}
