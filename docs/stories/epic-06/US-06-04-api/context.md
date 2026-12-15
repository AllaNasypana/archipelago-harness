---
artifact_type: context
story: US-06-04-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-15T18:42:22Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-06/US-06-04-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/api/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/api-patterns.md, commit: 2d4e26ab8685 }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: e174ed16e969 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 587742a7567f }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: 54463d5df395 }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: 5cbca0676551 }
  - { path: docs/architecture/module-map.md, commit: 54463d5df395 }
---

# US-06-04-api — Context

## Story in one line

The first-plan confirm `POST /focus/plans/{week}` (US-06-02-api) gains its lifecycle refusals:
a week outside the D40 range (past, or more than 4 weeks ahead), a finalized week (under the
`weeks` lock, so finalization cannot race the write), and a Goal that is not Active, archived, or
of an archived Project (checked on the rows `goals` locks, so an archive or completion cannot
race the write); nothing is stored on a refusal. The same refusals later apply to a new version
(US-06-07-api), where retained Goals are exempt.

## Sources

### docs/product/archipelago-business-requirements.md

#### Glossary — Finalized Week

> | Finalized Week | Past week explicitly and irreversibly finalized; its historical data are immutable | Calendar-ended week | S8 |

#### §6 Plan Version

> - **Plan Version** — immutable; created only by explicit Confirm/Save Changes for current/future weeks. Source S6.

#### BR-020

> - **Rule:** Plans only for current and future weeks; past weeks read-only even if not finalized; no retrospective Original Plan. First Confirm = Original v1 = Current v1; each substantive Save Changes = new immutable version (unchanged save disabled). Stale concurrent saves rejected.
> - **Rule (cont., D40):** A plan can be created or changed for the current week and for at most the 4 weeks after it; a later week cannot be planned until it comes within that range. The range moves with the current week (BR-018). Past weeks can be opened without a limit.

#### BR-021

> - **Rule:** Entering an unplanned current/future week prefills a client-only draft from the **immediately preceding** week's Current Plan (Goals + allocations); if that week has no confirmed plan, the draft is empty (older weeks not searched). Ineligible carried Goals stay visible with a warning and must be removed/replaced before first confirmation. Nothing is persisted or auto-confirmed.

#### BR-022

> - **Rule:** Newly added Goals must be Active in an Active Project; Goals already in a confirmed plan that later become Completed/Archived may be retained in later versions with a warning.

#### BR-029

> - **Rule:** Manual, confirmed, atomic, idempotent, irreversible. Locks the week's Contributions, Progress Events, Original/Current plan versions and Reflection answers. The only exception to immutability is self-service account deletion (FR-046), which removes all of the user's data. Allowed without a plan and/or without Contributions. Any relevant data change after confirmation invalidates it and requires re-review.

#### FR-028 — D40

> - Given a week more than 4 weeks after the current week, then no plan can be created for it (D40).

#### FR-029 — carried Goal

> - Given a carried Goal is now Completed/Archived, then it shows a warning and Confirm stays disabled until it is removed or replaced.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### NFR-003

> - **Requirement:** Name uniqueness, progress updates, plan versions, reflection drafts and finalization are safe under concurrent requests; stale writes are rejected, never silently overwritten; finalized history cannot be modified by a race.
> - **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.

#### D40

> - **Decision:** D40 — A plan can be created or changed for the current week and at most 4 weeks after it; past weeks open without a limit. Affects BR-020, FR-028, FR-032, EPIC-06.

### docs/epics/EPIC-06_Weekly_Focus_Planning.md

#### §2.1 decisions 2, 5

> 2. Plans may be created for the current and future weeks only; retrospective creation is forbidden. A future week is at most 4 weeks after the current week (BRD D40).

> 5. Newly selected Focus Goals must be **Active** and belong to **Active Projects**; previously confirmed plans may retain Goals that later become Completed/Archived.

#### §2.2 decisions 18, 21, 22, 23

> 18. Completed/Archived Goals carried into a *new week's unconfirmed draft* remain visible with a warning but must be removed or replaced before first confirmation.

> 21. Past weeks' plans are read-only, even if Weekly Reflection has not finalized those weeks.
> 22. Finalized weeks' plan versions are permanently read-only. The only exception is self-service account deletion (BRD FR-046, BR-029), which removes all of the user's data.
> 23. A week ending without a confirmed plan has **No Confirmed Plan**; do not create Original Plan retrospectively.

#### §2.3 decision 30

> 30. A Goal that becomes Completed/Archived *after* a plan is confirmed may remain in later versions with a warning; newly adding an ineligible Goal is forbidden. This differs from the first-confirmation Carry Forward Draft rule in decision 18.

#### §4.1 eligibility and server authority

> - Allow selection of 1–5 unique Goals, each Active in an Active Project when newly selected.

> - Validate all business rules on the server regardless of client UI state.

#### §4.2 carried ineligible Goals

> - For a first confirmation of the new week, carried Goals that are now ineligible must be removed or replaced before confirmation; the confirm action stays disabled while such entries remain.

#### §4.4 Week Lifecycle

> - Only the current week and the 4 weeks after it can be planned (BRD D40); the server refuses a plan for a later week. The range moves with the current week. Past weeks can be opened without a limit.
> - Past weeks: Weekly Plan is read-only even if the week is not finalized; no backdated Original Plan or version may be created.

> - Finalized weeks: plan history remains permanently read-only; do not offer reopening of a finalized plan.

#### WF-AC-02, 03, 05

> - **WF-AC-02:** Users can create plans for current and future weeks, at most 4 weeks ahead of the current week (BRD D40).
> - **WF-AC-03:** Past weeks cannot receive new plans.

> - **WF-AC-05:** Newly selected Goals must be Active and belong to Active Projects.

#### WF-AC-25

> - **WF-AC-25:** Ineligible carried Goals must be removed/replaced before first Confirm.

#### WF-AC-27, 28

> - **WF-AC-27:** Past weeks are read-only for planning, even when not finalized.
> - **WF-AC-28:** Finalized weeks and their versions remain permanently immutable.

#### §8 EPIC-02, EPIC-03 eligibility

> - Archived Project prevents newly selecting its Goals; existing confirmed plan references remain historically visible.

> - Goal lifecycle and Project association determine eligibility for newly selected Goals.

#### §8 Technical recommendations — eligibility

> - Validate eligibility against current Goal/Project status at save time, distinguishing retained prior members from newly added members.

#### §9 past-week rows

> | Past week not finalized | Plan read-only; Reflection may remain available. |
> | Past week finalized | Plan and finalized historical data read-only. |
> | Past week without plan | No Confirmed Plan; no retrospective Original v1. |

#### §10 QA — server rejection

> - [ ] Current/future creation permitted; past creation and editing rejected by server.

### docs/adr/ADR-008-api-error-format.md

#### Decision — status → code

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for
>   authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`,
>   `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a
>   business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.

### docs/adr/ADR-014-weeks-module.md

#### Finalized state and the lock

> - A mutation of week-owned data calls "assert open" for every week it touches (both weeks of a
>   cross-week Contribution edit) before changing anything. The call ensures the row exists and
>   takes a shared row lock on it; a finalized week raises the module's error, which the caller
>   maps to its own `409` code (EPIC-04 "Week finalized").
> - Finalization takes an exclusive lock on the same row, so it waits for running mutations and
>   later mutations see the finalized state. Neither side can slip between check and write.
> - Lock order, to avoid deadlocks: week rows first, in ascending `week_start`, then the module's
>   own rows. This extends api-patterns §1.

### docs/adr/ADR-006-date-time-handling.md

#### Decision — now

> - **"Now"** comes from an injectable `Clock` port (`now(): Date`) in `src/common/`; domain and
>   application code never call `new Date()` / `Date.now()` directly, so tests control time. The
>   first story that needs it adds it.

### docs/adr/ADR-017-date-library.md

#### Decision — other modules

> - **Other modules** do no timezone arithmetic. They ask the `weeks` contract (ADR-014). Adding
>   or subtracting a fixed duration from an instant in UTC (a token expiry, a cooldown) is not
>   timezone arithmetic and stays plain `Date` code.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — a single resource by ID

> - **A single resource by ID** is loaded by ID, then checked:
>   1. no row → `404 <resource>_not_found`;
>   2. a row of another Workspace → `403 forbidden`, with no detail about the resource;
>   3. otherwise the use case continues.

### docs/stories/epic-06/decisions.md

#### D-06-01 item 2

> 2. The two writes run one transaction across `weeks` (assert-open lock), `goals` (with its
>    `projects` lock) and `focus`, so they are `risk: high`: confirm the first plan
>    (US-06-02-api, the new tables, the shared vectors) and save a new version (US-06-07-api,
>    ADR-012 `version`, D41 order-only save). Their refusals for ineligible Goals and closed weeks
>    are one `normal` story (US-06-04-api), as US-05-03-api was.

#### D-06-02

> - **Decision:** Proposed placement, as D-05-03. Nothing finalizes a week before EPIC-08, so the
>   finalized-week cases of this epic (WF-AC-28; past-week banners; refusals) are tested on weeks
>   whose `finalized_at` the test sets. Nothing changes a profile timezone before EPIC-09, so
>   WF-AC-32 is tested with a second timezone entry written by the test. WF-AC-31 (Reflection may
>   finalize a past week without a confirmed plan) is an EPIC-08 behaviour: nothing in this epic
>   blocks it, and it is delivered and tested there.

#### D-06-08

> - **Decision:** `focus` owns the BR-020 D40 rule (the current week and the 4 weeks after it) and
>   answers "open for planning" and the last plannable Monday; every plan write of this epic checks
>   the range in `focus`. The planning state of a week is a new read in `focus/presentation`.
>   `weeks` only adds calendar operations to its contract within ADR-014 Ownership (the status of a
>   week; the Monday N weeks after a Monday, ADR-017); `GET /weeks/today` and `GET /weeks/of` stay
>   unchanged. No ADR is needed. Settles the module named in D-06-01 item 1.

#### D-06-09

> - **Decision:** The confirm of a week's first plan and every later save use one request shape with
>   `version` (ADR-012 One name): the plan's latest confirmed version number, `0` when none exists.
>   The first confirm accepts only `0`; if the week already has a plan the answer is
>   `409 stale_write`, and the unique `(workspace_id, week_start)` index of the plan decides a race
>   with the same `409`. A save of a later version carries the `version` it read (≥ 1).

#### D-06-10

> - **Decision:** The BR-019 shape rules of a plan write (1–5 Goals, no Goal twice, each Planned
>   Attention an integer 1–100, total ≤ 100) are request validation: `400 validation_failed` with
>   `fieldErrors` on `goals` (a repeated Goal, a total above 100, the count) and on
>   `goals.<i>.plannedAttention` / `goals.<i>.goalId`; exact codes are set by the spec. Lifecycle
>   refusals (week, eligibility) are not covered here (US-06-04-api).

## Existing code

| What                                                                                                                                                                                                                              | Where                                                                                                                                                                                                  | Use                                          |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------- |
| Dependency contract (endpoint, DTOs, `400`/`401`/`403`/`404`/`409 stale_write`, step order, tables)                                                                                                                               | `docs/stories/epic-06/US-06-02-api/spec.md`; its **Out of scope** and **Open points** hand this story the range refusal, eligibility, and the mapping of `WeekFinalizedError` (today `500`)            | extend, keep its ACs green                   |
| `ConfirmFirstPlan.execute` — Workspace → `refOf` per Goal → `assertOpen([week])` → `lockForPlan` → `createFirst` → assembler                                                                                                      | `focus/application/confirm-first-plan.ts`                                                                                                                                                              | add the checks here                          |
| `toApiError` of the confirm (`404`, `403`, `409 stale_write`)                                                                                                                                                                     | `focus/presentation/focus.controller.ts`                                                                                                                                                               | add the new codes; OpenAPI descriptions      |
| D40 range: `PLAN_HORIZON_WEEKS`, `isPlannable(weekStart, range)`; `PlanningRange.from(currentWeekStart)`                                                                                                                          | `focus/domain/planning-range.ts`, `focus/application/planning-range.ts`                                                                                                                                | reuse, no second rule                        |
| Current Monday: `WeekCalendar.positionOf(workspaceId, week, tx)` → `currentWeekStart`, `kind` (`Clock`-based)                                                                                                                     | `weeks/contracts`                                                                                                                                                                                      | as `GetWeekPlanningState` does               |
| `WeekLock.assertOpen` → `WeekFinalizedError` (`code = 'week_finalized'`, `weekStart`); creates the week row, rolled back with the Unit of Work                                                                                    | `weeks/contracts`                                                                                                                                                                                      | map to `409 week_finalized`                  |
| `GoalReferences.lockForPlan` — locks Projects (`ProjectReferences.lockOfChild` → `{ archived }`), then Goals (`findForShare` → `status`, `archived`), discards both results; doc says "No lifecycle or date check (US-06-04-api)" | `goals/application/goal-references.ts`                                                                                                                                                                 | the locked reads the eligibility check needs |
| `GoalProjectArchivedError`, `GoalArchivedError`, `GoalCompletedError`; `lock()` checks Project archived → Goal archived → Completed                                                                                               | `goals/contracts`, `goals/domain/errors.ts`                                                                                                                                                            | reuse the error classes / order              |
| Lifecycle refusal mappings: `409 project_archived`, `409 goal_archived`, `409 goal_completed`, `409 week_finalized`; `422 goal_deadline_before_today` / `goal_progress_unchanged` with `fieldErrors`                              | `contributions/presentation/contributions.controller.ts`, `goals/presentation/goals.controller.ts`                                                                                                     | precedent for codes and statuses             |
| `ApiErrorException(status, code, fieldErrors?)` — the body is only `code` + `fieldErrors`                                                                                                                                         | `common/api-error.ts`                                                                                                                                                                                  | "naming the Goal" needs a `fieldErrors` path |
| Fixtures: `insertWeek(ws, week, finalized)`, `finalizeWeek`, `weekRowsOf`; `insertGoal({ archived, status })`; `insertProject`/`insertProjectRaw`; `seedGoals`, `planRowsOf`, `insertPlanVersion`; `FakeClock`; `weekCaller`      | `test/support/week-fixtures.ts`, `goal-fixtures.ts`, `project-fixtures.ts`, `weekly-plan-fixtures.ts`, `fake-clock.ts`, `week-e2e.ts`                                                                  | tests                                        |
| Race-test precedents (lock waits, then the loser's refusal)                                                                                                                                                                       | `contributions/application/*.race.int-spec.ts`, `goals/application/*-race.int-spec.ts`, `test/support/goal-status-race.ts`                                                                             | AC-1 / AC-4 races                            |
| Existing tests of the confirm                                                                                                                                                                                                     | `test/focus-plans.e2e-spec.ts`, `focus/application/confirm-first-plan.{spec,int-spec}.ts`, `goals/application/goal-references.spec.ts` (asserts `lockForPlan` does **not** refuse, C1 of US-06-02-api) | the last one changes meaning with this story |

## Answered by the repository

| #   | Question                                           | Answer                                                                                                                                                                                                                                                                                                                      | Source                           |
| --- | -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| R1  | Status of a finalized week?                        | `409 week_finalized`: ADR-014 says the caller maps the `weeks` error to its own `409`; pattern 01 repeats it; contributions and goals answer `409 week_finalized`. The story Notes' "`422` for a business rule" does not apply to this case (see Drift).                                                                    | ADR-014, pattern 01, controllers |
| R2  | Where does the D40 check live?                     | In `focus` (D-06-08) through `positionOf` → `PlanningRange.from` → `isPlannable`, the path the planning-state read already uses; "now" from `Clock` (ADR-006), no timezone arithmetic in `focus` (ADR-017). A past week fails `isPlannable` too, so one check covers WF-AC-02 and 03.                                       | D-06-08, code                    |
| R3  | Which Goals must pass BR-022 at a first confirm?   | All of them: a first confirm has no prior confirmed version of the week, so every Goal is newly selected — carried Goals included (BR-021, §2.2 18, WF-AC-25). The retained-Goal exemption (BR-022 second half, §2.3 30) starts with US-06-07-api.                                                                          | BR-021, BR-022                   |
| R4  | Which reads decide eligibility?                    | The rows `lockForPlan` already locks: Project `archived` from `lockOfChild`, Goal `status`/`archived` from `findForShare`. An unlocked read (`refOf`, `summariesOf`, `eligibleForPlan`) would let an archive or completion commit between check and insert; reading under `FOR SHARE` makes it wait (story Notes, NFR-003). | code, ADR-014 lock order         |
| R5  | Per-Goal order when one Goal breaks several rules? | Project archived → Goal archived → Completed, as `GoalReferences.lock()` (D-05-16, D-05-26).                                                                                                                                                                                                                                | code                             |
| R6  | Can the refusal "name the Goal" in the body?       | Only through `fieldErrors` (ADR-008 has no other field): e.g. `goals.<i>.goalId: ['goal_archived']`. Precedent: `422 goal_progress_unchanged` with `fieldErrors`.                                                                                                                                                           | ADR-008, `api-error.ts`          |
| R7  | Is anything stored on a refusal?                   | No: every refusal throws inside the one `UnitOfWork.run`, which rolls back, including the week row `assertOpen` created; `weekRowsOf` and `planRowsOf` prove it.                                                                                                                                                            | pattern 01, fixtures             |
| R8  | How is a finalized week set up?                    | Seeded `finalized_at` (`insertWeek(…, true)` / `finalizeWeek`), D-06-02; nothing finalizes before EPIC-08.                                                                                                                                                                                                                  | D-06-02                          |
| R9  | Does finalization race the write?                  | No: `assertOpen` holds the week row `FOR SHARE` until commit; finalization's exclusive lock waits (ADR-014). A test can hold the shared lock and show `finalizeWeek` waits, or finalize first and see `409`.                                                                                                                | ADR-014                          |
| R10 | Authorization changes?                             | None: `404`/`403` stay first, through `refOf` (ADR-011), before any lock or refusal of this story.                                                                                                                                                                                                                          | US-06-02-api spec AC-5           |
| R11 | New tables or migration?                           | None.                                                                                                                                                                                                                                                                                                                       | code                             |

## Questions for the human

### Q1 [rules] — blocking — order of the refusals

- **Question:** In which order are the new refusals checked against each other and against the
  existing ones (`400` → `401` → `404`/`403` → … → `409 stale_write`)?
- **Why it matters:** a Finalized Week is always a past week (Glossary), so if the range check runs
  first, a really finalized week answers the range code and `week_finalized` is reachable only on
  a seeded current/future week (D-06-02). It also decides what wins when the week already has a
  plan and a Goal is ineligible (pattern 01: a blocking state wins over a stale version, D-02-17).
- **Recommended:** `404`/`403` (unlocked `refOf`) → range (past or beyond D40; unlocked, from
  `Clock`) → `assertOpen` → `409 week_finalized` → `lockForPlan` → per Goal in request order:
  Project archived → Goal archived → Completed → insert, `null` → `409 stale_write`. AC-4 is then
  tested on a seeded finalized week inside the range, plus a race test; a finalized past week
  answers the range code. The range check before the lock writes no week row for a refused week.

### Q2 [errors] — blocking — statuses and codes

- **Question:** (a) Past week and beyond-range week: one code (e.g. `422 week_not_plannable`) or
  two (`422 week_in_past`, `422 week_beyond_planning_range`)? (b) Ineligible Goal: `409` with the
  existing codes `project_archived` / `goal_archived` / `goal_completed` (as Contributions and
  Goals answer), or one `422` code (e.g. `goal_not_eligible`) as the story Notes suggest (ADR-008
  "`422` for a business rule refusing a valid request")?
- **Why it matters:** the web maps each code to a message (the confirm stays blocked in the UI,
  but a stale draft or a second tab can reach the server); the codes become the contract
  US-06-07-api reuses.
- **Recommended:** (a) two `422` codes — the page tells "past" from "not open yet" (README Week
  control). (b) the existing `409` codes with `fieldErrors` `goals.<i>.goalId` naming the Goal —
  one vocabulary across modules; the Goal's state, not the request, is what conflicts.

### Q3 [errors] — several ineligible Goals

- **Question:** When more than one Goal is ineligible, does the refusal name all of them
  (`fieldErrors` per index) or only the first in request order, as AC-5 of US-06-02-api does for
  `404`/`403`?
- **Why it matters:** the response shape and the tests; the web may highlight every bad row.
- **Recommended:** all of them, each under `goals.<i>.goalId` with its own code; the status and
  top-level `code` follow the first in request order (needs Q2 b).

### Q4 [concurrency] — race tests in scope

- **Question:** Do AC-1 and AC-4 need integration race tests (an archive / completion / Project
  archive racing the confirm; a finalization racing the confirm), or are lock-order unit tests
  enough?
- **Why it matters:** AC-4 says "cannot slip between the check and the write"; NFR-003 says
  "finalized history cannot be modified by a race".
- **Recommended:** one `*.race.int-spec.ts` per side (finalize vs confirm; archive Goal vs
  confirm), on the precedents listed under Existing code.

## Needs an ADR

None.

## Drift

- Story Notes say "ADR-008: `422` for a business rule" for the refusal codes; ADR-014 (Accepted)
  says a finalized week maps to the caller's own `409`, and pattern 01 / existing modules answer
  Goal and Project lifecycle refusals with `409`. ADR-014 binds `week_finalized`; the rest is Q2.
