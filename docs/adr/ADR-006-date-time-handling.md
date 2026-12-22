# ADR-006 — Date and time handling

- **Status:** Accepted (2026-11-12)
- **Deciders:** project owner
- **Related:** AGENTS.md §5 (project-wide conventions; open when this ADR was written); `apps/api/docs/api-patterns.md` §4; BRD
  BR-018 (week definition and timezone); EPIC-01 backlog Open questions (first needed by
  US-00-02-api)

## Context

Stories need points in time (outbox next-attempt time, token expiry, session 30-day / 7-day
limits, cooldowns) and later calendar dates in a user's timezone (a week is identified by its
local Monday with a timezone fixed for that week, BR-018). Without a convention each story would
pick its own storage type, wire format and way of reading "now", and time-dependent rules would be
hard to test.

## Options

|       | Option                                              | For                                                               | Against                                              |
| ----- | --------------------------------------------------- | ----------------------------------------------------------------- | ---------------------------------------------------- |
| **A** | UTC instants + local calendar dates, no library yet | Unambiguous comparisons; no dependency until arithmetic needs one | Timezone arithmetic later needs a library decision   |
| **B** | Same as A, plus a date library now                  | Arithmetic ready                                                  | Dependency without a current use case (AGENTS.md §5) |
| **C** | Store local times                                   | Matches what users see                                            | Breaks comparisons and expiry across zones           |

## Decision

**Option A.**

- **Instants** (a moment: created, expires, next attempt): PostgreSQL `timestamptz`
  (`@db.Timestamptz(3)` in Prisma), JavaScript `Date` in code, ISO 8601 UTC with milliseconds and
  `Z` on the wire (`2026-11-12T16:19:01.000Z`). All arithmetic and comparisons are in UTC.
- **Calendar dates** (a day, e.g. a week's local Monday): PostgreSQL `date`, a `YYYY-MM-DD` string
  in code and on the wire, never a `Date`. When the day depends on a timezone, the IANA timezone
  name (e.g. `Europe/Kyiv`) is stored next to it.
- **Durations** (expiry, cooldown, retry delay) are configured in whole milliseconds or seconds
  with the unit in the name (`resetTokenTtlSeconds`).
- **"Now"** comes from an injectable `Clock` port (`now(): Date`) in `src/common/`; domain and
  application code never call `new Date()` / `Date.now()` directly, so tests control time. The
  first story that needs it adds it.
- **Database "now"**: a column default `now()` is allowed for audit timestamps (`created_at`,
  `updated_at`); rule decisions (expiry, eligibility) use the `Clock`.
- No date library is added now. The first story that needs timezone arithmetic (EPIC-06 week
  boundaries) chooses one in its plan. _2026-11-25: decided by ADR-017 — `temporal-polyfill`,
  only inside the `weeks` module (ADR-014)._
- `apps/web` formats instants for display in the user's locale and timezone; it sends and
  receives the wire formats above.

## Consequences

- US-00-02-api (next-attempt time) and the token / session stories of EPIC-01 follow this.
- api-patterns §4 drops "date/time handling" and points here.
- Tests of time-dependent rules use a fake `Clock`, not timers or real waits, wherever possible.
