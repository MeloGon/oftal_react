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

export interface ReviewMeasureFields {
  readonly reasonConsult: string
  readonly clinicHistory: string
  readonly graduationType: string
  readonly optometricDiagnosis: string
  readonly odEsf: string
  readonly odCil: string
  readonly odEje: string
  readonly odAv: string
  readonly oiEsf: string
  readonly oiCil: string
  readonly oiEje: string
  readonly oiAv: string
  readonly add: string
  readonly dip: string
  readonly odCbLc: string
  readonly odDiamLc: string
  readonly oiCbLc: string
  readonly oiDiamLc: string
  readonly avSinRxOdLejos: string
  readonly avSinRxOiLejos: string
  readonly cvOdLejos: string
  readonly cvOiLejos: string
  readonly avSinRxOdCerca: string
  readonly avSinRxOiCerca: string
  readonly avConRxOdCerca: string
  readonly avConRxOiCerca: string
  readonly observations: string
}

export interface CreateReviewInput extends ReviewMeasureFields {
  readonly patientId: string
  readonly patientName: string
  readonly branchName: string
  /** Fecha en formato ISO `yyyy-MM-dd`. */
  readonly date: string
}

export interface UpdateReviewInput extends ReviewMeasureFields {
  readonly id: string
}

/** Contrato de acceso a medidas/revisiones (≈ `ReviewRepository` en `oftal_web`). */
export interface ReviewsRepository {
  listByPatient(patientId: string): Promise<Review[]>
  create(input: CreateReviewInput): Promise<void>
  update(input: UpdateReviewInput): Promise<void>
  delete(id: string): Promise<void>
}
