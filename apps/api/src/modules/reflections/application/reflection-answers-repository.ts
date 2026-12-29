import type { TransactionContext } from '../../../common/unit-of-work.js';
import type { WeekAnswers } from '../domain/week-answers.js';

export type StoredAnswers = WeekAnswers & { version: number };

export abstract class ReflectionAnswersRepository {
  abstract find(
    ref: { workspaceId: string; weekStart: string },
    tx: TransactionContext,
  ): Promise<StoredAnswers | null>;

  /** `null` when the week already has answers. */
  abstract insertFirst(
    input: { workspaceId: string; weekStart: string; answers: WeekAnswers },
    tx: TransactionContext,
  ): Promise<StoredAnswers | null>;

  /** `null` when `expectedVersion` is not the stored one. */
  abstract update(
    input: {
      workspaceId: string;
      weekStart: string;
      expectedVersion: number;
      answers: WeekAnswers;
    },
    tx: TransactionContext,
  ): Promise<StoredAnswers | null>;
}
