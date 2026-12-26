import type { Clock } from '../../../common/clock.js';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import {
  dayBoundsOf,
  firstWeekOf,
  isReviewableWeek,
  mondayOf,
  pastWeeksOf,
  timeZoneOfWeek,
  todayOf,
  weekContaining,
  weekAfter,
  weekBoundsOf,
  weekDaysOf,
  weekEndOf,
  weekKindOf,
  weekOfInstant,
} from '../domain/week.js';
import type { WeekKind } from '../domain/week.js';
import type { TimeZoneHistoryRepository } from './time-zone-history-repository.js';

export interface DayBounds {
  start: Date;
  end: Date;
}

export interface WeekRef {
  weekStart: string;
  timeZone: string;
}

export interface RelativeWeek extends WeekRef {
  weekEnd: string;
  firstWeekStart: string;
}

export interface WeekPosition {
  weekStart: string;
  weekEnd: string;
  timeZone: string;
  kind: WeekKind;
  currentWeekStart: string;
  reviewable: boolean;
}

export interface PastWeek extends WeekRef {
  weekEnd: string;
  bounds: { start: Date; end: Date };
}

export interface PastWeeks {
  weeks: (WeekRef & { weekEnd: string })[];
  firstWeekEnd: string;
}

/** What other modules ask of `weeks` (ADR-014): both calls run inside the caller's transaction. */
export class WeekCalendar {
  constructor(
    private readonly clock: Clock,
    private readonly history: TimeZoneHistoryRepository,
  ) {}

  /** Writes the Workspace's first entry: the local Monday of `at` in `timeZone`. */
  async startHistory(
    workspaceId: string,
    timeZone: string,
    at: Date,
    tx: TransactionContext,
  ): Promise<void> {
    await this.history.insert(
      {
        workspaceId,
        timeZone,
        effectiveFromWeek: weekContaining(at, timeZone),
      },
      tx,
    );
  }

  /** The current calendar date (`YYYY-MM-DD`) of the Workspace; throws when no entry owns now. */
  async today(workspaceId: string, tx: TransactionContext): Promise<string> {
    const entries = await this.history.listOf(workspaceId, tx);
    return todayOf(entries, this.clock.now());
  }

  /** The week containing today: its Monday and Sunday (US-04-05-api); throws when no entry owns now. */
  async currentWeek(
    workspaceId: string,
    tx: TransactionContext,
  ): Promise<{ weekStart: string; weekEnd: string }> {
    const weekStart = mondayOf(await this.today(workspaceId, tx));
    return { weekStart, weekEnd: weekEndOf(weekStart) };
  }

  /** The week (Monday and its fixed timezone) of a local date `YYYY-MM-DD` (BR-018, D-04-17). */
  async weekOf(
    workspaceId: string,
    date: string,
    tx: TransactionContext,
  ): Promise<WeekRef> {
    const weekStart = mondayOf(date);
    const entries = await this.history.listOf(workspaceId, tx);
    return { weekStart, timeZone: timeZoneOfWeek(entries, weekStart) };
  }

  /**
   * The week and zone of each instant, in input order, from one history read. Differs from `weekOf`
   * only in the gap after a westward change (D-05-07); throws as `today` before the first entry.
   */
  async weeksOfInstants(
    workspaceId: string,
    instants: readonly Date[],
    tx: TransactionContext,
  ): Promise<WeekRef[]> {
    if (instants.length === 0) return [];
    const entries = await this.history.listOf(workspaceId, tx);
    return instants.map((instant) => weekOfInstant(entries, instant));
  }

  /** The first instants of a local date and of the next day, in the timezone of the date's week (D-04-17). */
  async dayBounds(
    workspaceId: string,
    date: string,
    tx: TransactionContext,
  ): Promise<DayBounds> {
    const { timeZone } = await this.weekOf(workspaceId, date, tx);
    return dayBoundsOf(date, timeZone);
  }

  /** The week, its kind, whether it is reviewable and the current Monday; throws as `today`. */
  async positionOf(
    workspaceId: string,
    weekStart: string,
    tx: TransactionContext,
  ): Promise<WeekPosition> {
    const entries = await this.history.listOf(workspaceId, tx);
    const currentWeekStart = mondayOf(todayOf(entries, this.clock.now()));
    return {
      weekStart,
      weekEnd: weekEndOf(weekStart),
      timeZone: timeZoneOfWeek(entries, weekStart),
      kind: weekKindOf(weekStart, currentWeekStart),
      currentWeekStart,
      reviewable: isReviewableWeek(entries, weekStart, currentWeekStart),
    };
  }

  /** The week `weeksFromCurrent` calendar weeks from the current one (BR-018, D-04-17). */
  async relativeWeek(
    workspaceId: string,
    weeksFromCurrent: number,
    tx: TransactionContext,
  ): Promise<RelativeWeek> {
    const entries = await this.history.listOf(workspaceId, tx);
    const currentWeekStart = mondayOf(todayOf(entries, this.clock.now()));
    const weekStart = weekAfter(currentWeekStart, weeksFromCurrent);
    return {
      weekStart,
      weekEnd: weekEndOf(weekStart),
      timeZone: timeZoneOfWeek(entries, weekStart),
      firstWeekStart: firstWeekOf(entries),
    };
  }

  /** A page of past weeks from one history read and one `Clock` read; see `pastWeeksOf`. */
  async pastWeeks(
    workspaceId: string,
    page: { before: string | null; take: number },
    tx: TransactionContext,
  ): Promise<PastWeeks> {
    const entries = await this.history.listOf(workspaceId, tx);
    return pastWeeksOf(entries, this.clock.now(), page);
  }

  /**
   * The asked week with its bounds as instants, from one history read and one `Clock` read; `null`
   * unless it is a past week from the first week of use on. Throws as `today`.
   */
  async pastWeek(
    workspaceId: string,
    weekStart: string,
    tx: TransactionContext,
  ): Promise<PastWeek | null> {
    const entries = await this.history.listOf(workspaceId, tx);
    // The latest past week before the next Monday is the asked one only if it is such a week.
    const { weeks } = pastWeeksOf(entries, this.clock.now(), {
      before: weekAfter(weekStart, 1),
      take: 1,
    });
    const [found] = weeks;
    if (found?.weekStart !== weekStart) return null;
    return { ...found, bounds: weekBoundsOf(entries, weekStart) };
  }

  /** The Sunday of the week starting on the Monday `weekStart`. */
  weekEndOf(weekStart: string): string {
    return weekEndOf(weekStart);
  }

  /** The seven dates of the week starting on the Monday `weekStart`. */
  weekDaysOf(weekStart: string): string[] {
    return weekDaysOf(weekStart);
  }

  /** `weekStart` plus `count` calendar weeks. */
  weekAfter(weekStart: string, count: number): string {
    return weekAfter(weekStart, count);
  }
}
