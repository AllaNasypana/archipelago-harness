/** A touched week is finalized (BR-015); the caller maps it to its own `409` (ADR-008). */
export class WeekFinalizedError {
  readonly code = 'week_finalized';
  constructor(readonly weekStart: string) {}
}
