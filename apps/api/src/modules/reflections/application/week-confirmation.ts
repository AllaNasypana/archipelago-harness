import type { TransactionContext } from '../../../common/unit-of-work.js';
import type { Caller } from '../../goals/contracts/index.js';
import type { PastWeek } from '../../weeks/contracts/index.js';
import { WeekReviewChangedError } from '../domain/errors.js';
import type { ReflectionAnswersRepository } from './reflection-answers-repository.js';
import { reviewFingerprintOf } from './review-fingerprint.js';
import type { WeekReview } from './week-review.js';

export type ReviewConfirmation = {
  reviewVersion: string;
  answersVersion: number;
};

/** Whether what the user confirmed is still what the week holds (BR-029, D32). */
export class WeekConfirmation {
  constructor(
    private readonly weekReview: WeekReview,
    private readonly answers: ReflectionAnswersRepository,
  ) {}

  /** Only for an open week, under its exclusive lock. */
  async assertCurrent(
    input: {
      caller: Caller;
      week: PastWeek;
      confirmation: ReviewConfirmation;
    },
    tx: TransactionContext,
  ): Promise<void> {
    const { caller, week, confirmation } = input;
    const read = await this.weekReview.of(
      { caller, week, finalizedAt: null },
      tx,
    );
    const stored = await this.answers.find(
      { workspaceId: caller.workspaceId, weekStart: week.weekStart },
      tx,
    );
    if (
      reviewFingerprintOf(read) !== confirmation.reviewVersion ||
      (stored?.version ?? 0) !== confirmation.answersVersion
    ) {
      throw new WeekReviewChangedError();
    }
  }
}
