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

/** "Today" as `YYYY-MM-DD` in the zone of the entry that owns `now` (D-03-33). */
export function todayOf(history: readonly TimeZoneEntry[], now: Date): string {
  const nowNs = BigInt(now.getTime()) * 1_000_000n;
  let owner: { entry: TimeZoneEntry; start: bigint } | undefined;
  for (const entry of history) {
    const start = startOf(entry);
    if (start <= nowNs && (owner === undefined || start > owner.start)) {
      owner = { entry, start };
    }
  }
  if (owner === undefined) throw new Error(NO_ENTRY);
  return zonedNow(now, owner.entry.timeZone).toPlainDate().toString();
}
