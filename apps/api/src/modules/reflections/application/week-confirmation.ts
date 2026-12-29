import type { TransactionContext } from '../../../common/unit-of-work.js';
import type { Caller } from '../../goals/contracts/index.js';
import type { PastWeek } from '../../weeks/contracts/index.js';
import { WeekReviewChangedError } from '../domain/errors.js';
import type { KeptGoalsRepository } from './kept-goals-repository.js';
import type { ReflectionAnswersRepository } from './reflection-answers-repository.js';
import { reviewFingerprintOf } from './review-fingerprint.js';
import type { ReviewedGoal, WeekReview } from './week-review.js';

export type ReviewConfirmation = {
  reviewVersion: string;
  answersVersion: number;
};

/**
 * Whether what the user confirmed is still what the week holds (BR-029, D32), keeping the names and
 * states of exactly what was compared (D-08-17).
 */
export class WeekConfirmation {
  constructor(
    private readonly weekReview: WeekReview,
    private readonly answers: ReflectionAnswersRepository,
    private readonly keptGoals: KeptGoalsRepository,
  ) {}

  /** Only for an open week, under its exclusive lock. */
  async confirm(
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
    const ref = {
      workspaceId: caller.workspaceId,
      weekStart: week.weekStart,
    };
    const stored = await this.answers.find(ref, tx);
    if (
      reviewFingerprintOf(read) !== confirmation.reviewVersion ||
      (stored?.version ?? 0) !== confirmation.answersVersion
    ) {
      throw new WeekReviewChangedError();
    }
    // Every Goal the review shows is in the Goals with time, the Original Plan or the progress. A
    // Goal dropped from the plan without any activity is only in the Original Plan.
    const shown = new Map<string, ReviewedGoal>(
      [
        ...read.attention.goals,
        ...(read.attention.original?.goals ?? []),
        ...read.progress,
      ].map((goal) => [goal.goalId, goal]),
    );
    await this.keptGoals.insertAll({ ...ref, goals: [...shown.values()] }, tx);
  }
}
