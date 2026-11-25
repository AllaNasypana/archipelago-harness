# ADR-017 — Date library for timezone arithmetic

- **Status:** Accepted (2026-11-25, project owner) — the library and where it may be used were
  chosen by the owner; the details marked _(detail)_ were added while writing and can be vetoed
- **Deciders:** project owner
- **Related:** AGENTS.md §2, §3.8, §5; `apps/api/AGENTS.md`; `apps/api/docs/api-patterns.md` §4;
  BRD BR-018, D22; ADR-006 (instants, calendar dates, `Clock`), ADR-014 (`weeks` module). First
  needed by the story that creates the `weeks` module

## Context

ADR-006 fixed how time is stored and sent — UTC instants, `YYYY-MM-DD` calendar dates, a `Clock`
port — and left the library for timezone arithmetic to the first story that needs it. ADR-014
put all of that arithmetic into one module, `weeks`: the Monday 00:00 that starts a week in an
IANA timezone, the week that contains an instant, "today" for a Workspace, the boundaries of a
week as instants. These must be right across daylight-saving changes. The repository has no date
dependency today; it runs on Node 24, which has no built-in `Temporal`.

## Options

|       | Option                                 | For                                                                              | Against                                                            |
| ----- | -------------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| **A** | `temporal-polyfill`                    | The standard API; a real calendar-date type; explicit DST rules; removable later | A polyfill until the runtime ships `Temporal`                      |
| **B** | `date-fns` + `@date-fns/tz`            | Widely used                                                                      | Built on `Date`: a calendar date is a convention, not a type       |
| **C** | Luxon                                  | Mature, zones built in                                                           | Own API, no calendar-date type, a rewrite when `Temporal` arrives  |
| **D** | No library (`Intl`, or SQL `AT TIME ZONE`) | No dependency                                                                | DST handled by hand; the SQL variant moves a domain rule into the database |

## Decision

**Option A, used only inside the `weeks` module of `apps/api`.**

- **Dependency.** `temporal-polyfill` is added to `apps/api` by the story that creates `weeks`,
  not before (AGENTS.md §5). It is imported explicitly (`import { Temporal } from
  'temporal-polyfill'`); the global object is not patched. _(detail)_
- **Boundary.** Only `modules/weeks/domain/` imports it. It is plain TypeScript with no
  framework, so the domain rule of AGENTS.md §3.8 holds. No `Temporal` type appears in the
  module's `contracts/`, in a DTO, in Prisma code or in another module: across the boundary a
  calendar date is a `YYYY-MM-DD` string, an instant is a `Date`, a timezone is an IANA name
  (ADR-006).
- **Other modules** do no timezone arithmetic. They ask the `weeks` contract (ADR-014). Adding
  or subtracting a fixed duration from an instant in UTC (a token expiry, a cooldown) is not
  timezone arithmetic and stays plain `Date` code.
- **`apps/web`** does not get the dependency. It never computes a week boundary or "today"
  (ADR-014) and formats dates for display with the built-in `Intl` through the i18n layer.
- **"Now"** still comes from the `Clock` port; the module converts `clock.now()` and never calls
  `Temporal.Now`.
- **Daylight saving.** _(detail)_ A week starts at the first instant of its Monday in the week's
  timezone — `PlainDate.toZonedDateTime(timeZone)`, which is the start of the day even where
  00:00 does not exist on that date. A week is therefore not always 168 hours long; nothing may
  assume it is. Where a wall-clock time must be resolved, the default `compatible` rule is used.
- **Timezone data** comes from the runtime's ICU through `Intl`, the same source that validates
  a timezone name at registration (`resolveTimeZone`), so a name accepted there is always usable
  here. It is updated with Node. _(detail)_
- **Tests.** The module's unit tests cover, with a fake `Clock`: a week across the spring and the
  autumn clock change in `Europe/Kyiv`, a timezone west and east of UTC around Monday midnight,
  `UTC`, and a zone with a non-hour offset.

## Consequences

- ADR-006's "no date library is added now" is closed by this ADR; ADR-014's note that the
  library is chosen in the story plan is replaced by it.
- api-patterns §4 has no open convention left.
- When the pinned Node version ships `Temporal`, the import is replaced by the global and the
  dependency removed; the code does not change. That is a chore, not an ADR.
- A need for timezone arithmetic outside `weeks` is a sign that the `weeks` contract lacks an
  operation; it is added there instead of importing the library elsewhere.
- A lint rule that forbids the import outside `modules/weeks/` is added with the dependency.
