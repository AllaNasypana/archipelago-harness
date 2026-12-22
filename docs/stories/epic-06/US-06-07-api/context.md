---
artifact_type: context
story: US-06-07-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-15T20:02:34Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-06/US-06-07-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/api/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/api-patterns.md, commit: 2d4e26ab8685 }
  - { path: docs/architecture/module-map.md, commit: 10aecf9dfaf3 }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: e174ed16e969 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 587742a7567f }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: 10aecf9dfaf3 }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: 5cbca0676551 }
---

# US-06-07-api — Context

## Story in one line

A confirmed plan of a current or plannable future week is saved again: a change of Goals or
allocations becomes version N + 1 (full immutable snapshot, server time, new Current; Original and
older versions untouched), a new order alone updates the plan's order with no version, an unchanged
save stores nothing, a stale `version` is `409 stale_write`, and Goals retained from the Current
version stay even when now ineligible, while newly added ones follow the US-06-04-api refusals.
Module `focus`; the lock order and transaction of US-06-02-api / US-06-04-api.

## Sources

### docs/product/archipelago-business-requirements.md

#### Glossary — Plan Version, Original, Current

> | Plan Version | Immutable full snapshot of Focus Goals + Planned Attention + version number + server timestamp | Draft | S6 §3 |
> | Original Plan | First confirmed version (v1) of a week | Current Plan | S6 D3 |
> | Current Plan | Latest confirmed version of a week | Original Plan | S6 §3 |

#### §6 Plan Version

> - **Plan Version** — immutable; created only by explicit Confirm/Save Changes for current/future weeks. Source S6.

#### BR-019

> - **Rule:** 1–5 unique Focus Goals; each Planned Attention integer 1–100; total ≤100 (above blocks confirm/save); total <100 is valid and marked **Needs Review** with the unallocated % shown.

#### BR-020

> - **Rule:** Plans only for current and future weeks; past weeks read-only even if not finalized; no retrospective Original Plan. First Confirm = Original v1 = Current v1; each substantive Save Changes = new immutable version (unchanged save disabled). Stale concurrent saves rejected.
> - **Rule (cont., D40):** A plan can be created or changed for the current week and for at most the 4 weeks after it; a later week cannot be planned until it comes within that range. The range moves with the current week (BR-018). Past weeks can be opened without a limit.
> - **Rule (cont., D41):** The user sets the order of the Focus Goals. The order belongs to the plan of the week, not to a version: a substantive change is a change of the Focus Goals or of a Planned Attention, and a new order alone is saved without a new version.

#### BR-022

> - **Rule:** Newly added Goals must be Active in an Active Project; Goals already in a confirmed plan that later become Completed/Archived may be retained in later versions with a warning.

#### BR-029

> - **Rule:** Manual, confirmed, atomic, idempotent, irreversible. Locks the week's Contributions, Progress Events, Original/Current plan versions and Reflection answers. The only exception to immutability is self-service account deletion (FR-046), which removes all of the user's data. Allowed without a plan and/or without Contributions. Any relevant data change after confirmation invalidates it and requires re-review.

#### FR-030

> - **Acceptance criteria:** Save Changes enabled only on substantive valid change → vN+1; Version History shows number, server timestamp, read-only snapshot; unsaved navigation prompts Stay/Discard.
>   - Given only the order of the Focus Goals was changed, when Save Changes is pressed, then the new order is kept and no version is created (D41).

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### NFR-003

> - **Requirement:** Name uniqueness, progress updates, plan versions, reflection drafts and finalization are safe under concurrent requests; stale writes are rejected, never silently overwritten; finalized history cannot be modified by a race.
> - **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.

#### D41

> - **Decision:** D41 — The user orders the Focus Goals; the order belongs to the plan of the week, not to a version, and a new order alone is saved without a new version. Affects BR-020, BR-023 (the tie-break order), FR-028, FR-030, EPIC-06.

### docs/epics/EPIC-06_Weekly_Focus_Planning.md

#### §2.1 decisions 8, 12

> 8. Total Planned Attention above 100% blocks confirmation and saving.

> 12. Each valid, changed **Save Changes** produces a new plan version.

#### §2.2 decisions 13, 15, 21, 22, 24

> 13. Every confirmation or subsequent save stores a complete, immutable snapshot of the plan.

> 15. **Save Changes** is disabled when there is no substantive change; no duplicate version is created.

> 21. Past weeks' plans are read-only, even if Weekly Reflection has not finalized those weeks.
> 22. Finalized weeks' plan versions are permanently read-only. The only exception is self-service account deletion (BRD FR-046, BR-029), which removes all of the user's data.

> 24. Confirmed future-week plans may be changed; each changed save creates another version.

#### §2.3 decision 30

> 30. A Goal that becomes Completed/Archived *after* a plan is confirmed may remain in later versions with a warning; newly adding an ineligible Goal is forbidden. This differs from the first-confirmation Carry Forward Draft rule in decision 18.

#### §3 Concepts — Original, Current, Plan Version, Order

> | Original Plan | First confirmed snapshot, version 1; never overwritten. |
> | Current Plan | Most recently confirmed snapshot for the week. |
> | Plan Version | Immutable, full snapshot of Focus Goal IDs, their allocation percentages, version number and server confirmation timestamp. |

> | Order of Focus Goals | Set by the user; the tie-break of Expected Attention and the order of every view. It belongs to the plan of the week, not to a Plan Version (BRD D41). |

#### §4.3 Editing and Versioning

> - A current/future week's confirmed plan can be edited. Changes to Focus Goal membership or allocation produce a new immutable full snapshot on Save Changes.
> - Preserve the Original v1 snapshot and all subsequent versions. The newest confirmed version becomes Current.
> - If no substantive changes are present, Save Changes is disabled and no version is written.
> - A new order of the Focus Goals is not a substantive change (BRD D41): saved alone, it updates the order of the plan and writes no version; every version is shown in the current order of the plan.
> - Previously confirmed Goals that later become Completed/Archived may be retained in new versions with a warning; do not allow users to newly add an ineligible Goal.

> - Prevent stale concurrent saves from overwriting another confirmed version; server should enforce an expected current version and reject conflicting writes. Exact conflict UX is an implementation recommendation rather than an approved separate UI state.

#### §4.4 Week Lifecycle

> - Current/future weeks: creation and changed-version saves are allowed, subject to validation.
> - Only the current week and the 4 weeks after it can be planned (BRD D40); the server refuses a plan for a later week. The range moves with the current week. Past weeks can be opened without a limit.
> - Past weeks: Weekly Plan is read-only even if the week is not finalized; no backdated Original Plan or version may be created.

> - Finalized weeks: plan history remains permanently read-only; do not offer reopening of a finalized plan.

#### WF-04

> ### WF-04 — Edit Current Weekly Plan
>
> 1. Open a confirmed current/future plan and choose **Edit Plan**.
> 2. Adjust Goals/allocations while retaining any previously confirmed, subsequently inactive Goals if desired.
> 3. **Save Changes** becomes enabled only for a changed, valid plan.
> 4. Save creates immutable vN+1; Original and older versions remain unchanged.

#### WF-AC-08

> - **WF-AC-08:** Confirm and Save are blocked when allocation exceeds 100%.

#### WF-AC-12…15

> - **WF-AC-12:** Each subsequent changed Save Changes creates a full immutable snapshot.
> - **WF-AC-13:** Original Plan remains unchanged after later edits.
> - **WF-AC-14:** Current Plan is the latest confirmed version.
> - **WF-AC-15:** Save Changes is disabled if there are no substantive changes. A new order of the Focus Goals alone is saved without a new version (BRD D41).

#### WF-AC-19, WF-AC-20

> - **WF-AC-19:** Previous versions cannot be modified.
> - **WF-AC-20:** Confirmed future plans may be edited by saving new versions.

#### WF-AC-27, WF-AC-28

> - **WF-AC-27:** Past weeks are read-only for planning, even when not finalized.
> - **WF-AC-28:** Finalized weeks and their versions remain permanently immutable.

#### §8 Technical recommendations — versions, concurrency, eligibility

> - Store version creation and allocation rows atomically; enforce unique `(planId, versionNumber)` and one Goal per version.
> - Use optimistic concurrency (`expectedCurrentVersion`) and transactional validation to prevent simultaneous saves from silently overwriting a version.
> - Validate eligibility against current Goal/Project status at save time, distinguishing retained prior members from newly added members.

#### §8 Week contract

> - **Week contract.** Week identity, the per-week timezone and the finalized state come from the `weeks` module introduced for EPIC-04 (ADR-014); this epic does not define a second notion of a week. `expectedCurrentVersion` (§4.3) is the `version` of ADR-012: a stale save is `409 stale_write`.

#### §9 rows — inactive Goal, unchanged save, concurrency, errors

> | Confirmed Goal later inactive | Keep in later versions with warning; block newly adding inactive Goals. |
> | Save unchanged plan | Disabled; no new version. |

> | Concurrent version save | Reject stale save and require refresh/review (recommended implementation behavior). |
> | API validation/server error | Keep draft values, display actionable error, avoid creating partial version (recommended UX). |

#### §12 Open implementation decisions

> - The exact persistence schema, API route naming, concurrency error message, and retry flow.

### docs/epics/EPIC-03_Goals_Management.md

#### GOAL-AC-31, GOAL-AC-32

> - **GOAL-AC-31:** Archive retains Goal in current Weekly Focus with Archived warning.
> - **GOAL-AC-32:** Completed Goals remain in current Weekly Focus until a manual plan change in Weekly Focus (Reflection does not modify plans).

### docs/epics/EPIC-02_Projects_Management.md

#### PRJ-BR-017

> | PRJ-BR-017 | Goals belonging to an archived Project remain in the current Weekly Focus, marked Archived with a warning; plans are not automatically changed. |

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — Column, Write, Refusal, One name

> - **Column.** A resource the user edits and that an epic protects against stale writes has
>   `version integer NOT NULL DEFAULT 1`. In MVP: Project, Goal, Contribution (added by the owner
>   on 2026-12-07: Edit Contribution carries `version`; Delete does not), the Weekly Plan of a
>   week, the Reflection draft of a week.

> - **Write.** A request that changes field values (edit a Project or Goal, update progress, save a
>   plan, autosave a draft) carries the `version` the client read (required integer ≥ 1). The
>   adapter writes with a conditional statement in the use case's transaction —
>   `UPDATE … SET …, version = version + 1 WHERE id = $1 AND version = $2` — and zero rows means the
>   write is stale (api-patterns §1, conditional write).
> - **Refusal.** A stale write is `409 stale_write` in the ADR-008 format, with no `fieldErrors`
>   and no copy of the current state. The client reads the resource again and shows the conflict.

> - **One name.** The field is `version` on the wire for every resource. Epic terms map to it:
>   EPIC-06 `expectedCurrentVersion` is the plan's version number (the latest confirmed version, `0`
>   when none exists), EPIC-08 `revision` is the draft's `version`.

### docs/adr/ADR-016-idempotent-mutations.md

#### Decision §1 Edits

> A repeated edit is handled by ADR-012. If the first attempt was applied, the repeat is
> `409 stale_write`; the client re-reads the resource and sees the change. Nothing is applied twice.

### docs/adr/ADR-014-weeks-module.md

#### Decision — assert open, lock order

> - A mutation of week-owned data calls "assert open" for every week it touches (both weeks of a
>   cross-week Contribution edit) before changing anything. The call ensures the row exists and
>   takes a shared row lock on it; a finalized week raises the module's error, which the caller
>   maps to its own `409` code (EPIC-04 "Week finalized").

> - Lock order, to avoid deadlocks: week rows first, in ascending `week_start`, then the module's
>   own rows. This extends api-patterns §1.

### docs/adr/ADR-006-date-time-handling.md

#### Decision — "now"

> - **"Now"** comes from an injectable `Clock` port (`now(): Date`) in `src/common/`; domain and
>   application code never call `new Date()` / `Date.now()` directly, so tests control time. The
>   first story that needs it adds it.

### docs/adr/ADR-008-api-error-format.md

#### Decision — status mapping

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for
>   authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`,
>   `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a
>   business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — resolution, load-then-check, references

> - **Resolution.** The `workspaces` module publishes one application contract that returns the
>   caller's Workspace for a `userId` inside the caller's transaction. A use case takes
>   `principal.userId` (`@CurrentPrincipal()`, api-patterns §8), resolves the Workspace through that
>   contract, and passes `workspaceId` on. No endpoint accepts a Workspace ID from the URL, query or
>   body.

> - **References in a request** (a `projectId` when creating a Goal, a `goalId` when adding a
>   Contribution) are resolved through the owning module's contract with the caller's `workspaceId`
>   and follow the same `404` / `403` rule.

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
>   whose `finalized_at` the test sets.

#### D-06-03

> - **Decision:** Proposed placement of the carry-overs D-02-03, D-02-04, D-03-05 and D-05-04. The
>   warnings for a Focus Goal that is Completed, archived or of an archived Project are read live
>   by the plan read (US-06-03-api) and shown on the read view (US-06-03-web) and in Edit
>   (US-06-07-api, US-06-07-web); a priority change moves Expected only (US-06-05-api).

#### D-06-08

> - **Decision:** `focus` owns the BR-020 D40 rule (the current week and the 4 weeks after it) and
>   answers "open for planning" and the last plannable Monday; every plan write of this epic checks
>   the range in `focus`.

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

#### D-06-11

> - **Decision:** BR-020 D41: the plan holds one row per Goal ever in it, with its `position`,
>   separate from the version rows `(version, goal, planned attention)`. A new order alone rewrites
>   positions only, with no new version. A Goal a later version drops keeps a position after the
>   current members; how History shows it is settled by US-06-10-api.

#### D-06-13

> - **Decision:** `GET /focus/plans/{week}` answers `200` for any valid Monday; a week with No
>   Confirmed Plan is `plan: null`, never `404` (BRD Glossary, WF-12). The confirm
>   (`POST /focus/plans/{week}`) and later plan writes answer with the same DTO the read returns,
>   the plan present, so the web shows the confirmed view without a second read.

#### D-06-14

> - **Decision:** A plan write checks, in this order: `404`/`403` (ADR-011) → the D40 range, before
>   any lock: `422 week_in_past` or `422 week_beyond_planning_range` → `assertOpen`:
>   `409 week_finalized` (ADR-014) → under the `goals` lock, each Goal that must be eligible:
>   `409 project_archived` → `409 goal_archived` → `409 goal_completed` → `409 stale_write`. An
>   ineligible-Goal refusal names every ineligible Goal in `fieldErrors` `goals.<i>.goalId` with its
>   own code; the status and top-level `code` follow the first in request order.

> - **Affects:** US-06-04-api, US-06-07-api (the same refusals; retained Goals exempt), the web
>   stories that map these codes

### docs/stories/epic-03/decisions.md

#### D-03-05 — Weekly Focus

> - Weekly Focus keeps Archived and Completed Goals with a warning (GOAL-AC-31, 32) → EPIC-06.

## Existing code

| What | Where | Use |
| --- | --- | --- |
| `POST /focus/plans/{week}` `confirmWeeklyPlan`, `toApiError` (every D-06-14 code mapped) | `focus/presentation/focus.controller.ts` | Mapping and OpenAPI decorators to reuse; dependency contract: `US-06-04-api/spec.md` |
| `ConfirmFirstPlan` — the D-06-14 sequence: `CallerWorkspace.of` → `refOf` per Goal → `positionOf` + `planningRefusalOf` → `assertOpen` → `lockForPlan` → write | `focus/application/confirm-first-plan.ts` | The order a save follows; retained Goals are dropped from the `lockForPlan` answer by the caller (US-06-04-api spec, Open points) |
| `ConfirmWeeklyPlanRequestDto`, `PlanGoalDto` (lower-cased `goalId`, `ArrayUnique`, `MaxPlannedAttentionTotal`); `version` is `@Min(0) @Max(0)` | `focus/presentation/confirm-weekly-plan.request.dto.ts` | The D-06-09 request shape; the save needs `version` ≥ 1 |
| `WeeklyPlanRepository.findCurrent` / `createFirst` | `focus/application/weekly-plan-repository.ts`, `focus/infrastructure/prisma-weekly-plan-repository.ts` | `findCurrent` joins `v.number = p.version`: `weekly_plans.version` must stay equal to the latest version number |
| Tables `weekly_plans` (`version` default 1, unique `(workspace_id, week_start)`), `weekly_plan_versions` (unique `(plan_id, number)`), `weekly_plan_version_goals` (unique `(version_id, goal_id)`), `weekly_plan_goal_positions` (unique `(plan_id, goal_id)`, `position >= 1`) | `apps/api/prisma/schema.prisma`, migration `20261215150647_add_weekly_plans` | No new table needed for vN+1 and positions |
| `WeeklyPlanAssembler`, `WeeklyPlanResponseDto` (`version`, `originalVersion: 1`, `confirmedAt`, Goals with live state, totals) | `focus/application/weekly-plan-assembler.ts`, `focus/presentation/weekly-plan.response.dto.ts` | The response of every plan write (D-06-13) |
| `planTotalsOf`, BR-019 constants | `focus/domain/weekly-plan.ts` | Totals; no second constant |
| `planningRefusalOf`, `PlanningRange` | `focus/domain/planning-range.ts`, `focus/application/planning-range.ts` | D40 check (D-06-08) |
| `StalePlanWriteError`, `WeekInPastError`, `WeekBeyondPlanningRangeError`, `PlanGoalsNotEligibleError` | `focus/domain/errors.ts` | Reuse |
| `GoalReferences.refOf`, `lockForPlan` (returns `ReadonlyMap<goalId, GoalRefusal>`), `WeekLock.assertOpen`, `WeekCalendar.positionOf` | `goals/contracts`, `weeks/contracts` | No contract change expected |
| Shared vectors `weekly-plan.ts` (`plannedAttention`, `goals`, totals; `version` is a transport case) | `packages/shared/src/validation-vectors/weekly-plan.ts` | Reused for the save body; no new set |
| Test helpers: `weekly-plan-fixtures.ts`, `insertWeek`, `planRowsOf`, `weekRowsOf`, `weekCaller`, `FakeClock`, `waitsForLock` | `focus/application/*.int-spec.ts`, `test/focus-plans.e2e-spec.ts`, `goals/application/goal-status.race.int-spec.ts` | Int, race and e2e of the save |
| Tests that pin `version` of the confirm to `0`: `[1, 'max']`, `[2, 'max']` | `focus/presentation/confirm-weekly-plan.request.dto.spec.ts` (~l. 244), `test/focus-plans.e2e-spec.ts` (~l. 211 "a version of 1") | Change meaning only if the save shares the confirm route or DTO (Q4) |

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | What is the `version` a save carries? | The plan's latest confirmed version number (≥ 1); `weekly_plans.version` already equals it (default 1 at confirm; `findCurrent` joins on it). A changed save increments it with the conditional write | ADR-012 Write, One name; D-06-09; repository code |
| R2 | A save with `version` ≥ 1 on a week with no confirmed plan? | `409 stale_write` (the plan's version is `0`); the range and finalized checks come first | ADR-012 One name; D-06-09; D-06-14 |
| R3 | Shape errors (count, duplicate, 1–100, total > 100)? | `400 validation_failed`, the codes of the confirm DTO; the same shared vectors, no new set | D-06-10; ADR-004; BR-019; WF-AC-08 |
| R4 | Refusal order of the save | D-06-14 as for the confirm: `401` → `400` → `404`/`403` → `422` range → `409 week_finalized` → eligibility of newly added Goals → `409 stale_write` | D-06-14 Affects; US-06-04-api spec AC-6 |
| R5 | Past (finalized or not), beyond range, finalized inside range | `422 week_in_past`, `422 week_beyond_planning_range`, `409 week_finalized`; nothing stored | D-06-14; BR-020; WF-AC-27, 28; D-06-02 (seeded) |
| R6 | A repeat of a save that was applied | `409 stale_write`; nothing applied twice | ADR-016 §1 |
| R7 | Lock order | `assertOpen` (week row) → `lockForPlan` (Projects, then Goals, ascending) → the plan's own rows | ADR-014; pattern 01; D-06-01 item 2 |
| R8 | Retained Goals are still locked? | Yes: `lockForPlan` locks every Goal and returns the refusals; the use case ignores refusals of retained Goals | US-06-04-api spec, Open points; D-06-14 Affects |
| R9 | What a version stores | Goal IDs and Planned Attention per version, `confirmedAt` from `Clock`; no priority, no name | D-06-03; §3 Plan Version; ADR-006 |
| R10 | Where the order is written | `weekly_plan_goal_positions`, rewritten for the new members in request order; a dropped Goal keeps a position after the current members | D-06-11 |
| R11 | Response body | The plan DTO of `GET /focus/plans/{week}` (D-06-13), with the new Current version | D-06-13 |
| R12 | Does an order-only save call `assertOpen` and the range check? | Yes: positions are the plan of a week (week-owned data), and D40 / BR-020 refuse a change of a past or finalized plan | ADR-014; BR-020 D41; WF-AC-27 |
| R13 | Does the `version` DTO bound follow pattern 01? | `@IsInt @Min(1) @Max(2147483647)` | pattern 01 |
| R14 | Workspace-scoping test | Another Workspace's Goal in the body → `403 forbidden`; the plan is read by `(workspace_id, week_start)` of the caller only | ADR-011; NFR-002 |

## Questions for the human

### Q1 [concurrency] — blocking

- **Question:** How is an order-only save protected against a stale write, when it creates no
  version (BR-020 D41, FR-030) while ADR-012 Write increments `version` on every write and ADR-012
  One name ties `version` to the latest confirmed version number?
- **Why it matters:** if an order-only save increments `weekly_plans.version`, the version number
  on the wire no longer names a stored version and `findCurrent` breaks; if it does not, two tabs
  can reorder at the same `version`.
- **Options:** (a) the order-only save requires `version` = Current (else `409 stale_write`) and
  does not increment it; two reorders at the same version: the later wins (order only; no version
  is ever overwritten); (b) a separate order token on the wire — a new concurrency field beside
  `version`, which needs an ADR-012 amendment (see Needs an ADR); (c) no check for an order-only
  save.
- **Recommended:** (a). It keeps ADR-012 One name and `findCurrent` unchanged, refuses a reorder
  made on a stale version (NFR-003 "plan versions … stale writes are rejected"), and the residual
  (last reorder wins) touches no version. The spec states the residual explicitly. The
  conditional write of (a) is `UPDATE weekly_plans … WHERE id AND version = $v` without the
  increment (or `SELECT … FOR UPDATE`, then compare), in the same transaction.

### Q2 [rules] — blocking

- **Question:** "Retained" (exempt from the BR-022 eligibility refusal) means a Goal of the
  **Current** version (story AC-4). Confirm, and settle two edge cases: (i) a Goal that was in an
  older version, dropped, and is now added again — newly added (refused if ineligible)? (ii) a
  client on a stale `version` keeps a Goal that the newer Current dropped and that is now
  archived: by D-06-14 order it answers `409 goal_archived` before `409 stale_write` — accept that,
  or let `stale_write` win when the `version` is stale?
- **Why it matters:** fixes the set the eligibility check skips and the code a stale client sees;
  tests for both.
- **Recommended:** Current version only; (i) newly added, refused if ineligible (BR-022 "Newly
  added"; epic §2.3 30 "newly adding"); (ii) keep D-06-14 as decided (the retained set is the
  Current version read in the transaction; the client fixes the Goal or reloads) — no exception to
  D-06-14.

### Q3 [rules] — blocking

- **Question:** May the Planned Attention of a retained, now ineligible Goal be changed in the new
  version, or only kept as it is? Story AC-4 says "can stay … with its allocation"; WF-04 step 2
  and BR-022 say only that it may be retained.
- **Why it matters:** decides whether the api refuses (and with which code) a changed allocation of
  such a Goal.
- **Recommended:** it may be changed: BR-022 and §2.3 30 restrict only newly adding an ineligible
  Goal; no source forbids changing its allocation. "With its allocation" reads as "keeps a
  Planned Attention".

### Q4 [response] — blocking

- **Question:** Route and status of the save. Epic §12 leaves route naming open; D-06-09 fixes one
  request **shape** (with `version`), not one route.
- **Options:** (a) `PUT /focus/plans/{week}` (`saveWeeklyPlan`), body = the confirm shape with
  `version` ≥ 1, answering `200` for a new version and for an order-only or unchanged save; (b) the
  existing `POST /focus/plans/{week}` widened to `version` ≥ 0 (0 → first confirm `201`, ≥ 1 →
  save `200`); the tests that pin `version: 1 → 400 max` (Existing code, last row) change meaning
  and must be named in the plan.
- **Recommended:** (a): a separate operation keeps the confirm and its tests unchanged, the
  `version` ranges stay simple (`0` vs `≥ 1`), and the request DTO class can be shared through a
  base with the `goals` array.

### Q5 [response]

- **Question:** A save with no substantive change and the same order (FR-030 / §2.2 15 say the web
  disables it, but the api may still receive it): `200` with the unchanged plan, or a refusal
  (e.g. `422 plan_unchanged`)?
- **Why it matters:** BR-020 "unchanged save disabled" is a UI rule; the api must still store
  nothing (story AC-2).
- **Recommended:** `200` with the plan as it is, nothing written, after the same checks (a stale
  `version` is still `409 stale_write`). It matches the order-only answer and needs no new code.

### Q6 [data]

- **Question:** When a new version drops a Goal and the request has new members, how are positions
  of dropped Goals numbered — after the current members in their previous relative order?
- **Why it matters:** D-06-11 says "after the current members" and leaves History to
  US-06-10-api; the save must write a deterministic order.
- **Recommended:** current members 1..n in request order, then the Goals not in the new version in
  their previous relative order (n+1…). Not a product rule; the spec states it.

## Needs an ADR

None, if Q1 is answered (a) or (c). Option (b) of Q1 adds a second concurrency field on the wire,
which ADR-012 (One name) does not allow without an amendment.

## Drift

None. Story AC-1 refers to "the rules of US-06-02-api" for allocation; the binding sources are
BR-019 and D-06-10, quoted above.

## Mockups (web)

Not applicable (api story).
