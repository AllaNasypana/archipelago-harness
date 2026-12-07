---
artifact_type: context
story: US-03-08-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-03T21:06:15Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-03/US-03-08-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/api/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/api-patterns.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: a9dd6f552ed6 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 876a4643c716 }
  - { path: apps/api/docs/patterns/06-persistence-logging.md, commit: b3a60a5069d8 }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: 69b342d1171d }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: 8ec7c99ebc6d }
  - { path: docs/architecture/module-map.md, commit: df58c4f11dba }
---

# US-03-08-api — Context

## Story in one line

Two payload-free Goal state transitions in the `goals` module: Complete (an Active, non-archived
Goal at exactly 100% in an Active Project becomes Completed) and Reopen (a Completed, non-archived
Goal in an Active Project becomes Active, progress kept). Each real change increments `version`
and adds one row to the Goal lifecycle history that US-03-07-api started. A repeat on a Goal that
is already in the target state is `200` with no effect. Every other forbidden state is a `409`.

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-010

> - **Rule:** Status (Active/Completed) and Archived are independent. **Mark as Completed** only for an Active, non-archived Goal at 100% with confirmation; reaching 100% never completes automatically. Completed locks progress and blocks new Contributions until **Reopen**, which keeps progress and creates no Progress Event. Completed Goals may still have metadata edited.

#### BR-011

> - **Rule:** A Goal under an archived Project cannot be edited, completed, reopened, restored, progressed or receive Contributions. If both are archived: Restore Project, then Restore Goal.

#### BR-014 (why the history matters)

> - **Rule:** Current Goal Active (not Completed, not Archived) and current Project Active; target week unfinalized; for dates on/after Goal creation the Goal must have been Active and not archived during part of that date; for dates before Goal creation the historical check is waived (approved exception).

#### FR-019

> - **Acceptance criteria:** Mark as Completed visible only at 100% for an eligible Active Goal and requires confirmation; Reopen keeps progress and creates no event.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### NFR-003

> - **Requirement:** Name uniqueness, progress updates, plan versions, reflection drafts and finalization are safe under concurrent requests; stale writes are rejected, never silently overwritten; finalized history cannot be modified by a race.

#### NFR-003 (cont., D30)

> - **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.

### docs/epics/EPIC-03_Goals_Management.md

#### §2.2 item 3

> 3. Progress reaching 100% does **not** automatically set status to `Completed`.

#### §2.2 item 5

> 5. A separate **Mark as Completed** action is available only for an eligible Active Goal at 100%; it opens a confirmation dialog.

#### §2.2 item 6

> 6. Confirming completion changes status to `Completed` and preserves progress and history.

#### §2.2 item 7

> 7. A Completed Goal's progress is locked. The user must **Reopen Goal** before updating progress.

#### §2.2 item 8

> 8. Reopen changes status to `Active` without resetting progress, including when progress is 100%.

#### §2.4 archived parent

> - An archived parent Project prevents editing Goal metadata, adding Contributions, updating progress, completing, reopening or restoring the Goal while the parent remains archived. The child's own status and archive flag are unchanged.

#### GF-05 steps 4–5

> 4. Confirm changes status to Completed; progress and history are preserved.
> 5. Completed Goal blocks new Contributions and progress updates until Reopen.

#### GF-06 step 3

> 3. Status changes to Active, progress stays unchanged (including 100%).

#### GOAL-AC-22

> - **GOAL-AC-22:** Progress reaching 100% does not automatically complete the Goal.

#### GOAL-AC-23

> - **GOAL-AC-23:** Mark as Completed is available only to an eligible Active Goal at 100% and requires confirmation.

#### GOAL-AC-25

> - **GOAL-AC-25:** Completed Goals block progress changes and new Contributions until Reopen.

#### GOAL-AC-26

> - **GOAL-AC-26:** Reopen changes Completed to Active without resetting progress or deleting history.

#### GOAL-AC-36

> - **GOAL-AC-36:** Archive, Restore, Complete and Reopen do not rewrite finalized Contributions, Progress Events, weekly plan versions or Reflections.

#### GOAL-AC-39

> - **GOAL-AC-39:** Every read and mutation is authorized for the correct Workspace; cross-Workspace access is rejected.

#### GOAL-AC-40

> - **GOAL-AC-40:** Backend rejects mutations prohibited by Goal or parent Project state even if a client bypasses UI restrictions.

#### GOAL-AC-41

> - **GOAL-AC-41:** Duplicate submissions and concurrent name collisions do not create duplicate Goals.

#### §7 NestJS

> - **NestJS:** sole authority for business rules, lifecycle transitions, validation and authorization.

#### §7 Goal lifecycle history

> - **Goal lifecycle history (contract for EPIC-04):** Contribution eligibility needs to know whether a Goal was Active and not Archived during part of a past date (BRD BR-014, EPIC-04 §3). The Goals module therefore keeps the time of every Complete, Reopen, Archive and Restore transition and answers that question through its `contracts/`; other modules never read Goal tables. Recording starts with the first transition story of this epic, so no history is missing when EPIC-04 arrives. The storage design is an engineering choice.

### docs/adr/ADR-008-api-error-format.md

#### Decision — body

> No `message`, no translated text, no stack trace, no internal detail. The HTTP status keeps its
> meaning.

#### Decision — status to code

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for
>   authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`,
>   `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a
>   business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — single resource by ID

> - **A single resource by ID** is loaded by ID, then checked:
>   1. no row → `404 <resource>_not_found`;
>   2. a row of another Workspace → `403 forbidden`, with no detail about the resource;
>   3. otherwise the use case continues.
>   The check is one shared application helper used by every module's use cases, so the order and
>   the codes cannot differ between modules. A write uses the same load-then-check inside its
>   transaction before it changes anything.

#### Decision — logging

> - **Logging.** A `403` from this rule is logged once at `warn` with `userId` and the resource
>   type and ID (ADR-007); it is a signal of a bug or of probing.

#### Decision — tests

> - **Tests.** Every module has an integration or e2e test that reads and mutates each of its
>   resources as a user of another Workspace and expects `403`, and lists them and expects an empty
>   result.

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — column

> - **Column.** A resource the user edits and that an epic protects against stale writes has
>   `version integer NOT NULL DEFAULT 1`. In MVP: Project, Goal, the Weekly Plan of a week, the
>   Reflection draft of a week. A Goal has one `version` for its metadata, status, archive flag and
>   progress.

#### Decision — state transitions without a payload

> - **State transitions without a payload** (archive, restore, complete, reopen) do not take
>   `version`. Their conditional write checks the state they start from (`WHERE … AND archived_at IS
>   NULL`) and increments `version`. A transition whose target state is already reached is a
>   success with the current resource and no change; one that is not allowed from the current state
>   is a `409` with the resource's own code, named in that story's spec (ADR-016 §4; amended
>   2026-11-25).

### docs/adr/ADR-016-idempotent-mutations.md

#### §4 State transitions — the target state

> - A transition whose target state is already reached is a **success**: `200` with the current
>   resource, no change, no `version` increment, no outbox event or other side effect. This holds
>   for Archive, Restore, Complete, Reopen and **Finalize** (EPIC-08 D23, WR-AC-30).
> - A transition that is not allowed from the current state (Complete an archived Goal, a mutation
>   in a finalized week) stays a `409` with the resource's own code.
> - The adapter still writes conditionally (`WHERE … AND archived_at IS NULL`); zero rows leads to a
>   re-read that decides between the two cases above.

#### §6 No automatic retry

> - Neither the BFF nor a mutation hook repeats a mutation on its own. Queries (`GET`) are not
>   affected.

### docs/stories/epic-03/decisions.md

#### D-03-05

> - **Decision:** EPIC-03 delivers the Goal's own record and its lifecycle history, and tests that
>   Create, Edit, Archive, Restore, Complete and Reopen change only them. The rest is delivered and
>   tested by the epics that own that data, once it exists:
>   - Contributions blocked for a Completed or Archived Goal and for a Goal of an Archived Project
>     (GOAL-AC-25, 29, BR-014) → EPIC-04; the Goal lifecycle history starts recording with
>     US-03-07-api (Archive, Restore) and US-03-08-api (Complete, Reopen); the contract method that
>     answers "was the Goal Active and not archived during part of this date" is added by the
>     EPIC-04 story that needs it (epic §7).
>   - Progress updates blocked for a Completed or Archived Goal, 100% never completing, Reopen
>     creating no Progress Event (GOAL-AC-22, 25, 26, 29) → EPIC-05.

#### D-03-14

> - **Decision:** The `projects` contract method that `goals` uses to resolve the parent Project
>   reads the Project row `FOR SHARE` inside the caller's Unit of Work. A concurrent Archive
>   Project then either waits for the Goal to commit, or the create waits for the archive and
>   answers `409 project_archived`; a Goal is never committed under a Project archived before it
>   (BR-009, GOAL-AC-40, NFR-003). An integration test proves the order. Whether the later Goal
>   mutations that depend on the Project's state (BR-011) use the same locking read is asked at
>   their own CLARIFICATION.

#### D-03-15

> - **Decision:** A Goal in an API response is `{ id, projectId, name (stored form), description:
> string | null, priority: "P1"|"P2"|"P3", status: "active"|"completed", archived: boolean,
> progress: integer 0–100, deadline: "YYYY-MM-DD" | null, version, createdAt }`. `status` and
>   `archived` are separate fields (epic §2.1); `name_key` is never returned; the shape carries no
>   Project name or Project state, and a read story adds what its screen needs. Create answers
>   `201` with it and no `Location` header (D-02-10 precedent).

#### D-03-17

> - **Decision:** The Goal details shape is the D-03-15 shape unchanged (`projectId` kept) plus
>   `project: { id, name (stored form), archived: boolean }`, read through the `projects` contract.
>   `GET /goals/:id` and every later single-Goal endpoint (Edit, Archive, Restore, Complete,
>   Reopen) return it; Create keeps the base D-03-15 shape as delivered by US-03-01-api. Amends
>   D-03-15's "a read story adds what its screen needs".

#### D-03-25

> - **Decision:** A Goal mutation that BR-011 forbids under an archived Project (Edit, Complete,
>   Reopen, Restore Goal) and that several refusals apply to answers, in this order:
>   `409 project_archived` → the Goal's own state code (`409 goal_archived` for Edit) →
>   `409 stale_write`. Both archived codes are answered whatever the `version` (D-02-17 precedent).
>   The Project's code comes first because recovery is "Restore Project, then Restore Goal" (BR-011).

#### D-03-27

> - **Decision:** A Goal transition whose target state is already reached answers `200` with the
>   current Goal and no effect (no change, no `version` increment, no history entry) even when its
>   Project is archived: Archive of an archived Goal, Restore of a non-archived Goal, and likewise
>   Complete of a Completed and Reopen of an Active Goal. The D-03-25 order (`project_archived`
>   first) applies only to a transition that would change the Goal (NFR-003 D30, ADR-016 §4; BRD
>   wins over an epic decision).

## Existing code

| What | Where | Use |
| --- | --- | --- |
| `ArchiveGoal`, `RestoreGoal` | `apps/api/src/modules/goals/application/{archive,restore}-goal.ts` | Template: load-then-check, target-state repeat as a plain read with no lock, `lockOfChild` then conditional write, `changed ?? findById` re-read, `summaryOf` for the details shape |
| `UpdateGoal` | `apps/api/src/modules/goals/application/update-goal.ts` | D-03-25 refusal order as delivered (`project_archived` → `goal_archived` → stale) |
| `GoalRepository` port | `apps/api/src/modules/goals/application/goal-repository.ts` | `archive`/`restore(id, at, tx): Promise<GoalView \| null>`; `findById`; `GoalView`, `GoalDetailsView` |
| `PrismaGoalRepository.transition` | `apps/api/src/modules/goals/infrastructure/prisma-goal-repository.ts` | Raw `UPDATE … WHERE <start state> RETURNING`, then `INSERT INTO app.goal_transitions` only when a row came back; typed `'archived' \| 'restored'` today, so extend it |
| `goal_transition_kind` enum | `prisma/schema.prisma`, migration `20261203210000_add_goal_transitions` | Already has `completed`, `reopened`. No enum migration needed |
| `goals_progress_check` | migration `20261202215027_add_goals` | `CHECK (progress BETWEEN 0 AND 100)`, `progress SMALLINT NOT NULL DEFAULT 0` |
| Domain errors | `apps/api/src/modules/goals/domain/errors.ts` | `GoalProjectArchivedError`, `GoalArchivedError` reuse. The below-100 refusal needs a new error class |
| `GoalsController` | `apps/api/src/modules/goals/presentation/goals.controller.ts` | `POST :id/archive` / `:id/restore` with `@HttpCode(200)`, `GoalIdParamDto`, `GoalDetailsResponseDto.from`, the 404/403/409 mapping and the OpenAPI decorators to mirror |
| `ProjectReferences.lockOfChild`, `summaryOf` | `apps/api/src/modules/projects/contracts/` | Lock `FOR SHARE` plus `assertWorkspaceResource` for a real change; non-locking summary for the response (module map) |
| `CallerWorkspace`, `assertWorkspaceResource` | `apps/api/src/modules/workspaces/contracts/` | Workspace resolution and `404`/`403` with the `warn` log (pattern 08) |
| `Clock` | `apps/api/src/common/clock.ts` | The transition time (`occurred_at`), as Archive does |
| Unit test kit | `apps/api/test/support/goal-transition-unit.ts` (`describeGoalTransition`, `Kind = 'archive' \| 'restore'`) | Shared use-case tests of US-03-07-api. Extend or mirror it |
| e2e kit | `apps/api/test/support/goal-transition-e2e.ts` (`signedInCaller`, `postGoalAction`, `seedGoal`, `snapshotOf`), `test/goals-{archive,restore}.e2e-spec.ts` | HTTP contract tests. `snapshotOf` proves "nothing changes" |
| Fixtures | `apps/api/test/support/goal-fixtures.ts` (`insertGoal({ progress?, status? … })`, `goalTransitionsOf`) | Seed a Goal at `progress: 100` (no endpoint sets progress in this epic). Read history rows |
| Race tests | `application/archive-goal.archive-race.int-spec.ts`, `archive-goal.race.int-spec.ts` | Model for Complete/Reopen against a concurrent Archive Project, and for two concurrent transitions |

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Route and body? | `POST /goals/:id/complete` and `POST /goals/:id/reopen`, `@HttpCode(200)`, no body, no `version` | pattern 01 (payload-free transition), ADR-012 |
| R2 | Response? | D-03-17 details shape (`GoalDetailsResponseDto`), project via `summaryOf` | D-03-17, module map |
| R3 | Does a real change lock the Project? | Yes: `lockOfChild` (`FOR SHARE`) before the write. A target-state repeat takes no lock and makes no write. This settles D-03-14's "asked at their own CLARIFICATION" for this story, as it was for Edit, Archive and Restore | pattern 01 (D-03-27 line), pattern 08, D-03-27 |
| R4 | Conditional write guard? | The full start state. Complete: `status = 'active' AND archived_at IS NULL AND progress = 100`. Reopen: `status = 'completed' AND archived_at IS NULL`. Both set `version + 1`. With 0 rows the use case re-reads in the same `tx`: target state reached → `200` current Goal; otherwise the own `409` code. No retry | pattern 01, ADR-016 §4 |
| R5 | Refusal order under an archived Project? | `project_archived` first, then the Goal's own code, only for a transition that would change the Goal. A target-state repeat is `200` even under an archived Project | D-03-25, D-03-27 |
| R6 | Code for an archived Goal? | `goal_archived` (`GoalArchivedError`, already mapped for Edit) | D-03-25, `errors.ts` |
| R7 | `409` or `422` for a forbidden transition? | `409` with the resource's own code. ADR-012 and ADR-016 §4 are specific to transitions and override ADR-008's general `422` line | ADR-012, ADR-016 §4, story AC-2 |
| R8 | History storage? | `app.goal_transitions` rows of kind `completed` / `reopened` with `occurred_at` from `Clock`, inserted in the same `tx` only when the update hit a row. No new table and no enum migration | epic §7, D-03-05, migration `20261203210000` |
| R9 | Does the api take a confirmation flag? | No. "With confirmation" (BR-010, FR-019, GOAL-AC-23) is the web dialog, as for Archive Goal | US-03-07-api delivered endpoint, epic §2.2 item 5 |
| R10 | Is progress touched, or a Progress Event created? | No. Both transitions keep `progress`. Progress Events do not exist yet, and "Reopen creates no Progress Event" plus GOAL-AC-22/25 are proven in EPIC-05 | BR-010, D-03-05 |
| R11 | Can a Completed Goal still be edited? | Yes, already delivered by US-03-06-api. This story does not change it | BR-010, `update-goal.ts` |
| R12 | Is GOAL-AC-36 tested here? | Only as "nothing but the Goal and its history changes" (AC-5). Finalized data of EPIC-04, 05, 06 and 08 is tested by those epics | D-03-05 |
| R13 | Cross-Workspace and unknown ID? | `403 forbidden` with one `warn`, `404 goal_not_found`, `401` from `SessionGuard`. Covered by an int or e2e test per ADR-011 | ADR-011, pattern 08 |
| R14 | Test data at 100%? | `insertGoal({ progress: 100, status })` from `goal-fixtures.ts`. The CHECK constraint allows 0–100 | story Notes, `goal-fixtures.ts` |

Note: story AC-2 cites GOAL-AC-22, but the binding "only at 100%" rule is GOAL-AC-23 and BR-010.
GOAL-AC-22 (no auto-complete) is proven in EPIC-05 (D-03-05). Precedence settles this, so it is
not listed under Drift.

## Questions for the human

### Q1 [rules] — blocking

- **Question:** What does the api answer when an **archived** Goal is already in the target
  state: Complete on an archived Completed Goal, or Reopen on an archived Active Goal? Story AC-2
  and AC-4 say "an archived Goal → `409`". NFR-003 (D30) and ADR-016 §4 say that repeating
  Complete or Reopen on an item already in that state succeeds without effect. D-03-27 already
  put the target-state rule above `project_archived`, but it does not name the Goal's own archive
  flag.
- **Why it matters:** It decides the order of the use case's checks (target state first, or
  archived first), the AC-2 and AC-4 test rows, and what the web shows on a repeat after an
  unclear failure.
- **Recommended:** `200` with the current Goal and no effect, the same as D-03-27. The BRD
  (NFR-003 D30) outranks the story wording, and Archive and Restore already behave this way.
  AC-2 and AC-4 then read "an archived Goal that is **not** already in the target state → `409
  goal_archived`". Record the answer as an extension of D-03-27.

### Q2 [errors] — non-blocking

- **Question:** When several own-state refusals apply to Complete, which code wins? An example is
  an archived Active Goal below 100%. D-03-25 fixes only `project_archived` first and
  `stale_write` last.
- **Why it matters:** It decides which code the spec and the tests expect for the combined case.
- **Recommended:** `project_archived`, then `goal_archived`, then the below-100 code. Restoring
  comes before any other recovery, and this is the same order as Edit (`goal_archived` before
  stale). The name of the below-100 code is set at SPECIFICATION (story Notes).

## Needs an ADR

None.

## Drift

None.
