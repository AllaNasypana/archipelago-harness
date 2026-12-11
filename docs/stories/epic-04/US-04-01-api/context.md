---
artifact_type: context
story: US-04-01-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-08T10:17:58Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-04/US-04-01-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/api/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/api-patterns.md, commit: 63841d71728f }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: a9dd6f552ed6 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 55684421d422 }
  - { path: apps/api/docs/patterns/06-persistence-logging.md, commit: b6de1b9b17ff }
  - { path: docs/architecture/module-map.md, commit: 03e7e57b7fca }
---

# US-04-01-api — Context

## Story in one line

Complete the `weeks` module (ADR-014) beyond the first slice of US-03-11-api: a Workspace-scoped
week row `(workspace_id, week_start)` with `finalized_at`, a contract operation "the week of a
local date" (Monday + the week's fixed timezone), and a contract operation "assert these weeks
are open" that creates the rows on first use and takes `FOR SHARE` locks in ascending
`week_start` inside the caller's transaction, raising the module's "week finalized" error. No
HTTP endpoint, no Finalize action (EPIC-08); finalized weeks and the race are proven with
test-set `finalized_at` and a concurrent exclusive lock (D-04-10).

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-013

> - **Rule:** Not in the future; defaults to Today in the timezone of the current week (the profile timezone, except after a timezone change, which applies from the next week — BR-018); "not in the future" is judged by the same Today; week membership uses that week's fixed timezone.

#### BR-015

> - **Rule:** No create/edit/delete in a finalized week; cross-week date change requires both weeks unfinalized, else the whole update is rejected atomically. Restoring an entity never unlocks a finalized Contribution.

#### BR-018

> - **Rule:** Week = [Monday 00:00, next Monday 00:00) in the week's snapshotted IANA timezone; profile timezone change applies from the next calendar week and never re-buckets history. Week ID = local Monday date.

> - **Rule (cont., D22):** A week's timezone is fixed when the week starts (its Monday 00:00). Until then a future week follows the profile timezone, also when a plan for it is already confirmed; the plan stays attached to the same Monday date. A week without any record has the timezone that was in effect when it started.

#### A2

> - `A2 (S8 D03):` "User's first week of app use" = the calendar week (in the registration timezone) containing account creation.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### NFR-003

> - **Requirement:** Name uniqueness, progress updates, plan versions, reflection drafts and finalization are safe under concurrent requests; stale writes are rejected, never silently overwritten; finalized history cannot be modified by a race.

### docs/epics/EPIC-04_Contributions_Management.md

#### §4 items 5–7, 9

> 5. Once a week is finalized, all its Contributions are read-only: no Edit or Delete.
> 6. Cross-week Date changes require **both** source and destination weeks to be open.
> 7. Week boundaries are determined using the timezone fixed for each respective week; changing profile timezone affects future weeks only and never migrates historical Contributions between weeks.

> 9. The backend must handle concurrent finalization and mutations atomically so a finalized week cannot be modified by a race condition.

#### §4 approved error reason

> - `Week finalized`

#### CON-AC-12

> - **CON-AC-12:** Historical Contributions are allowed only in unfinalized weeks.

#### CON-AC-17

> - **CON-AC-17:** Creation in a finalized week is rejected.

#### CON-AC-21

> - **CON-AC-21:** Each historical week retains its fixed timezone and boundaries.

#### CON-AC-22

> - **CON-AC-22:** Profile timezone changes do not migrate historical Contributions.

#### CON-AC-41

> - **CON-AC-41:** Concurrent finalization and Contribution mutations cannot alter finalized history.

#### §11 — serialization

> - Ensure finalization checks and mutations are serialized or otherwise protected from races.

#### §11 — Week contract (prerequisite)

> - **Week contract (prerequisite).** This is the first epic that needs a week's identity, its fixed timezone and its finalized state (§4), and it is delivered before EPIC-08. ADR-014 gives them to a new `weeks` module, introduced no later than the first api story of this epic (earlier if EPIC-03's Overdue indicator takes its first slice): the timezone of a week is fixed when the week starts (BR-018, D22) and every mutation asserts "week open" through the module's contract inside its own transaction. Until EPIC-08 adds the Finalize action no week is finalized, but every Contribution mutation is written against that contract from the start, so EPIC-08 adds no check to this module.

### docs/adr/ADR-014-weeks-module.md

#### Ownership

> `apps/api/src/modules/weeks/` owns three things and nothing else: the timezone that applies to each week, the identity and boundaries of a week, and whether a week is finalized. It depends on no other domain module. `contributions`, `goals` (progress), `focus`, `analytics` and `reflections` depend on its `contracts/`; it never imports them.

#### Timezone per week — timezone of a week

> - The timezone of week `W` is the entry with the greatest `effective_from_week` ≤ `W`. This is D22 without a scheduled job: a week that has started can no longer be affected by a change, a future week follows the latest change made before it starts, and a week with no record of any kind still has a defined timezone.

#### Contract — operations of this story (and the one out of scope)

> Other modules use only these operations, inside their own transaction:

> | the week of a local date | Contribution date → week; `?week=YYYY-MM-DD` validation (must be a Monday) |

> | assert that the given weeks are open | Every mutation of week-owned data; takes the lock described below |
> | mark a week finalized | Only the finalization workflow of EPIC-08 |

#### Finalized state and the lock

> - A week has a row `(workspace_id, week_start)` with `finalized_at` (null while open). The row is created on first use.
> - A mutation of week-owned data calls "assert open" for every week it touches (both weeks of a cross-week Contribution edit) before changing anything. The call ensures the row exists and takes a shared row lock on it; a finalized week raises the module's error, which the caller maps to its own `409` code (EPIC-04 "Week finalized").
> - Finalization takes an exclusive lock on the same row, so it waits for running mutations and later mutations see the finalized state. Neither side can slip between check and write.
> - Lock order, to avoid deadlocks: week rows first, in ascending `week_start`, then the module's own rows. This extends api-patterns §1.
> - Until EPIC-08 ships nothing sets `finalized_at`, but every mutation written from EPIC-04 on already calls the contract.

#### Web

> The browser and the BFF never compute week boundaries or "today". They send local dates (`YYYY-MM-DD`) and receive the week and its status from the API read models.

#### Consequences — patterns and deletion

> - `apps/api/AGENTS.md` lists `weeks/` and `workflows/week-finalization/`; api-patterns §4 drops "week" and gains the lock-order rule when the module is accepted.

> - Account deletion (FR-046) removes the module's rows by `workspace_id`.

### docs/adr/ADR-005-id-strategy.md

#### Decision — primary key

> - Every `app` table's primary key is `id uuid` with default `uuidv7()`; in Prisma: `id String @id @default(dbgenerated("uuidv7()")) @db.Uuid`.

### docs/adr/ADR-006-date-time-handling.md

#### Decision — calendar dates

> - **Calendar dates** (a day, e.g. a week's local Monday): PostgreSQL `date`, a `YYYY-MM-DD` string in code and on the wire, never a `Date`. When the day depends on a timezone, the IANA timezone name (e.g. `Europe/Kyiv`) is stored next to it.

#### Decision — "now"

> - **"Now"** comes from an injectable `Clock` port (`now(): Date`) in `src/common/`; domain and application code never call `new Date()` / `Date.now()` directly, so tests control time. The first story that needs it adds it.

> - **Database "now"**: a column default `now()` is allowed for audit timestamps (`created_at`, `updated_at`); rule decisions (expiry, eligibility) use the `Clock`.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — ownership column

> - **Ownership column.** Every table that holds Workspace data carries `workspace_id uuid NOT NULL` with a foreign key to `app.workspaces` — child tables too (a Goal, a Contribution, a Progress Event, a plan version, a Reflection), not only the root of an aggregate. A child's `workspace_id` equals its parent's; where both tables belong to one module this is enforced by a composite foreign key `(parent_id, workspace_id)`. Indexes and unique constraints that scope by Workspace start with `workspace_id`.

#### Decision — resolution

> - **Resolution.** The `workspaces` module publishes one application contract that returns the caller's Workspace for a `userId` inside the caller's transaction. A use case takes `principal.userId` (`@CurrentPrincipal()`, api-patterns §8), resolves the Workspace through that contract, and passes `workspaceId` on. No endpoint accepts a Workspace ID from the URL, query or body.

#### Decision — tests

> - **Tests.** Every module has an integration or e2e test that reads and mutates each of its resources as a user of another Workspace and expects `403`, and lists them and expects an empty result.

### docs/adr/ADR-008-api-error-format.md

#### Decision — domain errors

> Domain errors are plain classes carrying a `code`; the presentation layer maps them to a status.

### docs/adr/ADR-017-date-library.md

#### Decision — boundary

> - **Boundary.** Only `modules/weeks/domain/` imports it. It is plain TypeScript with no framework, so the domain rule of AGENTS.md §3.8 holds. No `Temporal` type appears in the module's `contracts/`, in a DTO, in Prisma code or in another module: across the boundary a calendar date is a `YYYY-MM-DD` string, an instant is a `Date`, a timezone is an IANA name (ADR-006).

#### Decision — "now" and tests

> - **"Now"** still comes from the `Clock` port; the module converts `clock.now()` and never calls `Temporal.Now`.

> - **Tests.** The module's unit tests cover, with a fake `Clock`: a week across the spring and the autumn clock change in `Europe/Kyiv`, a timezone west and east of UTC around Monday midnight, `UTC`, and a zone with a non-hour offset.

### docs/stories/epic-04/decisions.md

#### D-04-08

> - **Decision:** The rest of ADR-014 — week rows, the finalized state, the shared lock that every Contribution mutation takes, the week of a local date — is the first api story (US-04-01-api), with no HTTP endpoint. The web never computes "today" or a week (ADR-014 → Web, ADR-017), so an api read returns today, the current week and the week of a given date (US-04-02-api); the Add dialog, the DatePicker limit, the default range line, the Goal Details link and the cross-week status line use it.

#### D-04-10

> - **Decision:** Nothing can finalize a week before EPIC-08 (ADR-014). The finalized-week rules (CON-AC-12, 17–20, 28, 41) are proven with a week whose `finalized_at` is set by the test or a seed, and the race with a running mutation with a concurrent lock in an integration test. EPIC-08 proves the same with its Finalize action and its workflow.

> A profile timezone change arrives with EPIC-09: CON-AC-21, 22 are proven with a second timezone-history entry written by the test (D-03-33).

#### D-04-12 item 3 (the consumer of the contract)

> 3. **One internal function** of `contributions`, added by Create: lock the weeks (one or more, ascending, ADR-014), check the Goal through the eligibility contract (US-04-03-api), run the caller's write, in one transaction. Edit and Delete reuse it.

#### D-04-14 hand-off

> - **Hands off to:** EPIC-09 (§10 item 6: the week boundary after a timezone change — a gap after a move west, an overlap after a move east; suggested rule, to be confirmed and written into ADR-014 by the timezone story: the current week is the latest week that has started, and "today" is the date in its timezone, so the date never goes back)

#### D-04-16 order

> Backlog order: US-04-01-api, US-04-02-api, US-04-20-web, then US-00-25-web.

### docs/stories/epic-03/decisions.md

#### D-03-03

> Week rows, the finalized state, the lock and the other contract operations stay with EPIC-04's first story.

#### D-03-33

> - **Decision:** For an instant, the Workspace's timezone is that of the entry whose `effective_from_week` Monday 00:00, taken in the entry's **own** timezone, is the latest instant ≤ the given instant. Moving east (overlap) the new entry takes over at its own Monday 00:00; moving west (gap) the old entry keeps the instant until the new entry's Monday 00:00. `weeks` implements it in US-03-11-api and unit-tests it with two entries both ways; EPIC-04 and EPIC-09 (which writes the second entry) inherit it.

## Existing code

| What                                                                                                                                                                  | Where                                                                                                              | Use                                                                                                                                                                                                                       |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `WeeksModule` (imports `DatabaseModule`, provides `Clock`, exports `WeekCalendar`)                                                                                    | `apps/api/src/modules/weeks/weeks.module.ts`                                                                       | extend; add the new providers and exports                                                                                                                                                                                 |
| `WeekCalendar.startHistory`, `.today` (both take `tx`)                                                                                                                | `weeks/application/week-calendar.ts`, re-exported by `weeks/contracts/index.ts`                                    | the published contract; consumers: `goals` (`GetGoal`), `workflows/registration`                                                                                                                                          |
| `weekContaining(instant, tz)`, `todayOf(history, now)`, `TimeZoneEntry`                                                                                               | `weeks/domain/week.ts` (only file importing `temporal-polyfill` 1.0.9)                                             | `todayOf` is **instant**-based (D-03-33) and throws with no owning entry; the week of a local date follows ADR-014's **week**-based rule (greatest `effective_from_week` ≤ W) — a separate domain function, not `todayOf` |
| `TimeZoneHistoryRepository.listOf(workspaceId, tx)` + Prisma adapter (raw SQL, `to_char`)                                                                             | `weeks/application/time-zone-history-repository.ts`, `weeks/infrastructure/prisma-time-zone-history-repository.ts` | reuse for the week's timezone                                                                                                                                                                                             |
| `WorkspaceTimeZoneRecord` / `app.workspace_time_zones`; migration with the Monday `CHECK (extract(isodow …) = 1)` and the backfill from the owner's registration week | `prisma/schema.prisma` (l. 276–286), `prisma/migrations/20261204105503_add_weeks_workspace_time_zones/`            | precedent for the new table: `id uuidv7`, `@@unique([workspaceId, weekStart])`, FK `RESTRICT`, Monday CHECK, date via raw SQL only (pattern 06)                                                                           |
| `UnitOfWork`, `TransactionContext`, `prismaClientOf(tx)`                                                                                                              | `src/common/unit-of-work.ts`, `src/infrastructure/database/prisma-unit-of-work.ts`                                 | every contract call takes the caller's `tx` (pattern 01)                                                                                                                                                                  |
| `FOR SHARE` raw read in the caller's `tx`                                                                                                                             | `projects/infrastructure/prisma-project-repository.ts:189`                                                         | idiom for the shared lock                                                                                                                                                                                                 |
| Lock-wait int test ("holds a lock that makes an UPDATE of the row wait until the transaction ends")                                                                   | `projects/infrastructure/prisma-project-repository.find-for-share.int-spec.ts`                                     | precedent for AC-4                                                                                                                                                                                                        |
| `WEEK_VECTORS` (zones, instants, Mondays)                                                                                                                             | `apps/api/test/support/week-vectors.ts`                                                                            | reuse in unit tests (ADR-017 Tests)                                                                                                                                                                                       |
| `createUserWithWorkspace()` (UTC from Monday `2000-01-03`; `{ withTimeZone: false }` → none)                                                                          | `apps/api/test/support/project-fixtures.ts`                                                                        | int-test fixture                                                                                                                                                                                                          |
| `cleanIdentity()` deletes `workspace_time_zones` (guarded by `tableExists`) before `workspaces`                                                                       | `apps/api/test/support/identity-fixtures.ts:393`                                                                   | the new table needs the same delete, or FK `RESTRICT` breaks cleanup                                                                                                                                                      |
| oxlint `no-restricted-imports`: `temporal-polyfill` only in `weeks/domain`; `weeks` imports no other module; one folder level per layer                               | `apps/api/.oxlintrc.json`                                                                                          | new files stay within it (pattern 06)                                                                                                                                                                                     |
| Empty `contributions` module folders (`.gitkeep`)                                                                                                                     | `apps/api/src/modules/contributions/`                                                                              | untouched; the first consumer is US-04-04-api                                                                                                                                                                             |

## Answered by the repository

| #   | Question                                                                      | Answer                                                                                                                                                                                                          | Source                                                             |
| --- | ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| R1  | Is the week ID of a local date timezone-dependent?                            | No: the Monday on or before the date (calendar arithmetic). Only its timezone (and boundaries as instants) depends on the history                                                                               | BR-018, ADR-014 → Timezone per week                                |
| R2  | Which timezone does a week get?                                               | The entry with the greatest `effective_from_week` ≤ the week's Monday; a later entry (from a later Monday) never changes an earlier week                                                                        | ADR-014, D22, CON-AC-21/22                                         |
| R3  | Row shape                                                                     | `id uuid` PK `uuidv7()`; `workspace_id uuid NOT NULL` FK `app.workspaces` (`RESTRICT`); `week_start date` (Monday CHECK, raw SQL only); `finalized_at timestamptz(3)` null; unique `(workspace_id, week_start)` | ADR-005, ADR-006, ADR-011, ADR-014, pattern 06                     |
| R4  | Is there an HTTP endpoint, a Finalize operation, or a "status of weeks" read? | No. "Mark finalized" is EPIC-08's workflow; the week read for the web is US-04-02-api                                                                                                                           | story Notes, D-04-08, D-04-10                                      |
| R5  | How is the lock taken?                                                        | Shared row lock (`FOR SHARE`) in the caller's `tx`, rows ensured first, all weeks of a mutation in ascending `week_start` before the caller's own rows; held until the caller commits                           | ADR-014 → Finalized state and the lock, D-04-12 item 3, pattern 01 |
| R6  | What does a finalized week raise?                                             | A plain domain error class of `weeks` carrying a `code` (no HTTP); the caller maps it to its own `409`                                                                                                          | ADR-014, ADR-008                                                   |
| R7  | Where does `workspaceId` come from?                                           | The caller passes it, resolved by `CallerWorkspace` inside its UoW; `weeks` never resolves a principal                                                                                                          | ADR-011, pattern 08                                                |
| R8  | Does ADR-011's "another Workspace → `403`" test apply?                        | No resource by ID is read here; isolation is `workspace_id` in the unique key and in every lock/read query. AC-5 is proven by two Workspaces with the same `week_start` (one finalized) in an int test          | ADR-011, story AC-5                                                |
| R9  | How are finalized weeks and the race tested?                                  | `finalized_at` set by the test; a second connection takes `SELECT … FOR UPDATE` and waits for the mutation's commit; a mutation started after the test's finalization sees it finalized                         | D-04-10, story AC-4, lock-wait precedent                           |
| R10 | Rule decisions about "now"?                                                   | None in this story beyond what `WeekCalendar.today` already does; any new one uses `Clock`                                                                                                                      | ADR-006, ADR-017                                                   |
| R11 | Promote at acceptance                                                         | api-patterns §4 Week row (delivered) + the lock-order rule in topic §1; module map `weeks` row                                                                                                                  | story Notes, ADR-014 Consequences                                  |

## Questions for the human

### Q1 [rules] — blocking — the week of a date before the Workspace's first timezone entry

- **Question:** For a local date whose Monday is earlier than the Workspace's first
  `effective_from_week` (the registration week, A2, or the backfilled week of US-03-11-api), no
  entry has `effective_from_week` ≤ W. Which timezone does that week get?
- **Why it matters:** CON-AC-13 lets a Contribution predate its Goal with no lower bound, so such
  dates reach the contract from US-04-04-api on. BR-018 D22 ("the timezone that was in effect
  when it started") has no answer before the first entry; `todayOf` throws in the analogous case.
  The spec must say whether "the week of a local date" answers or throws there, and the unit tests
  need the vector.
- **Recommended:** the earliest entry's timezone applies to every earlier week, so the contract
  always answers for a Workspace with at least one entry; a Workspace with no entry stays an
  invariant breach (`500`, as `today`). Whether Create accepts dates before registration is not
  decided here (it would be a product rule of US-04-04-api; nothing in BR-013/BR-014 forbids it).

### Q2 [data] — non-blocking — contract input and shape

- **Question:** What does "assert open" take and how are the operations published?
- **Why it matters:** fixes the signature every Contribution mutation calls (D-04-12 item 3).
- **Recommended:** `assertOpen(workspaceId, weekStarts: string[], tx)`: week IDs (Mondays, from
  "the week of a local date"); a non-Monday is a programming error; duplicates removed, sorted
  ascending, called once per mutation before the caller's own rows. `weekOf(workspaceId, date,
tx) → { weekStart, timeZone }`. Both on the contract of `weeks/contracts/` next to
  `WeekCalendar` (one exported service or a second one — the spec picks the smaller).

### Q3 [errors] — non-blocking — the error

- **Question:** Name and payload of the "week finalized" error.
- **Recommended:** `WeekFinalizedError` with `code = 'week_finalized'` and the offending
  `weekStart`, raised before the caller writes anything; the 409 code itself is chosen by each
  caller's spec (EPIC-04 "Week finalized").

### Q4 [concurrency] — non-blocking — creating the row on first use

- **Question:** How is the row created when two mutations touch a new week at once?
- **Why it matters:** a naive insert fails with a unique violation in one of them.
- **Recommended:** `INSERT … ON CONFLICT (workspace_id, week_start) DO NOTHING`, then
  `SELECT finalized_at … FOR SHARE`, per week in ascending order. Under `READ COMMITTED` the second
  insert waits for the first transaction, then reads the row; two mutations of one brand-new week
  serialize briefly, which is accepted. Covered by an int test with two concurrent transactions.

## Needs an ADR

None. ADR-014 (Accepted) settles ownership, row, lock and order; ADR-017 the library.

## Drift

- `docs/product/Archipelago_PRD_v1.2.md` CT-02 says "today or earlier in the profile timezone";
  BRD BR-013 (v1.7) and D-04-14 say the timezone of the current week. BRD wins; not this story's
  behaviour (US-04-02-api, US-04-04-api).
- `story.md` AC-5 cites NFR-002, which is not in its `brd_refs`; quoted above.
