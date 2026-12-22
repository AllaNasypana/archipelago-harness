---
artifact_type: context
story: US-06-10-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-16T08:01:33Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-06/US-06-10-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/api/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/api-patterns.md, commit: 2d4e26ab8685 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 587742a7567f }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: 10aecf9dfaf3 }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: 5cbca0676551 }
  - { path: apps/api/docs/patterns/10-lists.md, commit: 441aca804ab4 }
  - { path: docs/architecture/module-map.md, commit: f17fb3a20e7a }
---

# US-06-10-api — Context

## Story in one line

A read in `focus` that returns every confirmed version of one week's plan, newest first: number,
server confirmation time with the week's timezone, Original / Current markers, and each version's
stored Goal IDs and Planned Attention, listed in the plan's current order with live Goal names
(FR-030 Version History, WF-AC-18, WF-AC-19, BR-020 D41). Nothing is written or locked; no plan
→ an empty list; only the caller's Workspace (NFR-002, ADR-011).

## Sources

### docs/product/archipelago-business-requirements.md

#### Glossary — Plan Version, Original Plan, Current Plan

> | Plan Version | Immutable full snapshot of Focus Goals + Planned Attention + version number + server timestamp | Draft | S6 §3 |
> | Original Plan | First confirmed version (v1) of a week | Current Plan | S6 D3 |
> | Current Plan | Latest confirmed version of a week | Original Plan | S6 §3 |

#### Glossary — No Confirmed Plan

> | No Confirmed Plan / No Weekly Plan | State: week has no confirmed version | No Actual Data | S6 D23; S7 D11 |

#### §6 Plan Version

> - **Plan Version** — immutable; created only by explicit Confirm/Save Changes for current/future weeks. Source S6.

#### BR-020

> - **Rule:** Plans only for current and future weeks; past weeks read-only even if not finalized; no retrospective Original Plan. First Confirm = Original v1 = Current v1; each substantive Save Changes = new immutable version (unchanged save disabled). Stale concurrent saves rejected.
> - **Rule (cont., D40):** A plan can be created or changed for the current week and for at most the 4 weeks after it; a later week cannot be planned until it comes within that range. The range moves with the current week (BR-018). Past weeks can be opened without a limit.
> - **Rule (cont., D41):** The user sets the order of the Focus Goals. The order belongs to the plan of the week, not to a version: a substantive change is a change of the Focus Goals or of a Planned Attention, and a new order alone is saved without a new version.

#### BR-023 (current priorities, not stored)

> - **Rule:** Weight(i) = 0.4 × ProjectPriorityWeight(i) + 0.6 × GoalPriorityWeight(i); Expected(i) = Weight(i) / Σ Weight × 100%, over the currently selected Focus Goals; PriorityWeight P1=3, P2=2, P3=1; integer % by largest-remainder method summing to exactly 100, ties broken by Goal order in the plan; uses current priorities; advisory only, never auto-fills.

#### FR-030

> - **Acceptance criteria:** Save Changes enabled only on substantive valid change → vN+1; Version History shows number, server timestamp, read-only snapshot; unsaved navigation prompts Stay/Discard.
>   - Given only the order of the Focus Goals was changed, when Save Changes is pressed, then the new order is kept and no version is created (D41).

#### FR-031 (priority change)

> - Given a priority changes after confirmation, then recommendations update and saved versions do not.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### D41

> - **Decision:** D41 — The user orders the Focus Goals; the order belongs to the plan of the week, not to a version, and a new order alone is saved without a new version. Affects BR-020, BR-023 (the tie-break order), FR-028, FR-030, EPIC-06.

### docs/epics/EPIC-06_Weekly_Focus_Planning.md

#### §2.2 decisions 13, 16

> 13. Every confirmation or subsequent save stores a complete, immutable snapshot of the plan.

#### §2.2 decisions 13, 16 — part 2

> 16. Version History exposes version number, confirmation date/time, and a read-only snapshot.

#### §2.2 decision 25

> 25. Expected Attention recommendations are computed from current Project and Goal priorities; changing priorities does not rewrite saved Planned Attention.

#### §3 Concepts — Original, Current, Plan Version, Order

> | Original Plan | First confirmed snapshot, version 1; never overwritten. |
> | Current Plan | Most recently confirmed snapshot for the week. |
> | Plan Version | Immutable, full snapshot of Focus Goal IDs, their allocation percentages, version number and server confirmation timestamp. |
> | Focus Goal | A Goal in a confirmed plan; maximum five and minimum one. |
> | Order of Focus Goals | Set by the user; the tie-break of Expected Attention and the order of every view. It belongs to the plan of the week, not to a Plan Version (BRD D41). |

#### §4.3 Editing and Versioning — history bullets

> - Preserve the Original v1 snapshot and all subsequent versions. The newest confirmed version becomes Current.

#### §4.3 Editing and Versioning — history bullets — part 2

> - A new order of the Focus Goals is not a substantive change (BRD D41): saved alone, it updates the order of the plan and writes no version; every version is shown in the current order of the plan.

#### §4.3 Editing and Versioning — history bullets — part 3

> - Display read-only Version History with accurate version numbers and server timestamps. A selected historical version shows its own exact allocations, not live recalculated values.

#### §4.4 past weeks

> - Only the current week and the 4 weeks after it can be planned (BRD D40); the server refuses a plan for a later week. The range moves with the current week. Past weeks can be opened without a limit.

#### §4.4 past weeks — part 2

> - Finalized weeks: plan history remains permanently read-only; do not offer reopening of a finalized plan.

#### WF-05

> ### WF-05 — Review Version History
>
> 1. Open **Version History** for a selected week.
> 2. Select a version with its timestamp and label (Original/Current where applicable).
> 3. View its immutable Focus Goal list and Planned Attention in read-only mode.

#### WF-09 step 2

> 2. Display the last confirmed plan and Version History read-only, or No Confirmed Plan.

#### WF-AC-13, 14, 18, 19

> - **WF-AC-13:** Original Plan remains unchanged after later edits.
> - **WF-AC-14:** Current Plan is the latest confirmed version.

#### WF-AC-13, 14, 18, 19 — part 2

> - **WF-AC-18:** Version History shows version number, server timestamp, and read-only snapshot.
> - **WF-AC-19:** Previous versions cannot be modified.

#### WF-AC-35

> - **WF-AC-35:** Priority changes do not modify saved plan snapshots.

#### §8 EPIC-03 — snapshot names

> - Keep Goal IDs in snapshots and resolve display names carefully; the snapshot's allocation and membership are immutable even if metadata changes. Whether to snapshot display names is an implementation choice.

#### §8 EPIC-07 — snapshots exposed

> - Expose Original and Current plan snapshots plus calculated Actual Attention for current/previous-week comparison.

#### §12 open item — display labels

> - Whether the historical snapshot also stores display labels in addition to stable Goal IDs.

#### §7 Navigation — tabs

> Plan, Comparison and History are three tabs of the same page (owner, 2026-12-15); version snapshots must remain read-only.

### docs/epics/EPIC-02_Projects_Management.md

#### §13 item 5 (historical Priority snapshots)

> 5. Historical Priority snapshots/plan-version representation and cross-module contract details.

### docs/stories/epic-02/decisions.md

#### D-02-03

> - **Decision:** In EPIC-02, Archive, Restore and Edit change only the Project's own record. The
>   Weekly Focus behavior — Goals of an Archived Project stay in the current Weekly Focus marked
>   Archived with a warning, Restore rebuilds nothing, a Priority change updates current
>   recommendations but never a saved plan version (PRJ-BR-017, PRJ-BR-019, PRJ-AC-021,
>   PRJ-AC-027, epic §7 EPIC-06, §13.5) — is delivered and tested by EPIC-06.

### docs/stories/epic-06/decisions.md

#### D-06-01 item 3

> 3. Reads are `normal`: the plan (US-06-03-api), Expected (US-06-05-api), Carry Forward
>    (US-06-09-api), History (US-06-10-api). The independence checks are one `normal` story
>    (US-06-12-api), as US-05-05-api was.

#### D-06-03

> - **Decision:** Proposed placement of the carry-overs D-02-03, D-02-04, D-03-05 and D-05-04. The
>   warnings for a Focus Goal that is Completed, archived or of an archived Project are read live
>   by the plan read (US-06-03-api) and shown on the read view (US-06-03-web) and in Edit
>   (US-06-07-api, US-06-07-web); a priority change moves Expected only (US-06-05-api). That
>   Project, Goal, progress and Contribution operations never rewrite a stored version is proven by
>   one cross-module test story (US-06-12-api). A version stores Goal IDs and allocations, no
>   priority, which answers EPIC-02 §13.5.

#### D-06-11

> - **Decision:** BR-020 D41: the plan holds one row per Goal ever in it, with its `position`,
>   separate from the version rows `(version, goal, planned attention)`. A new order alone rewrites
>   positions only, with no new version. A Goal a later version drops keeps a position after the
>   current members; how History shows it is settled by US-06-10-api.

#### D-06-13

> - **Decision:** `GET /focus/plans/{week}` answers `200` for any valid Monday; a week with No
>   Confirmed Plan is `plan: null`, never `404` (BRD Glossary, WF-12). The confirm
>   (`POST /focus/plans/{week}`) and later plan writes answer with the same DTO the read returns,
>   the plan present, so the web shows the confirmed view without a second read. Refines D-06-12:
>   US-06-03-api changes the confirm's response and its e2e accordingly.

#### D-06-16

> - **Decision:** A save whose only change is the order of the Focus Goals (BR-020 D41) carries the
>   `version` it read and is refused `409 stale_write` unless it equals the plan's Current version;
>   it rewrites positions only and leaves `version` unchanged, so `version` keeps naming the latest
>   stored version (ADR-012 One name). No second concurrency field; no ADR-012 amendment.

### docs/adr/ADR-006-date-time-handling.md

#### Decision — instants, calendar dates

> - **Instants** (a moment: created, expires, next attempt): PostgreSQL `timestamptz`
>   (`@db.Timestamptz(3)` in Prisma), JavaScript `Date` in code, ISO 8601 UTC with milliseconds and
>   `Z` on the wire (`2026-11-12T16:19:01.000Z`). All arithmetic and comparisons are in UTC.
> - **Calendar dates** (a day, e.g. a week's local Monday): PostgreSQL `date`, a `YYYY-MM-DD` string
>   in code and on the wire, never a `Date`. When the day depends on a timezone, the IANA timezone
>   name (e.g. `Europe/Kyiv`) is stored next to it.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — resolution

> - **Resolution.** The `workspaces` module publishes one application contract that returns the
>   caller's Workspace for a `userId` inside the caller's transaction. A use case takes
>   `principal.userId` (`@CurrentPrincipal()`, api-patterns §8), resolves the Workspace through that
>   contract, and passes `workspaceId` on. No endpoint accepts a Workspace ID from the URL, query or
>   body.

#### Decision — lists, tests

> - **Lists and searches** always filter by `workspace_id`. They never return a row of another
>   Workspace and never answer `403`.

#### Decision — lists, tests — part 2

> - **Tests.** Every module has an integration or e2e test that reads and mutates each of its
>   resources as a user of another Workspace and expects `403`, and lists them and expects an empty
>   result.

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — Read, One name (re-copied from the source)

> - **Read.** Every response DTO of such a resource includes `version`.

#### Decision — Read, One name (re-copied from the source) — part 2

> - **One name.** The field is `version` on the wire for every resource. Epic terms map to it:
>   EPIC-06 `expectedCurrentVersion` is the plan's version number (the latest confirmed version, `0`
>   when none exists), EPIC-08 `revision` is the draft's `version`.

#### Decision — Write, order-only (D-06-16 note)

> A Weekly Plan save that only reorders its
> Goals, or changes nothing, compares `version` under a `FOR UPDATE` lock of the plan row but does
> not increment it; only a change of Goals or Planned Attention stores a new version (D-06-16;
> noted 2026-12-15, project owner).

### docs/adr/ADR-013-pagination.md

#### Decision — response

> - **Response.** One envelope for every list endpoint:
>
>   ```ts
>   type Page<T> = {
>     items: T[];
>     nextCursor: string | null; // null: no further rows
>   };
>   ```
>
>   An endpoint adds `totalCount` only when its epic shows a count (EPIC-05 "Showing X of Y").

#### Decision — unpaged lists

> - **Unpaged lists.** A list whose epic sets no page size uses the same envelope with the default
>   limit of 100, and the web follows `nextCursor` until it is `null`, so the reader gets every
>   row. If a Workspace outgrows this, the list gets a page size in its epic; the API does not
>   change.

### docs/adr/ADR-014-weeks-module.md

#### Decision — contract (week of a local date)

> | the week of a local date | Contribution date → week; `?week=YYYY-MM-DD` validation (must be a Monday) |

#### Decision — web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-020-locale-aware-formatting.md

#### Decision — instants need the server's timezone

> - **Instants** (ISO 8601 UTC: created, updated, a Progress Event) are formatted in an IANA
>   timezone that comes from the server with the data — the timezone of the week or of the account
>   (BR-018, FR-008) — never in the timezone of the browser or of the Node process. An instant
>   without a timezone from the server is a contract gap, not a reason to guess. _(detail)_

### docs/design/README.md

#### EPIC-06 — History

> - **History.** A list, newest first, not paged; View opens the read-only snapshot under it (a
>   disclosure). Goal names are read live; allocations are the stored ones.

#### EPIC-06 — Where the order lives

> - **Where the order lives.** The order is saved with Confirm or Save Changes. An order-only
>   change enables Save Changes, a hint says that no version will be created, and none is; the
>   read view keeps its version badge and time. Every snapshot in History is listed in the
>   current order of the plan.

## Existing code

Dependency: `docs/stories/epic-06/US-06-07-api/spec.md` (read whole) — `PUT /focus/plans/{week}`
(`saveWeeklyPlan`) is the only writer of versions ≥ 2; `positionsAfter` puts request Goals first,
then every other Goal of the plan in its previous order (D-06-11, D-06-16, D-06-17, D-06-18).
Errors it consumes: none (the read refuses nothing for a valid Monday).

| What                                                                                                                                                                                                                             | Where                                                                 | Use                                                                           |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `WeeklyPlanRepository` (`findCurrent`, `lockForSave`, `addVersion`, `reorder`), `PlanGoal`, `StoredPlan`                                                                                                                         | `focus/application/weekly-plan-repository.ts`                         | add the history read here                                                     |
| `findCurrent`: one statement joining `weekly_plans` → `weekly_plan_versions` → `weekly_plan_version_goals` → `weekly_plan_goal_positions`, `ORDER BY pos.position`, `week_start` via `to_char`                                   | `focus/infrastructure/prisma-weekly-plan-repository.ts`               | same join, all versions                                                       |
| Tables `weekly_plans` (`version` = Current number), `weekly_plan_versions` (`number`, `confirmed_at`, unique `(plan_id, number)`), `weekly_plan_version_goals`, `weekly_plan_goal_positions` (one row per Goal ever in the plan) | `apps/api/prisma/schema.prisma`                                       | no migration expected                                                         |
| `WeeklyPlanAssembler.assemble` — zone from `WeekCalendar.weekOf`, live Goal name / `completed` / `archived` / Project via `GoalReferences.summariesOf` (one call), totals via `planTotalsOf`                                     | `focus/application/weekly-plan-assembler.ts`, `domain/weekly-plan.ts` | reuse its parts for N versions (one `summariesOf` over the union of Goal IDs) |
| `GetWeeklyPlan`, `GetCarryForward` — read use cases: `UnitOfWork.run` → `CallerWorkspace.of` → repository → assembler; no lock, no write                                                                                         | `focus/application/get-weekly-plan.ts`, `get-carry-forward.ts`        | template for the new use case                                                 |
| `WeeklyPlanParamsDto` (`week`: Monday, `IsCalendarDate`, `400` otherwise)                                                                                                                                                        | `focus/presentation/weekly-plan.params.dto.ts`                        | reuse for the path param                                                      |
| `WeeklyPlanGoalResponseDto`, `WeeklyPlanProjectResponseDto`, `WeeklyPlanResponseDto` (`originalVersion: 1`, totals)                                                                                                              | `focus/presentation/weekly-plan.response.dto.ts`                      | reuse the Goal row DTO per version                                            |
| `FocusController` GET reads: `SessionGuard`, `@Header('Cache-Control', 'no-store')`, `NO_STORE` headers, `SESSION_CODES`                                                                                                         | `focus/presentation/focus.controller.ts`                              | same decorators                                                               |
| `pageOf`, `Page<T>`                                                                                                                                                                                                              | `src/common/page.ts`                                                  | only if the ADR-013 envelope is chosen (Q1)                                   |
| Fixtures `planRowsOf`, `seedGoals`, `insertPlanVersion`, `createUserWithWorkspace`, `FakeClock`                                                                                                                                  | `test/support/weekly-plan-fixtures.ts`, `fake-clock.ts`               | see R8                                                                        |
| e2e `focus-plan-read`, `focus-plan-save`, `openapi`                                                                                                                                                                              | `apps/api/test/`                                                      | patterns for the new e2e and the contract check                               |

## Answered by the repository

| #   | Question                                                                                     | Answer                                                                                                                                                                                                                                                                                                                                                   | Source                                                             |
| --- | -------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| R1  | Which version is Original, which Current?                                                    | Original = number 1; Current = number equal to `weekly_plans.version` (the latest; an order-only save does not raise it). With one version, v1 is both.                                                                                                                                                                                                  | Glossary; §3; BR-020; D-06-16; ADR-012 One name                    |
| R2  | Goal order inside each snapshot?                                                             | `weekly_plan_goal_positions.position` of the plan: current order first; a Goal a later version dropped keeps a position after the current members, in the order it had (`positionsAfter`). This matches README "Where the order lives" and the `snapshot-v1` note of `11-history-comparison.html`. Settles the D-06-11 hand-off unless the human vetoes. | D41; §4.3; D-06-11; README; US-06-07-api `positionsAfter`          |
| R3  | Week without a confirmed plan?                                                               | `200` with an empty list, never `404`; no week row is created.                                                                                                                                                                                                                                                                                           | AC-3; Glossary No Confirmed Plan; D-06-13 by analogy               |
| R4  | Which weeks can be read?                                                                     | Any valid Monday — past (finalized or not), current, future; no D40 range check on a read. Non-Monday or not a date → `400 validation_failed` (`WeeklyPlanParamsDto`).                                                                                                                                                                                   | BR-020 D40 "Past weeks can be opened without a limit"; §4.4; WF-09 |
| R5  | Workspace scoping?                                                                           | Workspace from `CallerWorkspace.of(principal.userId)`; the plan is read by `(workspace_id, week_start)`; another Workspace's plan of the same Monday is invisible → empty list; no `403`/`404`.                                                                                                                                                          | NFR-002; ADR-011 Resolution, Lists                                 |
| R6  | Goal names, states, priorities?                                                              | Names and Completed / archived / Project archived are read live (`summariesOf`); allocations are the stored ones; no priority is stored or returned (a priority change cannot alter a snapshot).                                                                                                                                                         | README History; §8 EPIC-03; §12; D-06-03; WF-AC-35                 |
| R7  | Timestamp and timezone?                                                                      | `confirmedAt` per version as ISO UTC with ms; the week's IANA `timeZone` from `WeekCalendar.weekOf` sent with the data; `weekStart` as `YYYY-MM-DD`.                                                                                                                                                                                                     | ADR-006; ADR-014; ADR-020 Instants                                 |
| R8  | How do tests build versions 2…N?                                                             | Through `SavePlanChanges` (int) or `PUT` (e2e). `insertPlanVersion` writes no position row for a Goal new in that version, so a join on positions would drop it; use it only with Goals already positioned.                                                                                                                                              | `test/support/weekly-plan-fixtures.ts`                             |
| R9  | Totals per version?                                                                          | Derived per version with `planTotalsOf` (total, unallocated, Needs Review), never stored.                                                                                                                                                                                                                                                                | BR-019 via `domain/weekly-plan.ts`; D-06-12                        |
| R10 | Caching?                                                                                     | `Cache-Control: no-store`, as every focus read.                                                                                                                                                                                                                                                                                                          | `focus.controller.ts`                                              |
| R11 | Who proves that Project, Goal, progress and Contribution operations never rewrite a version? | US-06-12-api. This story proves: older versions read identical after later saves, and the response carries no priority.                                                                                                                                                                                                                                  | D-06-03; D-06-01 item 3                                            |

## Questions for the human

### Q1 [response] — blocking

- **Question:** Envelope of the history read: (a) ADR-013 `Page` (`items`, `nextCursor` always
  `null` at limit 100, web follows the cursor); or (b) a parent-keyed aggregate in the shape of
  pattern §10 / the plan read — `{ weekStart, timeZone, items: [...] }` with no `limit`,
  `cursor` or `nextCursor`.
- **Why it matters:** DTO, OpenAPI, the BFF of US-06-10-web, and whether `timeZone` sits once at
  the top (b) or per item (a). The story leaves it to SPECIFICATION but names both.
- **Recommended:** (b). The list is keyed by one week's plan (as the plan read is), README says
  "not paged", and ADR-020 wants the week's zone with the data once. A week only gains versions
  through explicit saves; pattern §10 already admits parent-keyed `{ items }` reads.

### Q2 [response] — blocking

- **Question:** Item shape. Recommended: `number`, `confirmedAt`, `original` (`number === 1`),
  `current` (`number === plan.version`), `goals` (the `WeeklyPlanGoalResponseDto` row: `goalId`,
  `plannedAttention`, live `name`, `completed`, `archived`, `project`), `totalPlannedAttention`,
  `unallocated`, `needsReview`. Top level: `weekStart`, `timeZone`, and the plan's `version`
  (Current number, `0`/absent without a plan)?
- **Why it matters:** the History tab (mockup `11-history-comparison.html`: number, time, Goal
  count, total, Original / Current / Needs Review badges, View → snapshot) needs all of it in
  one read; ADR-012 Read asks for `version` on a plan response.
- **Recommended:** the fields above, the whole snapshot in each item (no second per-version
  read: ≤ 5 Goals each); top-level `version` included so the web can tell Current without
  scanning. Path `GET /api/v1/focus/plans/{week}/versions`, `operationId: listWeeklyPlanVersions`.

### Q3 [scope] — non-blocking

- **Question:** AC-2 "a priority change never alters it" overlaps D-06-03 (cross-module proofs
  in US-06-12-api). Does this story test only that a later save leaves older snapshots identical
  in the list, and that no priority field is returned?
- **Recommended:** yes (R11); a priority-change test here would duplicate US-06-12-api.

### Q4 [concurrency] — non-blocking

- **Question:** A save committing during the read could split it (versions read before, position
  or `version` read after). Read the versions, their Goals, positions and `weekly_plans.version`
  in one statement (as `findCurrent` does)?
- **Recommended:** yes, one statement; Current is taken from the same row set.

### Q5 [data] — non-blocking

- **Question:** Do snapshots store display names (epic §12)?
- **Recommended:** no — names are read live (README History, §8 EPIC-03 leaves it open); no
  migration.

## Needs an ADR

None.

## Drift

- EPIC-02 §13 item 5 (historical Priority snapshots) is answered by D-06-03: a version stores
  Goal IDs and allocations, no priority.
