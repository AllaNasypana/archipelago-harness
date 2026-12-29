/** The asked week is not a past week since the first week of use (D-08-12). */
export class WeekNotReviewableError {
  readonly code = 'week_not_reviewable';
}

/** The confirmed review or answers are no longer the current ones. Carries no version. */
export class WeekReviewChangedError {
  readonly code = 'week_review_changed';
}

/** The sent version is not the stored one (ADR-012). Carries no answer text. */
export class StaleAnswersWriteError extends Error {}

/** An answer is over the limit (BR-031). Carries no answer text. */
export class AnswerTooLongError extends Error {}
