import { Temporal } from 'temporal-polyfill';

/** One timezone of a Workspace, valid from the local Monday `effectiveFromWeek` (`YYYY-MM-DD`). */
export interface TimeZoneEntry {
  timeZone: string;
  effectiveFromWeek: string;
}

const NO_ENTRY = 'weeks: no timezone entry for the instant';

function zonedNow(instant: Date, timeZone: string): Temporal.ZonedDateTime {
  return Temporal.Instant.fromEpochMilliseconds(
    instant.getTime(),
  ).toZonedDateTimeISO(timeZone);
}

/** The local Monday of the week that contains `instant` in `timeZone` (BR-018). */
export function weekContaining(instant: Date, timeZone: string): string {
  const date = zonedNow(instant, timeZone).toPlainDate();
  return date.subtract({ days: date.dayOfWeek - 1 }).toString();
}

/** Start of the entry's first week: start of that local day, where 00:00 may not exist (ADR-017 DST). */
function startOf(entry: TimeZoneEntry): bigint {
  return Temporal.PlainDate.from(entry.effectiveFromWeek).toZonedDateTime(
    entry.timeZone,
  ).epochNanoseconds;
}

function ownerOf(
  history: readonly TimeZoneEntry[],
  instant: Date,
): { entry: TimeZoneEntry; start: bigint } {
  const instantNs = BigInt(instant.getTime()) * 1_000_000n;
  let owner: { entry: TimeZoneEntry; start: bigint } | undefined;
  for (const entry of history) {
    const start = startOf(entry);
    if (start <= instantNs && (owner === undefined || start > owner.start)) {
      owner = { entry, start };
    }
  }
  if (owner === undefined) throw new Error(NO_ENTRY);
  return owner;
}

/** "Today" as `YYYY-MM-DD` in the zone of the entry that owns `now` (D-03-33). */
export function todayOf(history: readonly TimeZoneEntry[], now: Date): string {
  const { entry } = ownerOf(history, now);
  return zonedNow(now, entry.timeZone).toPlainDate().toString();
}

/** The Monday of `instant` in the zone of the entry that owns it, and that zone (D-05-07). */
export function weekOfInstant(
  history: readonly TimeZoneEntry[],
  instant: Date,
): { weekStart: string; timeZone: string } {
  const { timeZone } = ownerOf(history, instant).entry;
  return { weekStart: weekContaining(instant, timeZone), timeZone };
}

const DATE_FORMAT = /^\d{4}-\d{2}-\d{2}$/;

function plainDateOf(date: string): Temporal.PlainDate {
  if (!DATE_FORMAT.test(date)) {
    throw new RangeError(`weeks: not a YYYY-MM-DD date: ${date}`);
  }
  return Temporal.PlainDate.from(date, { overflow: 'reject' });
}

/** The Monday on or before the calendar `date` (`YYYY-MM-DD`); no timezone involved (BR-018). */
export function mondayOf(date: string): string {
  const day = plainDateOf(date);
  return day.subtract({ days: day.dayOfWeek - 1 }).toString();
}

/** Throws `RangeError` unless `weekStart` is a valid `YYYY-MM-DD` Monday. */
export function assertMonday(weekStart: string): void {
  if (mondayOf(weekStart) !== weekStart) {
    throw new RangeError(`weeks: not a Monday: ${weekStart}`);
  }
}

/** The zone of the entry with the greatest `effectiveFromWeek` <= `weekStart`, else the earliest entry's (D-04-17). */
export function timeZoneOfWeek(
  history: readonly TimeZoneEntry[],
  weekStart: string,
): string {
  let owner: TimeZoneEntry | undefined;
  let earliest: TimeZoneEntry | undefined;
  for (const entry of history) {
    if (
      entry.effectiveFromWeek <= weekStart &&
      (owner === undefined || entry.effectiveFromWeek > owner.effectiveFromWeek)
    ) {
      owner = entry;
    }
    if (
      earliest === undefined ||
      entry.effectiveFromWeek < earliest.effectiveFromWeek
    ) {
      earliest = entry;
    }
  }
  const found = owner ?? earliest;
  if (found === undefined) {
    throw new Error('weeks: no timezone entry for the week');
  }
  return found.timeZone;
}

/** The first week of use: the smallest `effectiveFromWeek` of the history (A2, ADR-014). */
export function firstWeekOf(history: readonly TimeZoneEntry[]): string {
  return history
    .map((entry) => entry.effectiveFromWeek)
    .reduce((first, week) => (week < first ? week : first));
}

/** Reflection reviews it: past, and not before the first week of use (BR-028, D61). */
export function isReviewableWeek(
  history: readonly TimeZoneEntry[],
  weekStart: string,
  currentWeekStart: string,
): boolean {
  return weekStart < currentWeekStart && weekStart >= firstWeekOf(history);
}

/** The Sunday of the week that starts on `weekStart`: Monday + 6 calendar days, DST-safe (BR-018). */
export function weekEndOf(weekStart: string): string {
  assertMonday(weekStart);
  return plainDateOf(weekStart).add({ days: 6 }).toString();
}

/** The seven dates of the week, Monday to Sunday. */
export function weekDaysOf(weekStart: string): string[] {
  assertMonday(weekStart);
  const monday = plainDateOf(weekStart);
  return Array.from({ length: 7 }, (_, days) =>
    monday.add({ days }).toString(),
  );
}

/** The first instants of `date` and of the next day in `timeZone`; a day may last 23 or 25 hours (ADR-017). */
export function dayBoundsOf(
  date: string,
  timeZone: string,
): { start: Date; end: Date } {
  const day = plainDateOf(date);
  const instantOf = (plain: Temporal.PlainDate): Date =>
    new Date(plain.toZonedDateTime(timeZone).epochMilliseconds);
  return { start: instantOf(day), end: instantOf(day.add({ days: 1 })) };
}

/**
 * The earlier of the two local Mondays: in the zone of the week before and in the week's own. They
 * differ only when a timezone entry takes effect in that week, so no instant falls between weeks.
 */
function weekStartInstant(
  history: readonly TimeZoneEntry[],
  weekStart: string,
): Date {
  const [previous, own] = [weekAfter(weekStart, -1), weekStart].map((week) =>
    dayBoundsOf(weekStart, timeZoneOfWeek(history, week)).start.getTime(),
  );
  return new Date(Math.min(previous!, own!));
}

/** The first instant of the week and of the next one, as `weekOfInstant` splits them (D-05-07). */
export function weekBoundsOf(
  history: readonly TimeZoneEntry[],
  weekStart: string,
): { start: Date; end: Date } {
  return {
    start: weekStartInstant(history, weekStart),
    end: weekStartInstant(history, weekAfter(weekStart, 1)),
  };
}

export type WeekKind = 'past' | 'current' | 'future';

/** True only for a valid `YYYY-MM-DD` Monday; never throws. */
export function isMonday(date: string): boolean {
  try {
    return mondayOf(date) === date;
  } catch {
    return false;
  }
}

/** `weekStart` plus `count` calendar weeks, DST-safe (BR-020 D40, ADR-017). */
export function weekAfter(weekStart: string, count: number): string {
  return plainDateOf(weekStart).add({ weeks: count }).toString();
}

/**
 * At most `take` weeks before the earlier of `before` and the current Monday, newest first, down to
 * the first week of use (BR-028); throws as `todayOf` on a history without an entry for `now`.
 */
export function pastWeeksOf(
  history: readonly TimeZoneEntry[],
  now: Date,
  page: { before: string | null; take: number },
): {
  weeks: { weekStart: string; weekEnd: string; timeZone: string }[];
  firstWeekEnd: string;
} {
  const current = mondayOf(todayOf(history, now));
  const first = firstWeekOf(history);
  let weekStart =
    page.before !== null && page.before < current ? page.before : current;
  const weeks: { weekStart: string; weekEnd: string; timeZone: string }[] = [];
  while (weekStart > first && weeks.length < page.take) {
    weekStart = weekAfter(weekStart, -1);
    weeks.push({
      weekStart,
      weekEnd: weekEndOf(weekStart),
      timeZone: timeZoneOfWeek(history, weekStart),
    });
  }
  return { weeks, firstWeekEnd: weekEndOf(first) };
}

/** Where the week starting on `weekStart` lies against the current Monday (`YYYY-MM-DD` order). */
export function weekKindOf(
  weekStart: string,
  currentWeekStart: string,
): WeekKind {
  if (weekStart === currentWeekStart) return 'current';
  return weekStart < currentWeekStart ? 'past' : 'future';
}
