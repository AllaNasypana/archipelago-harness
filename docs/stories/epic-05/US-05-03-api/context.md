---
artifact_type: context
story: US-05-03-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-12T13:59:44Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-05/US-05-03-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/api/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/api-patterns.md, commit: af8c74a8eb06 }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: fac46a91d257 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 39424207d8a8 }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: 029257e94af5 }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: 5cbca0676551 }
  - { path: docs/architecture/module-map.md, commit: af8c74a8eb06 }
---

# US-05-03-api — Context

## Story in one line

`PATCH /api/v1/goals/:id/progress` (US-05-02-api) refuses with `409` a Goal that is Completed or
Archived, a Goal whose Project is Archived, and a save whose server-timestamp week is finalized
(defensive, C14), in one fixed order and safely against a concurrent Archive/Complete, using the
week and Project locks the write already takes.

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-026

> - **Acceptance criteria:** Dialog with synced slider + integer input (0–100) and optional note; unchanged value cannot be saved; save atomically updates progress and appends one event; stale save rejected with "Reload Current Progress".

#### BR-009

> - **Rule:** Active ⇄ Archived; no Delete. Archived Project is read-only; blocks new Goals, new/edited/deleted Contributions and Progress updates for its Goals; does not change Goal status/flags or Weekly Focus; restore is immediate and does not restore archived Goals.

#### BR-010

> - **Rule:** Status (Active/Completed) and Archived are independent. **Mark as Completed** only for an Active, non-archived Goal at 100% with confirmation; reaching 100% never completes automatically. Completed locks progress and blocks new Contributions until **Reopen**, which keeps progress and creates no Progress Event. Completed Goals may still have metadata edited.

#### BR-011

> - **Rule:** A Goal under an archived Project cannot be edited, completed, reopened, restored, progressed or receive Contributions. If both are archived: Restore Project, then Restore Goal.

#### BR-016

> - **Rule:** Absolute integer 0–100; may increase or decrease without confirmation; unchanged value cannot be saved; independent of Contributions in both directions.

#### BR-017

> - **Rule:** Exactly one immutable event per successful change with previous %, new %, server timestamp, optional note ≤500. Events cannot be edited, deleted or backdated (no Effective Date); Contributions never create events; corrections append a new event. Event week = week containing its server timestamp.

#### BR-029

> - **Rule:** Manual, confirmed, atomic, idempotent, irreversible. Locks the week's Contributions, Progress Events, Original/Current plan versions and Reflection answers.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### NFR-003

> - **Requirement:** Name uniqueness, progress updates, plan versions, reflection drafts and finalization are safe under concurrent requests; stale writes are rejected, never silently overwritten; finalized history cannot be modified by a race.

#### NFR-003 (cont., D30)

> - **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.

#### C14

> - **Resolution:** S8 wins; rule 4 is unreachable and should be reworded as a defensive server check.

### docs/epics/EPIC-05_Progress_Tracking.md

#### §2.1 rule 7

> 7. A Completed Goal's progress is locked until **Reopen Goal**. Reopening preserves the current percentage and does not create a Progress Event.

#### §2.1 rule 8

> 8. Archived Goals and Goals whose parent Project is archived are read-only for progress changes. Restore the relevant entity first; if both are archived, restore the Project before the Goal.

#### §2.3 rule 1

> 1. Each Progress Event belongs to the week containing its actual server timestamp, interpreted using the timezone fixed for that week.

#### §2.3 rule 3

> 3. Finalization of a previous week does not prevent a new update in the **current open week**.

#### §2.3 rule 4

> 4. The current week can never be finalized (EPIC-08 D01); as a defensive measure the backend still rejects any Event whose server-timestamp week is finalized (C14).

#### §3.3 backend authority

> - The backend is authoritative for concurrency and Goal lifecycle eligibility.

#### PRG-AC-24

> - **PRG-AC-24:** Completed Goal cannot update Progress until Reopen.

#### PRG-AC-26

> - **PRG-AC-26:** Archived Goal blocks Progress Updates.

#### PRG-AC-27

> - **PRG-AC-27:** Archived Project blocks Progress Updates for its Goals.

#### PRG-AC-28

> - **PRG-AC-28:** Restore re-enables updates only when Goal and Project are eligible.

#### PRG-AC-31

> - **PRG-AC-31:** A new update is allowed in an open current week even when previous weeks are finalized.

#### PRG-AC-39

> - **PRG-AC-39:** Backend enforces Workspace authorization and Goal lifecycle restrictions.

#### PRG-AC-40

> - **PRG-AC-40:** Failed transactions do not leave orphan Events or inconsistent Goal Progress.

#### §8 approved constraint — authority

> - NestJS is authoritative for progress validation, authorization, lifecycle restrictions, event timestamps, weekly-finalization checks and concurrency.

#### §8 approved constraint — stale writes

> - Reject stale writes rather than silently overwriting a concurrent update.

#### §8 recommendation — week check

> - Take the Event timestamp from the server inside the transaction that also checks that its week is open.

#### §9 QA — Completed

> - [ ] Completed Goal blocks updates; Reopen preserves progress without Event.

#### §9 QA — Archived

> - [ ] Archived Goal and archived Project block updates; correct Restore action appears.

#### §9 QA — previous finalized week

> - [ ] Previous finalized week does not block current open-week update.

#### §9 QA — defensive week check

> - [ ] Backend defensively rejects an Event whose timestamp week is finalized (not reachable through normal UI, since the current week cannot be finalized).

#### §10 item 4

> 4. Server error codes and user-facing wording for lifecycle/finalization/conflict cases (format: ADR-008).

#### §10 item 6

> 6. Indexing and transaction/isolation strategy for high-concurrency writes and weekly finalization.

### docs/epics/EPIC-03_Goals_Management.md

#### §2.2 rule 7

> 7. A Completed Goal's progress is locked. The user must **Reopen Goal** before updating progress.

#### §2.3 rule 3

> 3. Archived Goals are read-only: no metadata edits, new Contributions, or progress updates.

#### §2.4 archived parent

> - An archived parent Project prevents editing Goal metadata, adding Contributions, updating progress, completing, reopening, archiving or restoring the Goal while the parent remains archived (archiving: owner decision D-03-07, `409 project_archived`). The child's own status and archive flag are unchanged.

#### GOAL-AC-25

> - **GOAL-AC-25:** Completed Goals block progress changes and new Contributions until Reopen.

#### GOAL-AC-29

> - **GOAL-AC-29:** Archived Goals are read-only and block metadata edits, Contributions and progress updates.

### docs/epics/EPIC-02_Projects_Management.md

#### §3 operation matrix row

> | Change Goal Progress | Subject to Goal rules | Blocked |

#### PRJ-AC-026

> - **PRJ-AC-026:** While archived, the Project cannot accept new Goals, new Contributions or Goal Progress updates.

#### PRJ-AC-037

> - **PRJ-AC-037:** The backend enforces Archived restrictions regardless of UI state.

#### §13 item 7

> 7. Specific handling of archive operations racing with in-flight Contribution/Progress requests.

### docs/adr/ADR-008-api-error-format.md

#### Decision — status to code

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`, `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — single resource by ID

> - **A single resource by ID** is loaded by ID, then checked:
> 1. no row → `404 <resource>_not_found`;
> 2. a row of another Workspace → `403 forbidden`, with no detail about the resource;
> 3. otherwise the use case continues.

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — Refusal

> - **Refusal.** A stale write is `409 stale_write` in the ADR-008 format, with no `fieldErrors` and no copy of the current state. The client reads the resource again and shows the conflict.

#### Decision — State transitions

> - **State transitions without a payload** (archive, restore, complete, reopen) do not take `version`. Their conditional write checks the state they start from (`WHERE … AND archived_at IS NULL`) and increments `version`. A transition whose target state is already reached is a success with the current resource and no change; one that is not allowed from the current state is a `409` with the resource's own code, named in that story's spec (ADR-016 §4; amended 2026-11-25).

### docs/adr/ADR-014-weeks-module.md

#### Decision — assert open

> - A mutation of week-owned data calls "assert open" for every week it touches (both weeks of a cross-week Contribution edit) before changing anything. The call ensures the row exists and takes a shared row lock on it; a finalized week raises the module's error, which the caller maps to its own `409` code (EPIC-04 "Week finalized").

#### Decision — finalization lock

> - Finalization takes an exclusive lock on the same row, so it waits for running mutations and later mutations see the finalized state. Neither side can slip between check and write.

#### Decision — lock order

> - Lock order, to avoid deadlocks: week rows first, in ascending `week_start`, then the module's own rows. This extends api-patterns §1.

### docs/adr/ADR-016-idempotent-mutations.md

#### §1 Edits

> A repeated edit is handled by ADR-012. If the first attempt was applied, the repeat is `409 stale_write`; the client re-reads the resource and sees the change. Nothing is applied twice.

#### §4 not allowed from the current state

> - A transition that is not allowed from the current state (Complete an archived Goal, a mutation in a finalized week) stays a `409` with the resource's own code.

#### Consequences — Progress

> - A Progress update needs no key: it carries the Goal's `version`, and an unchanged value cannot be saved (BR-016).

### docs/stories/epic-05/decisions.md

#### D-05-01 item 3

> 3. The refusals — Completed, Archived Goal, Archived Project, a finalized week (C14), their order and the archive race of EPIC-02 §13.7 (D-02-02) — are their own story, risk `normal` (US-05-03-api), on the locks the write already takes.

#### D-05-03

> Nothing can finalize a week before EPIC-08 and nothing changes the profile timezone before EPIC-09. PRG-AC-30, PRG-AC-31, the defensive refusal of C14 (§2.3.4) and the Finalized marker are proven with a week whose `finalized_at` is set by the test or a seed;

#### D-05-09

> Test cleanup gets past it only in test support, never in `apps/api/src`; the mechanism is chosen at that story's SPECIFICATION.

#### D-05-11

> No test cleanup truncates the table; it removes only its own Workspaces' Events.

### docs/stories/epic-02/decisions.md

#### D-02-02

> Epic §13.7 (archive racing an in-flight Contribution/Progress request) is settled in the EPIC-04 and EPIC-05 specifications.

#### D-02-17

> - **Decision:** An edit of an Archived Project is `409 project_archived` in the ADR-008 format, with no `fieldErrors` and no copy of the current state. The conditional write is `UPDATE … WHERE id = $1 AND version = $2 AND archived_at IS NULL`; when it changes zero rows, the use case re-reads the Project in the same Unit of Work: Archived → `project_archived` whatever the `version` (it wins over `stale_write`), otherwise `409 stale_write`.

### docs/stories/epic-03/decisions.md

#### D-03-05 progress bullet

> - Progress updates blocked for a Completed or Archived Goal, 100% never completing, Reopen creating no Progress Event (GOAL-AC-22, 25, 26, 29) → EPIC-05.

#### D-03-25

> - **Decision:** A Goal mutation that BR-011 forbids under an archived Project (Edit, Complete, Reopen, Restore Goal) and that several refusals apply to answers, in this order: `409 project_archived` → the Goal's own state code (`409 goal_archived` for Edit) → `409 stale_write`. Both archived codes are answered whatever the `version` (D-02-17 precedent). The Project's code comes first because recovery is "Restore Project, then Restore Goal" (BR-011).

### docs/stories/epic-04/decisions.md

#### D-04-30 (precedent: order with a week)

> - **Decision:** Edit Contribution answers its refusals in this order: `400 validation_failed` → `404 contribution_not_found` / `403 forbidden` (the Contribution is loaded by ID and checked first, ADR-011; nothing is locked yet, so a foreign Contribution's week is never revealed) → `422 date_in_future` (the new date, before any week lock, D-04-23) → `409 week_finalized` (source or destination week) → the D-04-20 order (`409 project_archived` → `409 goal_archived` → `422 goal_not_active_on_date`) → `409 stale_write` last, from the conditional write (a blocking state wins over a stale version, as Update Goal).

## Existing code

| What | Where | Use |
| --- | --- | --- |
| Dependency contract (read whole, not quoted) | `docs/stories/epic-05/US-05-02-api/spec.md` | endpoint, DTO, `200`/`400`/`401`/`403`/`404`/`409 stale_write`/`422 goal_progress_unchanged`, step order; its Out of scope and Open points hand this story the refusals, the lifecycle guard on `setProgress` with a re-read, and the `WeekFinalizedError` mapping |
| `UpdateGoalProgress` | `apps/api/src/modules/goals/application/update-goal-progress.ts` | today: load → `assertWorkspaceResource` → `version` check (stale) → unchanged check → `clock.now()` → `weeksOfInstants` → `assertOpen` → `lockOfChild` (result ignored) → `setProgress` (`null` → stale, no re-read) → `appendProgressEvent` → `summaryOf`. This story inserts the refusals and the re-read |
| `GoalRepository.setProgress` | `goals/infrastructure/prisma-goal-repository.ts` | raw `UPDATE … WHERE id AND version = $v AND progress = $previousProgress RETURNING`. The code guards `progress` too; the US-05-02 spec text says `id` + `version` only. Lifecycle guard (`status`, `archived_at`) not present |
| Goal transitions | same file, `transition()` | Archive/Restore/Complete/Reopen: conditional `UPDATE … SET …, version = version + 1 WHERE id AND <start state>`; Complete's guard is `status = 'active' AND archived_at IS NULL AND progress = 100` |
| Domain errors | `goals/domain/errors.ts` | `GoalProjectArchivedError`, `GoalArchivedError`, `GoalCompletedError`, `GoalStaleWriteError`, `GoalProgressUnchangedError` exist; reuse, add none |
| `WeekFinalizedError` (`code = 'week_finalized'`, `weekStart`) | `weeks/contracts/index.ts`, raised by `WeekLock.assertOpen` | map to `409 week_finalized` in the progress route |
| Code mappings | `contributions/presentation/contributions.controller.ts` (`week_finalized`, `project_archived`, `goal_archived`, `goal_completed` → `409`); `goals/presentation/goals.controller.ts` (Update Goal: `project_archived`, `goal_archived`, `stale_write`) | the progress route maps only 404, 403, `stale_write`, 422 today; Swagger `409` description lists only `stale_write` |
| Refusal order precedents in code | `update-goal.ts` (Project archived → Goal archived → stale, re-read on `null`); `goal-references.ts` `lock()` (Project archived → Goal archived → Completed) | same shape |
| `ProjectReferences.lockOfChild` | `projects/contracts`, adapter `FOR SHARE` | returns `{ archived }`; blocks a concurrent Archive Project until commit (D-03-14) |
| Race tests | `goals/application/*.archive-race.int-spec.ts` (5 files), `test/support/goal-status-race.ts` (`seedStatusGoal`, `waitsForLock` via `pg_stat_activity`) | model for AC-4 |
| Week fixtures | `test/support/week-fixtures.ts`: `insertWeek(ws, weekStart, finalized)`, `finalizeWeek`, `weekRowsOf` | AC-3 seeding (D-05-03) |
| Progress fixtures | `test/support/goal-fixtures.ts`: `insertGoal` (status, archived, progress), `progressEventsOf(goalId)`; `test/support/project-fixtures.ts` | "nothing is written" assertions |
| Cleanup | `test/support/identity-fixtures.ts` `cleanIdentity` (disables the row trigger only around its own `DELETE … WHERE workspace_id = ANY(…)`, US-05-08-api) | the only cleanup; never `TRUNCATE` (D-05-11) |
| Existing e2e/int of the route | `test/goals-progress.e2e-spec.ts`, `update-goal-progress.spec.ts`, `update-goal-progress.int-spec.ts` | US-05-02 tests stay green; any order change must keep their expectations or the spec must say which change |

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Which codes? | Reuse existing: `409 project_archived`, `409 goal_archived`, `409 goal_completed`, `409 week_finalized`; no `fieldErrors`, no state copy | ADR-008, ADR-016 §4, contributions controller, D-02-17 |
| R2 | Lifecycle refusal vs `409 stale_write`? | The blocking state wins, whatever the `version`; on `setProgress` → `null` re-read in the same `tx` and decide | D-02-17, D-03-25, pattern 01 (conditional write) |
| R3 | Project vs Goal first? | `project_archived` first (recovery order) | BR-011, D-03-25, EPIC-05 §2.1 rule 8 |
| R4 | Goal both Archived and Completed? | `goal_archived` before `goal_completed`: Restore keeps Completed, and Reopen needs `archived_at IS NULL` | `goal-references.ts` order, `transition()` guards |
| R5 | "After Reopen / the Restores the same update succeeds" with the old `version`? | No: every transition increments `version`, so the retry carries the re-read `version` (old one → `stale_write`) | ADR-012 State transitions, `transition()` SQL, ADR-016 §1 |
| R6 | Does a refusal leave a week row, Goal change or Event? | No: `UnitOfWork.run` rolls back on the thrown error, including the `app.weeks` row `assertOpen` inserted | pattern 01, PRG-AC-40 |
| R7 | How do the AC-4 races serialize? | Archive Project: its Project-row `UPDATE` vs the update's `lockOfChild` `FOR SHARE`. Archive / Complete Goal: the Goal-row `UPDATE` lock vs `setProgress`; the loser's conditional write matches 0 rows → re-read → own code. No higher isolation level | pattern 01, D-03-14, ADR-014 lock order, EPIC-05 §10 item 6 |
| R8 | How is a finalized week produced? | Seeded by the test (`insertWeek(…, true)` / `finalizeWeek`) for the `FakeClock` instant's week; the previous-week case seeds only the week before | D-05-03, C14 |
| R9 | Test cleanup of Events? | `cleanIdentity` only; no `TRUNCATE`, no bypass in `apps/api/src` | D-05-09, D-05-11 |
| R10 | Contract changes? | Swagger `409` description of `updateGoalProgress` names the new codes; `openapi:generate` and committed client; no new endpoint, DTO or migration | pattern 07, AGENTS.md §3.11 |
| R11 | Logging? | No new log call; the `403` warn stays in the shared helper | ADR-007, ADR-011 |
| R12 | Web wording of the codes? | Not here: US-05-03-web | D-05-01 item 5 |

## Questions for the human

### Q1 [errors] — blocking

- **Question:** In which order does the progress route answer its refusals, and where do
  `409 week_finalized` and `422 goal_progress_unchanged` sit relative to the lifecycle codes and
  `409 stale_write`?
- **Why it matters:** fixes the step order of `UpdateGoalProgress`, which tests assert which code
  for a Goal in several states at once, and whether existing US-05-02 tests (stale before
  unchanged, checks before any lock) keep their meaning. US-05-02 checks stale and unchanged
  before the locks; R2 (lifecycle wins over stale) means at least the lifecycle checks must come
  before the stale check.
- **Options:**
  - **A (recommended):** `400` → `404`/`403` → `409 week_finalized` → `409 project_archived` →
    `409 goal_archived` → `409 goal_completed` → `409 stale_write` → `422 goal_progress_unchanged`.
    Follows the lock order (week row, then Project, ADR-014) and D-04-30, where `week_finalized`
    precedes the lifecycle codes; lifecycle beats stale (D-02-17, D-03-25); a locked Goal reports
    its lock rather than "unchanged". Stale and unchanged move after the locks; R6 keeps "no week
    row" true.
  - **B:** lifecycle pre-checked from unlocked reads (Goal row + `summaryOf`) before stale and
    unchanged, then locks; `week_finalized` after `422`. Keeps US-05-02's "checks before any lock"
    but differs from D-04-30 and needs a second check under the locks anyway.
  - **C:** keep stale and unchanged first (as built). Contradicts D-02-17 / D-03-25.

### Q2 [acceptance] — non-blocking

- **Question:** Story AC-4 says that if the update commits first "the other action follows". For
  Complete, which needs progress 100, a racing update always moves progress away from 100, so
  Complete is then refused with `409 goal_progress_below_100`.
- **Why it matters:** the int test's expected outcome for "update first, then Complete".
- **Recommended:** read "follows" as "runs against the committed state": Archive Project and
  Archive Goal succeed after the update; Complete is refused with `goal_progress_below_100`; never
  both half-applied (NFR-003, PRG-AC-40).

## Needs an ADR

None.

## Drift

None. (The `setProgress` `progress = previousProgress` guard is a code-vs-spec difference of
US-05-02-api, listed under Existing code, not a product drift.)
