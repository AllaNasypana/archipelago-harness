import type { TransactionContext } from '../../../common/unit-of-work.js';
import type { GoalReferences, GoalRef } from '../../goals/contracts/index.js';
import type { WeekCalendar, WeekLock } from '../../weeks/contracts/index.js';
import { isAfterToday } from '../domain/contribution-date.js';
import { ContributionDateInFutureError } from '../domain/errors.js';

/**
 * The lock-check-write step of every Contribution mutation (D-04-12): refuses a future date, locks
 * the weeks (ADR-014), then the Project and Goal, and only then runs the caller's own write, so
 * the refusals follow D-04-23 and a finalization or an archive cannot slip in between.
 */
export class ContributionGate {
  constructor(
    private readonly weekCalendar: WeekCalendar,
    private readonly weekLock: WeekLock,
    private readonly goalReferences: GoalReferences,
  ) {}

  /** `date` is the target date (`null` for Delete); `weekDates` are the dates whose weeks are locked. */
  async run<T>(
    input: {
      caller: { userId: string; workspaceId: string };
      goalId: string;
      date: string | null;
      weekDates: readonly string[];
      goalState: 'new' | 'existing';
    },
    write: (goal: GoalRef) => Promise<T>,
    tx: TransactionContext,
  ): Promise<T> {
    const { caller, goalId, date, weekDates, goalState } = input;
    if (
      date !== null &&
      isAfterToday(date, await this.weekCalendar.today(caller.workspaceId, tx))
    ) {
      throw new ContributionDateInFutureError();
    }
    const weekStarts: string[] = [];
    for (const weekDate of weekDates) {
      const { weekStart } = await this.weekCalendar.weekOf(
        caller.workspaceId,
        weekDate,
        tx,
      );
      weekStarts.push(weekStart);
    }
    await this.weekLock.assertOpen(caller.workspaceId, weekStarts, tx);
    const goal =
      goalState === 'new'
        ? await this.goalReferences.lockForNew(
            { goalId, date: date!, caller },
            tx,
          )
        : await this.goalReferences.lockForExisting(
            { goalId, date, caller },
            tx,
          );
    return write(goal);
  }
}
