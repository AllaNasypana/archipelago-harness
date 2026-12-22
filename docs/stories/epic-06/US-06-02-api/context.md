---
artifact_type: context
story: US-06-02-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-15T14:20:06Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-06/US-06-02-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/api/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/api-patterns.md, commit: 2d4e26ab8685 }
  - { path: docs/architecture/module-map.md, commit: 2d4e26ab8685 }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: fac46a91d257 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 587742a7567f }
  - { path: apps/api/docs/patterns/06-persistence-logging.md, commit: 587742a7567f }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: 029257e94af5 }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: 5cbca0676551 }
---

# US-06-02-api — Context

## Story in one line

The first write of `focus`: one protected endpoint stores a week's first confirmed plan (Original v1 =
Current v1) of 1–5 distinct Goals with integer Planned Attention 1–100 (total ≤ 100, below 100 is
Needs Review), in the user's order. It runs in one transaction: the `weeks` lock, then the Goals
through the `goals` contract, then the insert. It adds the plan tables and the shared vectors, and
refuses a second first plan as `409 stale_write`.

## Sources

### docs/product/archipelago-business-requirements.md

#### Glossary — plan terms

> | Weekly Plan | The set of confirmed versions for one week | Draft | S6 |
> | Draft | Unsaved, client-only selection/allocation; never used for analytics | Plan Version | S6 §3; S7 AD-AC-50 |

> | Plan Version | Immutable full snapshot of Focus Goals + Planned Attention + version number + server timestamp | Draft | S6 §3 |
> | Original Plan | First confirmed version (v1) of a week | Current Plan | S6 D3 |
> | Current Plan | Latest confirmed version of a week | Original Plan | S6 §3 |
> | Focus Goal | Goal included in a confirmed plan version (1–5 per version) | Goal in general | S6 |
> | Planned Attention | User-entered integer % (1–100) per Focus Goal | Expected Attention | S6 D6–D7 |

> | Unallocated (planned) | 100 − total Planned Attention of a version | Unplanned Attention | S7 §4 |

#### §6 Plan Version

> - **Plan Version** — immutable; created only by explicit Confirm/Save Changes for current/future weeks. Source S6.

#### BR-019

> - **Rule:** 1–5 unique Focus Goals; each Planned Attention integer 1–100; total ≤100 (above blocks confirm/save); total <100 is valid and marked **Needs Review** with the unallocated % shown.
> - **Example:** 40+30+20 = 90 → Needs Review, 10% unallocated.

#### BR-020

> - **Rule:** Plans only for current and future weeks; past weeks read-only even if not finalized; no retrospective Original Plan. First Confirm = Original v1 = Current v1; each substantive Save Changes = new immutable version (unchanged save disabled). Stale concurrent saves rejected.
> - **Rule (cont., D40):** A plan can be created or changed for the current week and for at most the 4 weeks after it; a later week cannot be planned until it comes within that range. The range moves with the current week (BR-018). Past weeks can be opened without a limit.
> - **Rule (cont., D41):** The user sets the order of the Focus Goals. The order belongs to the plan of the week, not to a version: a substantive change is a change of the Focus Goals or of a Planned Attention, and a new order alone is saved without a new version.

#### BR-022

> - **Rule:** Newly added Goals must be Active in an Active Project; Goals already in a confirmed plan that later become Completed/Archived may be retained in later versions with a warning.

#### BR-029

> - **Rule:** Manual, confirmed, atomic, idempotent, irreversible. Locks the week's Contributions, Progress Events, Original/Current plan versions and Reflection answers. The only exception to immutability is self-service account deletion (FR-046), which removes all of the user's data. Allowed without a plan and/or without Contributions. Any relevant data change after confirmation invalidates it and requires re-review.

#### FR-028

> - **Acceptance criteria:** Given 1–5 eligible Goals with valid allocations, when Confirm is pressed for a current/future week, then Original v1 = Current v1 is stored; total >100 disables confirmation; total <100 confirms as Needs Review.
>   - Given a week more than 4 weeks after the current week, then no plan can be created for it (D40).
>   - Given two or more Focus Goals, then the user can change their order by dragging and from the keyboard (D41).
> - **Related rules:** BR-019, BR-020, BR-022 · **Source:** S6 WF-01, WF-06–07, WF-AC-01–11

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### NFR-003

> - **Requirement:** Name uniqueness, progress updates, plan versions, reflection drafts and finalization are safe under concurrent requests; stale writes are rejected, never silently overwritten; finalized history cannot be modified by a race.
> - **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.

#### D41

> - **Decision:** D41 — The user orders the Focus Goals; the order belongs to the plan of the week, not to a version, and a new order alone is saved without a new version. Affects BR-020, BR-023 (the tie-break order), FR-028, FR-030, EPIC-06.

### docs/epics/EPIC-06_Weekly_Focus_Planning.md

#### §2.1 decisions 3, 5–8

> 3. The first explicit **Confirm Weekly Plan** establishes the immutable **Original Plan**.

> 5. Newly selected Focus Goals must be **Active** and belong to **Active Projects**; previously confirmed plans may retain Goals that later become Completed/Archived.
> 6. Planned Attention is entered as integer percentages.
> 7. Every selected Goal must receive 1–100% Planned Attention; 0% is invalid.
> 8. Total Planned Attention above 100% blocks confirmation and saving.

#### §2.2 decisions 13, 14, 28

> 13. Every confirmation or subsequent save stores a complete, immutable snapshot of the plan.
> 14. Unconfirmed edits exist only in UI state; navigation with changes warns about discarding them.

> 28. A plan with total Planned Attention below 100% can be confirmed; display its unallocated percentage and **Needs Review** status.

#### §3 Concepts

> | Draft | Client-side unsaved selection and allocation; not a confirmed plan or server-side draft. |
> | Original Plan | First confirmed snapshot, version 1; never overwritten. |
> | Current Plan | Most recently confirmed snapshot for the week. |
> | Plan Version | Immutable, full snapshot of Focus Goal IDs, their allocation percentages, version number and server confirmation timestamp. |
> | Focus Goal | A Goal in a confirmed plan; maximum five and minimum one. |
> | Order of Focus Goals | Set by the user; the tie-break of Expected Attention and the order of every view. It belongs to the plan of the week, not to a Plan Version (BRD D41). |
> | Planned Attention | Explicit user-assigned percentage per Focus Goal. |

> | Needs Review | Plan whose total Planned Attention is below 100%; valid but underallocated. |

#### §4.1 Plan Creation and Validation

> - Allow selection of 1–5 unique Goals, each Active in an Active Project when newly selected.
> - Provide integer percentage inputs, each 1–100 inclusive, and continuously display total allocation.
> - Reject fractional, missing, nonnumeric, zero, negative and >100 per-Goal values; reject totals above 100.
> - Total = 100%: valid fully allocated plan. Total < 100%: valid plan, show `100 - total` unallocated and `Needs Review` upon confirmation.
> - The first valid confirmation creates Original v1 and Current v1 atomically. Do not auto-confirm from a carried draft or a week boundary.
> - Validate all business rules on the server regardless of client UI state.
> - The user can change the order of the selected Goals, by dragging and from the keyboard (BRD D41). A carried draft starts in the order of the plan it comes from.

#### §4.3 stale saves

> - Prevent stale concurrent saves from overwriting another confirmed version; server should enforce an expected current version and reject conflicting writes. Exact conflict UX is an implementation recommendation rather than an approved separate UI state.

#### WF-01

> 4. Click **Confirm Weekly Plan**.
> 5. Server validates and stores immutable Original v1; UI shows Confirmed and Current v1.

#### WF-06

> 3. Allow confirmation and persist a plan with Needs Review status.

#### WF-AC-04, WF-AC-06…11, WF-AC-16

> - **WF-AC-04:** A confirmed plan must contain 1–5 unique Focus Goals.

> - **WF-AC-06:** Planned Attention is an integer from 1 to 100 for each Goal.
> - **WF-AC-07:** Total Planned Attention cannot exceed 100%.
> - **WF-AC-08:** Confirm and Save are blocked when allocation exceeds 100%.
> - **WF-AC-09:** A plan below 100% can be confirmed with Needs Review.
> - **WF-AC-10:** Unallocated Attention is displayed when total is below 100%.

> - **WF-AC-11:** First explicit Confirm creates Original Plan v1.

> - **WF-AC-16:** Unsaved Draft changes are held in UI state only.

#### §8 EPIC-03 snapshot

> - Keep Goal IDs in snapshots and resolve display names carefully; the snapshot's allocation and membership are immutable even if metadata changes. Whether to snapshot display names is an implementation choice.

#### §8 Technical recommendations

> - Use a `WeeklyPlan` identity keyed by user/workspace and week, with immutable `WeeklyPlanVersion` rows and child allocation snapshots.
> - Store version creation and allocation rows atomically; enforce unique `(planId, versionNumber)` and one Goal per version.
> - Use optimistic concurrency (`expectedCurrentVersion`) and transactional validation to prevent simultaneous saves from silently overwriting a version.
> - Validate eligibility against current Goal/Project status at save time, distinguishing retained prior members from newly added members.

> - **Week contract.** Week identity, the per-week timezone and the finalized state come from the `weeks` module introduced for EPIC-04 (ADR-014); this epic does not define a second notion of a week. `expectedCurrentVersion` (§4.3) is the `version` of ADR-012: a stale save is `409 stale_write`.

#### §9 Error cases

> | 0 selected Goals | Cannot confirm; require 1–5. |
> | 6+ selected Goals | Cannot confirm/save. |
> | Duplicate Goal selection | Prevent duplicates. |
> | Invalid percent (0, >100, decimal, missing, nonnumeric) | Inline error; cannot confirm/save. |
> | Total >100% | Overallocation error; action disabled. |
> | Total <100% | Show unallocated share; allow confirmation; persist Needs Review. |

> | Concurrent version save | Reject stale save and require refresh/review (recommended implementation behavior). |
> | API validation/server error | Keep draft values, display actionable error, avoid creating partial version (recommended UX). |

#### §12 open implementation decisions

> - The exact persistence schema, API route naming, concurrency error message, and retry flow.
> - Whether the historical snapshot also stores display labels in addition to stable Goal IDs.

### docs/adr/ADR-004-shared-validation-vectors.md

#### Decision

> - Location: `packages/shared/src/validation-vectors/<rule-set>.ts`, re-exported only from the
>   subpath `@archipelago/shared/validation-vectors` (not from the main entry).
> - Shape: `export const passwordVectors = { accept: [{ value, note }], reject: [{ value, note }] }`
>   — values and a one-line reason only; no error messages or codes (those differ per side).

> - Ownership: the **api** story that owns the rule writes the set (at `TEST_FIRST`, as a test
>   fixture with its hash in `tests.md`); the **web** story only imports it. A missing set is an api
>   contract gap (`stage-map.yaml` → `web_depends_on_api`).
> - Each set names its rule ID (e.g. BR-002) in a comment.

### docs/adr/ADR-005-id-strategy.md

#### Decision — primary key

> - Every `app` table's primary key is `id uuid` with default `uuidv7()`; in Prisma:
>   `id String @id @default(dbgenerated("uuidv7()")) @db.Uuid`.

### docs/adr/ADR-006-date-time-handling.md

#### Decision — instants, calendar dates, now

> - **Instants** (a moment: created, expires, next attempt): PostgreSQL `timestamptz`
>   (`@db.Timestamptz(3)` in Prisma), JavaScript `Date` in code, ISO 8601 UTC with milliseconds and
>   `Z` on the wire (`2026-11-12T16:19:01.000Z`). All arithmetic and comparisons are in UTC.
> - **Calendar dates** (a day, e.g. a week's local Monday): PostgreSQL `date`, a `YYYY-MM-DD` string
>   in code and on the wire, never a `Date`. When the day depends on a timezone, the IANA timezone
>   name (e.g. `Europe/Kyiv`) is stored next to it.

> - **"Now"** comes from an injectable `Clock` port (`now(): Date`) in `src/common/`; domain and
>   application code never call `new Date()` / `Date.now()` directly, so tests control time. The
>   first story that needs it adds it.
> - **Database "now"**: a column default `now()` is allowed for audit timestamps (`created_at`,
>   `updated_at`); rule decisions (expiry, eligibility) use the `Clock`.

### docs/adr/ADR-008-api-error-format.md

#### Decision — status, validation

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for
>   authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`,
>   `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a
>   business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.
> - **Validation:** one global `ValidationPipe` with explicitly configured options (`whitelist`,
>   `forbidNonWhitelisted`, `transform`) and an `exceptionFactory` that turns `class-validator`
>   results into `400 validation_failed` with `fieldErrors` = property → constraint codes in
>   snake_case (`is_email`, `max_length`); nested properties use dot paths.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — resolution, ownership column, references

> - **Resolution.** The `workspaces` module publishes one application contract that returns the
>   caller's Workspace for a `userId` inside the caller's transaction. A use case takes
>   `principal.userId` (`@CurrentPrincipal()`, api-patterns §8), resolves the Workspace through that
>   contract, and passes `workspaceId` on. No endpoint accepts a Workspace ID from the URL, query or
>   body.
> - **Ownership column.** Every table that holds Workspace data carries `workspace_id uuid NOT NULL`
>   with a foreign key to `app.workspaces` — child tables too (a Goal, a Contribution, a Progress
>   Event, a plan version, a Reflection), not only the root of an aggregate. A child's
>   `workspace_id` equals its parent's; where both tables belong to one module this is enforced by a
>   composite foreign key `(parent_id, workspace_id)`. Indexes and unique constraints that scope by
>   Workspace start with `workspace_id`.

> - **References in a request** (a `projectId` when creating a Goal, a `goalId` when adding a
>   Contribution) are resolved through the owning module's contract with the caller's `workspaceId`
>   and follow the same `404` / `403` rule.

#### Decision — single resource, tests

> - **A single resource by ID** is loaded by ID, then checked:
>   1. no row → `404 <resource>_not_found`;
>   2. a row of another Workspace → `403 forbidden`, with no detail about the resource;
>   3. otherwise the use case continues.

> - **Tests.** Every module has an integration or e2e test that reads and mutates each of its
>   resources as a user of another Workspace and expects `403`, and lists them and expects an empty
>   result.

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — column, write, refusal, one name

> - **Column.** A resource the user edits and that an epic protects against stale writes has
>   `version integer NOT NULL DEFAULT 1`. In MVP: Project, Goal, Contribution (added by the owner
>   on 2026-12-07: Edit Contribution carries `version`; Delete does not), the Weekly Plan of a
>   week, the Reflection draft of a week. A Goal has one `version` for its metadata, status, archive flag and
>   progress.
> - **Read.** Every response DTO of such a resource includes `version`.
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

> - **Uniqueness** races (two creates of the same name) are not this mechanism: the unique index
>   decides, and the loser gets the resource's `409 …_name_taken` code.

### docs/adr/ADR-014-weeks-module.md

#### Decision — the lock

> - A mutation of week-owned data calls "assert open" for every week it touches (both weeks of a
>   cross-week Contribution edit) before changing anything. The call ensures the row exists and
>   takes a shared row lock on it; a finalized week raises the module's error, which the caller
>   maps to its own `409` code (EPIC-04 "Week finalized").

> - Lock order, to avoid deadlocks: week rows first, in ascending `week_start`, then the module's
>   own rows. This extends api-patterns §1.

### docs/adr/ADR-016-idempotent-mutations.md

#### Decision §1 Edits

> ### 1. Edits — `version`
>
> A repeated edit is handled by ADR-012. If the first attempt was applied, the repeat is
> `409 stale_write`; the client re-reads the resource and sees the change. Nothing is applied twice.

### docs/stories/epic-06/decisions.md

#### D-06-01 item 2

> 2. The two writes run one transaction across `weeks` (assert-open lock), `goals` (with its
>    `projects` lock) and `focus`, so they are `risk: high`: confirm the first plan
>    (US-06-02-api, the new tables, the shared vectors) and save a new version (US-06-07-api,
>    ADR-012 `version`, D41 order-only save). Their refusals for ineligible Goals and closed weeks
>    are one `normal` story (US-06-04-api), as US-05-03-api was.

#### D-06-03 — what a version stores

> A version stores Goal IDs and allocations, no
> priority, which answers EPIC-02 §13.5.

#### D-06-08

> - **Decision:** `focus` owns the BR-020 D40 rule (the current week and the 4 weeks after it) and
>   answers "open for planning" and the last plannable Monday; every plan write of this epic checks
>   the range in `focus`. The planning state of a week is a new read in `focus/presentation`.

### docs/design/README.md

#### EPIC-06 — Where the order lives

> - **Where the order lives.** The order is saved with Confirm or Save Changes. An order-only
>   change enables Save Changes, a hint says that no version will be created, and none is; the
>   read view keeps its version badge and time. Every snapshot in History is listed in the
>   current order of the plan.

#### EPIC-06 — History

> - **History.** A list, newest first, not paged; View opens the read-only snapshot under it (a
>   disclosure). Goal names are read live; allocations are the stored ones.

## Existing code

| What                                                                               | Where                                                                             | Use                                                                                  |
| ---------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `focus` module, `FocusController` (`@Controller('focus')`), `GetWeekPlanningState` | `apps/api/src/modules/focus/`                                                     | add the write beside them; `infrastructure/` and `contracts/` are empty (`.gitkeep`) |
| `PlanningRange.from`, `isPlannable`, `PLAN_HORIZON_WEEKS`                          | `focus/application/planning-range.ts`, `focus/domain/planning-range.ts`           | the D40 check a plan write calls (D-06-08)                                           |
| `IsMonday` (`monday`), `IsCalendarDate({ max })` (`calendar_date`)                 | `focus/presentation/monday.validator.ts`, `src/common/calendar-date.validator.ts` | validate the week as `GET /focus/planning-state` does (bound `9999-12-20`)           |
| `WeekLock.assertOpen`, `WeekFinalizedError`, `WeekCalendar.positionOf`             | `weeks/contracts`                                                                 | lock first (ADR-014); `positionOf` gives kind and current Monday                     |
| `GoalReferences` (`lockForNew`, `lockForExisting`, `summariesOf`), Goal errors     | `goals/contracts`                                                                 | single-Goal, Contribution-shaped (BR-014 date check); see R4                         |
| `ProjectReferences.lockOfChild`                                                    | `projects/contracts`                                                              | Project `FOR SHARE` before its Goal (pattern 08)                                     |
| `CallerWorkspace.of`, `assertWorkspaceResource`, `WorkspaceResourceType`           | `workspaces/contracts`                                                            | Workspace from session; Goal `404 goal_not_found` / `403 forbidden`                  |
| `SessionGuard`, `@CurrentPrincipal()`                                              | `identity/contracts`                                                              | protected route                                                                      |
| `Clock` / `SystemClock`                                                            | `src/common/clock.ts`                                                             | server confirmation time (R6)                                                        |
| `ApiErrorException`, `stale_write` mapping                                         | `src/common/api-error.ts`; `goals`, `projects`, `contributions` controllers       | map the refusal of AC-4                                                              |
| `NumberVectorSet`, `progressVectors`                                               | `packages/shared/src/validation-vectors/{contribution,progress}.ts`               | shape precedent for the new set (ADR-004)                                            |
| `createUserWithWorkspace`, `weekCaller`, `insertWeek`, `weekRowsOf`, `FakeClock`   | `apps/api/test/support/`                                                          | test fixtures                                                                        |
| Dependency US-06-01-api                                                            | `docs/stories/epic-06/US-06-01-api/spec.md`                                       | `GET /focus/planning-state`, `PlanningRange`, `IsMonday`; no vector set              |

## Answered by the repository

| #   | Question                                             | Answer                                                                                                                                                                                                                                                                             | Source                                                         |
| --- | ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| R1  | Is a draft stored?                                   | No: no draft endpoint; only the confirm writes                                                                                                                                                                                                                                     | WF-AC-16, epic §3 Draft, story Notes                           |
| R2  | Is Needs Review stored?                              | No: derived from the version's stored total (< 100); unallocated = 100 − total                                                                                                                                                                                                     | BR-019, epic §3 Needs Review                                   |
| R3  | Does a version store Goal names or priorities?       | No: Goal IDs and allocations only; names are read live                                                                                                                                                                                                                             | D-06-03, README → History, epic §8 EPIC-03                     |
| R4  | Which `goals` contract call locks the plan's Goals?  | None fits: `lockForNew`/`lockForExisting` take one Goal and run the Contribution date check. `goals` gains a method that resolves N Goals (`404`/`403`), locks their Projects then the Goals `FOR SHARE`; adding a contract method is not an ownership change (no ADR)             | `goal-references.ts`, pattern 08, module map `focus` → `goals` |
| R5  | Lock order                                           | `WeekLock.assertOpen` for the week first, then Projects and Goals, then the `focus` rows                                                                                                                                                                                           | ADR-014 lock order, pattern 01, D-06-01                        |
| R6  | Where does "the server time" of a version come from? | The `Clock` port, provided by `focus` as `weeks`/`identity` do (`goal_transitions.occurred_at` precedent)                                                                                                                                                                          | ADR-006 "Now", `schema.prisma` GoalTransition                  |
| R7  | New tables                                           | `id uuid` `uuidv7()`; `workspace_id` + composite FK to the parent inside `focus`; `week_start` `date` read/written only in raw SQL; a `<table>_bump_workspace_revision` trigger per table (catalog int test); snake_case `@@map`                                                   | ADR-005, ADR-011, pattern 06                                   |
| R8  | FK to a Goal                                         | Possible as `(goal_id, workspace_id)` → `goals(id, workspace_id)` (unique exists); `ON DELETE RESTRICT`                                                                                                                                                                            | `schema.prisma` Goal `@@unique([id, workspaceId])`, pattern 06 |
| R9  | Two first confirms at once                           | A unique `(workspace_id, week_start)` on the plan decides; the week `FOR SHARE` lock does not serialize them. Raw-SQL unique violation is `P2010`                                                                                                                                  | ADR-012 Uniqueness, pattern 06                                 |
| R10 | Mirrored rules                                       | `plannedAttention` 1–100 integer, 1–5 Goals, no duplicate, total ≤ 100 are mirrored by Zod (§4.1 inline errors) → shared set in `packages/shared/src/validation-vectors/`, rule IDs in a comment; transport cases (string, `null`, absent) tested beside the DTO, as `progress.ts` | ADR-004, pattern 03                                            |
| R11 | Week path or query value                             | Must be a Monday validated by `IsCalendarDate` + `IsMonday`; no Workspace ID in the request                                                                                                                                                                                        | epic §3 Week identification, ADR-011                           |
| R12 | Cross-Workspace test                                 | An int or e2e test confirms with another Workspace's Goal and expects `403`, nothing stored                                                                                                                                                                                        | ADR-011 Tests                                                  |
| R13 | Module map / patterns update                         | At acceptance (promote note), not by this story's stages                                                                                                                                                                                                                           | module map header, api-patterns "Adding"                       |

## Questions for the human

### Q1 [concurrency] — blocking

- **Question:** How does the first confirm detect "already confirmed" (AC-4)? (a) The body carries
  `version: 0` (ADR-012 One name: `0` when none exists) and an existing plan is stale; (b) the
  create takes no `version`; the unique `(workspace_id, week_start)` decides and its violation, or
  an existing plan found first, is `409 stale_write`.
- **Why it matters:** ADR-012 Write says a write carries an integer ≥ 1, One name says `0` for no
  plan; the choice fixes the request DTO that US-06-07-api extends and the web mirrors.
- **Recommended:** (a), as one request shape for confirm and save: `version` `@IsInt @Min(0)`
  here (`0` only), and the unique index still decides a race (R9) → `409 stale_write` per
  epic §8 Week contract and ADR-016 §1. The plan's `version` = its latest version number.

### Q2 [scope]

- **Question:** The story leaves the refusals for a past, finalized or out-of-range week and for an
  ineligible Goal to US-06-04-api. Does this story already call `PlanningRange` and refuse outside
  it, or only take the `assertOpen` lock and let US-06-04-api add every refusal and its code?
- **Why it matters:** Without a check, between the two stories a past-week plan could be stored
  (BR-020 "no retrospective Original Plan"), and `WeekFinalizedError` or a Goal error would be an
  unmapped `500`. D-06-08 says every plan write checks the range in `focus`.
- **Recommended:** Keep the split of D-06-01: this story takes the lock and runs the Goals through
  the contract with no lifecycle refusal; US-06-04-api adds the range, finalized and eligibility
  refusals and their codes. The epic merges into `dev` only as a whole, so the gap never ships.

### Q3 [validation] — blocking

- **Question:** Are a duplicate Goal and a total above 100 `400 validation_failed` with
  `fieldErrors` (e.g. `goals: ['array_unique']`, `goals: ['total_max_100']`), or `422`?
- **Why it matters:** ADR-008 keeps `422` for a business rule refusing a valid request; AC-2 says
  "naming what is wrong"; the web mirrors these rules through the vectors.
- **Recommended:** `400 validation_failed` from the DTO: `goals` `array_min_size` /
  `array_max_size` / `array_unique` (by `goalId`) / a custom total code;
  `goals.<i>.plannedAttention` `is_int`, `min`, `max`; `goals.<i>.goalId` `is_uuid`. Exact codes
  are set by the spec.

### Q4 [authz]

- **Question:** With several unknown or foreign Goals in one request, which answer wins?
- **Why it matters:** ADR-011 defines `404`/`403` for one reference; a list needs an order for a
  deterministic test.
- **Recommended:** Resolve in request order before any Project or Goal lock; the first unknown →
  `404 goal_not_found`, the first foreign → `403 forbidden`, whichever comes first.

### Q5 [concurrency]

- **Question:** In what order are N Projects and Goals locked?
- **Why it matters:** Two concurrent writes (a plan and an Archive) over the same Goals must not
  deadlock (ADR-014 lock order, pattern 08 parent-then-child).
- **Recommended:** After the week lock, the distinct Projects in ascending ID, then the Goals in
  ascending ID, all `FOR SHARE`.

### Q6 [response]

- **Question:** What does the confirm return?
- **Why it matters:** US-06-03-api owns the plan read; the web needs the new `version` for the next
  save (ADR-012 Read).
- **Recommended:** `201` with the plan as US-06-03-api will read it: `weekStart`, `version` (1),
  `originalVersion` 1, `confirmedAt` (ISO UTC), Goals in plan order with `goalId` and
  `plannedAttention`, `totalPlannedAttention`, `unallocated`, `needsReview`; US-06-03-api reuses
  the DTO.

### Q7 [data]

- **Question:** Where does the plan's order live (D41), given the order is not part of a version?
- **Why it matters:** US-06-07-api saves an order alone without a version, and History lists every
  snapshot in the current order (README), including a Goal that a later version dropped.
- **Recommended:** A plan-level row per Goal ever in the plan with `position`, separate from the
  version rows `(version_id, goal_id, planned_attention)`; a Goal dropped later keeps its position
  after the current members. US-06-10-api settles how History shows it.

## Needs an ADR

None. A new `goals` contract method (R4) stays within module ownership.

## Drift

None. The `version` tension inside ADR-012 (Write ≥ 1, One name `0` for no plan) is Q1.
