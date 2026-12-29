---
artifact_type: specification
story: US-08-10-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-26T20:00:20Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-08/US-08-10-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-10-api/context.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-10-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-09-api/spec.md, version: 3 }
feedback:
  - { at: 2026-12-26T19:59:33Z, from: SPEC_REVIEW, key: changes_required }
risk: high
---

# US-08-10-api — Keep the review of a finalized week as it was

## Summary

Finalizing a week also stores the names and states of the Goals and Projects that the confirmed review
showed. The review of a finalized week is read with those kept values, so no later change of a Goal or
Project alters it. A pending week, the Dashboard and Weekly Focus stay live.

Terms: **the review** = the `200` body of `GET /reflections/weeks/{week}`, `reviewVersion` included.
**Kept values** = per Goal of the review: its name, completed, archived, and its Project's ID, name and
archived. **To finalize** = through `POST /reflections/weeks/{week}/finalize`, unless "by SQL" is said.

## Acceptance criteria

- **AC-1** Given a finalized week, when a Project of its Goals is edited, archived or restored, then the
  review and the answers read exactly as before, in every place the review shows a Goal.
  _(FR-041, WR-AC-53, WR-AC-34, PRD §16, EPIC-08 §11, D-08-06 item 3, PRJ-BR-020, PRJ-AC-028, PRJ-AC-034, PRJ-AC-041, BR-009, D-02-04, D-08-02)_
- **AC-2** Given a finalized week, when a Goal of it is edited, archived, restored, completed or
  reopened, or gets a new progress in the current week, then the review and the answers read exactly as
  before. _(FR-041, WR-AC-53, WR-AC-34, PRD §16, EPIC-08 §11, D-08-06 item 3, GOAL-AC-36, BR-010, §5.2, D-03-05, D-08-02)_
- **AC-3** Given a pending week, then its review shows the names and states of Goals and Projects as
  they are now, also after another week with the same Goals was finalized. _(D-08-02)_
- **AC-4** Given a week is reviewed, its answers saved and it is finalized, then no Goal, its progress,
  status or `version`, no Project, Progress Event, Contribution or plan version has changed.
  _(WR-AC-18, PRG-AC-33, PRD §11)_
- **AC-5** Given a current confirmation, when the week is finalized, then the kept values are the very
  ones that were compared with it, also when a Goal or Project changes between the comparison and the
  commit. The review then differs from the confirmed one only in `status`, `finalizedAt` and
  `reviewVersion`. _(D-08-05, D-08-17, NFR-003, BR-029)_
- **AC-6** Given a finalization that is refused or fails, then nothing is kept and the week stays
  pending. Given a repeat on a finalized week, then what was kept stays as it was. _(WR-AC-29,
  WR-AC-32, D21, §7.2, ADR-016 §4)_
- **AC-7** Given a finalized week with a Goal that has no kept values, then its review answers
  `500 internal_error`, never a live name. A finalized week that shows no Goal has nothing to keep and
  answers `200`. _(D-08-18, clarification Q1)_

## Out of scope

| What | Where it belongs |
| --- | --- |
| The read-only page of a finalized week and its texts (WR-13, web half of WR-AC-34) | the web stories of EPIC-08 |
| Kept names in the Dashboard, `GET /analytics/weeks/{week}/attention` and Weekly Focus | none: they stay live (D-06-03, AD-AC-54, D-08-02) |
| Priority, description, deadline and live progress | none: the review does not show them (context R5) |
| Storing figures, the Goal set or the order | none: they come from locked or immutable records (context R6; BR-017, BR-020, BR-029, BR-030, D-08-13) |
| Storing the answers a second time | none: their row is the finalized one (D-08-15, D-08-16) |
| Backfill for weeks finalized before this story; a fallback to live names | none: local data only (D-08-18) |
| Removing the kept values with the account (D10, BR-029 exception) | the account deletion story, EPIC-09 |
| The refusals of the other modules on a finalized week (D-08-01 item 2) | US-08-11-api |
| The writers of names and states: Edit and the lifecycle actions of Goals and Projects | unchanged |

## Design — api

### Endpoints

No endpoint is added; method, path, auth and success status stay.

| Method and path | Change of behaviour |
| --- | --- |
| `GET /api/v1/reflections/weeks/{week}` | a finalized week shows the kept values; a pending one as before |
| `POST /api/v1/reflections/weeks/{week}/finalize` | stores the kept values in its transaction |
| `GET /api/v1/reflections/weeks/{week}/answers` | none (D-08-14) |

### Request DTO and response DTO

Unchanged, `FinalizeWeekRequestDto` and `WeekReviewResponseDto` included (D-08-11, context R11). The
OpenAPI document and `packages/api-client` do not change.

### Errors

The errors, codes and precedence of US-08-09-api (its E1 to E7) stay. One cause is added:

| ID | Status, code | When | `fieldErrors` |
| --- | --- | --- | --- |
| E8 | `500 internal_error` | the review of a finalized week shows a Goal without kept values | none |

It is a plain `Error` that names the Goal by ID only, as `GoalReferences.summariesOf` does for a missing
Goal; no class, no mapping in the controller (`ApiExceptionFilter` answers `500`).

### Authorization

Unchanged (NFR-002, ADR-011): the Workspace comes from `CallerWorkspace.of`; kept values are written
and read by that `workspace_id` and the week.

### Domain rules

| Rule | Owner |
| --- | --- |
| Which Goals are kept and with what values | `reflections` |
| A finalized review is read with kept values only (D-08-18) | `reflections` |
| The finalized state and its time | `weeks`, unchanged; `reflections` stores no state of the week (ADR-014) |
| One transaction and the order of the steps | `workflows/week-finalization` |

**Which Goals are kept:** each Goal once, from `attention.goals` and `progress` of the compared
`WeekReviewRead`. Together they hold every Goal the review shows: `attention.goals` has all Goals with
time (`weekAttentionOf`), so also `unplannedGoals` and `weeklyAttention`; `progress` has all planned
Goals, or without a plan also those with only a Progress Event (`WeekReview.progressOf`).

### Use cases

**Finalize** (`FinalizeWeek`, one `UnitOfWork.run`). Steps 1 to 3 (Workspace, `ReviewableWeek.of`,
`WeekFinalization.lock`) stay; a stored time is answered at once and nothing is compared or kept.

| Step, only for an open week | Contract |
| --- | --- |
| 4 Compare, then keep | `WeekConfirmation.confirm`, today `assertCurrent` |
| 5 Mark | `WeekFinalization.mark`, unchanged |

**Classes, all in `src/modules/reflections/`**

| Where | Change |
| --- | --- |
| `application/week-confirmation.ts` | `assertCurrent` becomes `confirm`, with the same input and `Promise<void>`: it compares as before and, when current, stores the kept values of the same `WeekReviewRead`. One call, so the workflow can neither keep another read nor forget to keep. No other caller exists than `FinalizeWeek` |
| `application/kept-goals-repository.ts` (new port) | `insertAll({ workspaceId, weekStart, goals: ReviewedGoal[] }, tx): Promise<void>`; `find({ workspaceId, weekStart }, tx): Promise<ReviewedGoal[]>`. No update, no delete: a finalized week is never reopened (D27) |
| `infrastructure/prisma-kept-goals-repository.ts` (new) | its adapter |
| `application/week-review.ts` | `ReviewedGoal` is exported. With a `finalizedAt`, `WeekReview.of` reads the kept values once and puts them over the live fields of `WeekAttention.of`'s result before it builds `progress` and `weeklyAttention` from it; the Goals with only an Event take them too, without `summariesOf`. A Goal without kept values throws (E8). With `null` nothing changes |
| `contracts/` | no new export; the repository stays private |

- `WeekAttention.of` is not changed (context: shared with the Dashboard). For a finalized week it still
  reads live names, which are then replaced: two bounded queries (`GoalReferences.summariesOf` reads the
  Goals, then their Projects), whatever the number of Goals. Preferred to an option in `analytics` that
  only one caller needs.
- The kept values are in the read before `reviewFingerprintOf`, so `reviewVersion` of a finalized week
  stays equal too.
- `GetWeekReview` keeps its order: the finalized time first, then the rest. Under `READ COMMITTED` a
  read that sees the time also sees what the same transaction kept.

### Persistence

New table `app.reflection_goals`, model `ReflectionGoal`, owned by `reflections`: one row per Workspace,
week and Goal.

| Column | Type | Note |
| --- | --- | --- |
| `id` | `uuid`, default `uuidv7()` | primary key (ADR-005) |
| `workspace_id` | `uuid NOT NULL` | FK to `workspaces`, `RESTRICT` (ADR-011) |
| `week_start` | `date NOT NULL` | CHECK Monday, as `reflection_answers`; raw SQL only (ADR-006, pattern 06) |
| `goal_id` | `uuid NOT NULL` | FK `(goal_id, workspace_id)` to `goals (id, workspace_id)`, `RESTRICT`, as `weekly_plan_version_goals` |
| `goal_name` | `text NOT NULL` | |
| `goal_completed`, `goal_archived` | `boolean NOT NULL` | |
| `project_id` | `uuid NOT NULL` | no FK, see Locks |
| `project_name` | `text NOT NULL` | |
| `project_archived` | `boolean NOT NULL` | |

- Unique `(workspace_id, week_start, goal_id)`; it also serves the read. No other index.
- The Project's values stand on each Goal's row: the review shows them per Goal, and a copy per Goal
  repeats exactly what was compared.
- The deferred trigger `reflection_goals_bump_workspace_revision` in the same migration (pattern 06).
- The migration only creates the table; no backfill (D-08-18).
- `insertAll` is one statement for all Goals, in ascending Goal ID; for no Goals it runs none. No
  `ON CONFLICT`: under the exclusive week lock, on the path where no time was stored, a row of that week
  cannot exist; if one did, the unique violation rolls the finalization back.
- Added work: one `INSERT` in a finalization, one `SELECT` in the read of a finalized week.

**Locks**

| Question | Answer |
| --- | --- |
| Order | the week row first, then the module's own rows (ADR-014); the Workspace row only at commit |
| What the insert locks | the foreign key takes `FOR KEY SHARE` on each Goal. It can wait for a running Archive of the Project or rename of the Goal; those take no lock of a past week, so they never wait for the week row |
| Why ascending Goal ID | `cascade` in `PrismaGoalRepository` locks a Project's Goals `FOR UPDATE` in that order |
| Why no foreign key on `project_id` | Archive locks the Project, then its Goals. An insert that locked a Goal and then its Project would take them the other way round: a deadlock. A Goal never changes its Project (context R4) and a Project is never deleted (BR-009) |
| A change that commits after the comparison | counts as made after the finalization; the compared values are kept (D-08-17, context R2) |
| Two calls at once | the second waits for the week row, then gets the stored time and keeps nothing |

**Local command and test support** (D-08-09)

- `scripts/move-test-account-back.ts`: the table goes into `TABLES_WITHOUT_WEEK`. It has a week, but rows
  exist only for a finalized week and the command refuses such an account. The comment of that list
  states this second reason.
- `cleanIdentity()` deletes its rows before those of `goals`.

### Side effects

No outbox event and no log call (NFR-004). A finalization already raises the Workspace revision through the week
row; the new rows are in the same transaction. A repeat raises nothing.

### Shared vectors

None: no input is added.

## Tests

"Equal" = the whole review body, `reviewVersion` included, and the whole answers body deep-equal those
read after the finalization and before the operation. Every AC-1 and AC-2 case finalizes over HTTP and
also asserts that the operation took effect, by the Goal's or Project's own read.

The **planned week** has two plan versions. Both hold a Goal with time and one without; the Original
alone holds a third Goal, without time (the **dropped Goal**); a Goal with time is outside both. The
**week without a plan** has a Goal with time and one with only a Progress Event.

| Case | Level | The test asserts |
| --- | --- | --- |
| AC-1: each Project operation | e2e | the planned week; a new name; Archive; Restore of a Project that was archived, its Goals with it, before the finalization: each equal |
| AC-2: each Goal operation | e2e | the planned week; a new name; Archive; Complete of a Goal at 100%; Restore and Reopen of a Goal that was archived or completed before the finalization; a new progress in the current week: each equal |
| AC-1, AC-2: every place | e2e | a new name of the Project and of each Goal, in the planned week and in the week without a plan: equal. The dropped Goal is in `original.goals` and `progress` with its old name, the Event-only Goal in `progress` with its old name |
| AC-3: the pending week | e2e | two past weeks with one Goal, one finalized; the Goal is renamed and archived, its Project renamed: the review of the pending one shows the new values, the finalized one is equal |
| AC-3: before the finalization | e2e, existing | `reflections-week-review.e2e-spec.ts`, "lists without a plan the Goals with time, then those with only an Event, with their live state (AC-4)" |
| AC-4 | e2e | the rows of `goals`, `goal_transitions`, `goal_progress_events`, `projects`, `contributions` and the four plan tables, each with a row where the seed gives one, equal before the review read and after review, save of the answers and Finalize |
| AC-5: same review | e2e | the planned week and the week without a plan, with a completed and an archived Goal: the review before and after Finalize is equal without `status`, `finalizedAt` and `reviewVersion`; in the planned week the dropped Goal is in `original.goals` and `progress` of both reads |
| AC-5: a change after the comparison | integration | a new name of the Goal commits after the compared review is read and before the values are stored (at the read of the answers in `confirm`): Finalize succeeds, the review shows the old name, the Goal has the new one |
| AC-5: a running Archive | integration | Archive of a Project with two shown Goals is held open after its Project half (`ProjectLifecycle.archive`), before its Goals half: Finalize completes without waiting; released, Archive succeeds; the review shows the Goals and the Project not archived. A foreign key on `project_id` would deadlock here |
| AC-6: a refusal | e2e, existing | `reflections-week-finalize-confirmation.e2e-spec.ts`, "refuses a confirmation once %s (AC-1)": `expectRefused` compares every table with `workspace_id`, the new one included |
| AC-6: a failure | integration | a week with a shown Goal, a failure after the mark: no kept row, the week pending; the next call finalizes and keeps |
| AC-6: a repeat | e2e | a Goal renamed after the finalization, then Finalize again: `200` with the first time; the kept rows and the revision are unchanged by the repeat, the review equal |
| AC-7, E8 | e2e | weeks finalized by SQL, one case each: the planned week with no kept values; the planned week with kept values of every Goal but the one with time in the plan; the planned week with kept values of every Goal but the dropped one; the week without a plan with kept values of every Goal but the Event-only one. Each: exactly `500` `{ code: "internal_error" }` |
| AC-7: no Goal | e2e | a week without plan, time and Event is finalized: its review is `200` with empty lists |
| D-08-02: live elsewhere | e2e | after a new name of a Goal of the finalized week, `GET /analytics/weeks/{week}/attention` of that week shows the new name |
| Workspace scope | integration | `find` gives only the rows of the asked Workspace and week |
| Constraints | integration | the table refuses a week that starts on a Tuesday, a second row of one Workspace, week and Goal, and a Goal of another Workspace |
| Revision trigger, local command | integration, existing | the catalog tests `workspace-revision-triggers.int-spec.ts`, "gives every table with workspace_id exactly one deferred row-level revision trigger, the eight tables among them (AC-2)", and `move-test-account-back.command.int-spec.ts`, "are all either moved or listed as having no week (AC-7)" |

Notes:

- Restore and Reopen need their start state before the finalization. Set up after it, live and kept
  values would be equal again and the case would pass with live names.
- `reviewVersion` differs before and after the finalization, because the status and its time are part of
  the hashed read; it is compared only between two reads of the finalized week.
- "A change after the comparison" cannot be held after the insert: a rename would then wait for the
  foreign key's lock until Finalize commits.

## Feedback addressed

Round of 2026-12-26T19:59:33Z, `spec-review.md` version 1.

| Finding | Change |
| --- | --- |
| F1 | the planned week has a second version that drops a Goal without time; "AC-1, AC-2: every place" and "AC-5: same review" observe that Goal in `original.goals` and `progress` |
| F2 | the row "AC-7, E8" names the Goal without kept values: one with time, the dropped one, and the Event-only one of a week without a plan |
| F3 | Use cases states two bounded queries; the choice is unchanged |
| F4 (non-blocking) | passed to PLANNING under Open points |

## Open points

- Optional (F4): `week-finalization.int-spec.ts`, "gives two calls at once the first time, with %s (AC-4)",
  uses a week without Goals. With a Goal in it, it would also show that the second call keeps nothing;
  "AC-6: a repeat" already covers that branch.
- Existing tests this story makes wrong, for PLANNING:
  - `test/reflections-week-finalize.e2e-spec.ts`, "changes no Goal, Progress Event, Contribution, plan or
    answers row (AC-1)": the new table is left out of the comparison, as `weeks` is.
  - `test/reflections-week-review.e2e-spec.ts`, "answers finalized with the instant of finalization beside
    the figures (AC-1)", "gives the cells of a finalized week (AC-1)" and "takes no plan, Contribution or
    finalized state from another Workspace (AC-5)": they finalize by SQL with a Goal and read that
    review, so they seed kept values (clarification Q1).
  - `get-week-review.spec.ts` and `test/support/week-finalization-test-module.ts` build `WeekReview` and
    `WeekConfirmation` by hand.
- "asks a finalized week for a well-formed confirmation and does not compare it (AC-7)" in
  `reflections-week-finalize-confirmation.e2e-spec.ts` finalizes by SQL without any Goal, so it stays.
- Weeks finalized on a developer's database before this story answer E8. The manual pass finalizes the
  week of step P-13 on the page (D-08-18).
- At acceptance the module map changes: row `reflections` (the kept values, `confirm`; "writes nothing in
  it" goes) and row `week-finalization` ("`reflections` writes nothing" goes).
