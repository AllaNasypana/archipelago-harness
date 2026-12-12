---
artifact_type: context
story: US-05-08-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-12T13:06:41Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-05/US-05-08-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/api/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/api-patterns.md, commit: af8c74a8eb06 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 55684421d422 }
  - { path: apps/api/docs/patterns/06-persistence-logging.md, commit: b6de1b9b17ff }
  - { path: docs/architecture/module-map.md, commit: af8c74a8eb06 }
---

# US-05-08-api — Context

## Story in one line

A hand-written migration adds a `BEFORE UPDATE OR DELETE` row trigger on `app.goal_progress_events`
that refuses every change of a recorded Progress Event (BR-017, PRG-AC-16, D-05-09), while the
progress write of US-05-02-api keeps appending Events and the shared test cleanup
(`cleanIdentity()`) still removes a test's Events through a way around the trigger that lives only
in test support.

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-017

> - **Rule:** Exactly one immutable event per successful change with previous %, new %, server timestamp, optional note ≤500. Events cannot be edited, deleted or backdated (no Effective Date); Contributions never create events; corrections append a new event. Event week = week containing its server timestamp.

#### Domain model — Progress Event

> - **Progress Event** — append-only; created only by Update Progress; never by Contributions, Reopen, or Reflection. Source S5.

#### BR-029

> - **Rule:** Manual, confirmed, atomic, idempotent, irreversible. Locks the week's Contributions, Progress Events, Original/Current plan versions and Reflection answers. The only exception to immutability is self-service account deletion (FR-046), which removes all of the user's data. Allowed without a plan and/or without Contributions. Any relevant data change after confirmation invalidates it and requires re-review.

#### FR-046 — Delete account (EPIC-09)

> - Given the user re-enters their password and explicitly confirms, when Delete Account is submitted, then the User, Workspace and all Projects, Goals, Contributions, Progress Events, plans and Reflections are permanently deleted and all sessions are revoked.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### NFR-003

> - **Requirement:** Name uniqueness, progress updates, plan versions, reflection drafts and finalization are safe under concurrent requests; stale writes are rejected, never silently overwritten; finalized history cannot be modified by a race.

#### NFR-004

> - **Requirement:** Passwords, tokens (including Google codes and ID tokens), session IDs and reflection text never appear in logs or analytics.

### docs/epics/EPIC-05_Progress_Tracking.md

#### §1 Out of scope — edited or deleted Events

> - Backdated, edited, or deleted Progress Events. There is no Effective Date field; PRD v1.1 §8 "Effective Date" wording is superseded (D1).

#### §2.2 Progress Event

> - Events cannot be backdated, edited, or deleted.
> - Corrections are recorded by appending another Event with a new absolute progress value.

#### §2.3 rule 2

> 2. A finalized week's Events remain immutable and viewable. The only exception is self-service account deletion (BRD FR-046, BR-029), which removes all of the user's data.

#### §8 Approved constraints — append-only

> - All Events are append-only and independent of Contribution mutations.

#### PRG-AC-12

> - **PRG-AC-12:** Every successful Progress change creates exactly one Progress Event.

#### PRG-AC-16

> - **PRG-AC-16:** Existing Progress Events cannot be edited or deleted.

#### PRG-AC-17

> - **PRG-AC-17:** Corrections create new Events rather than modifying historical Events.

#### PRG-AC-30

> - **PRG-AC-30:** Finalized Progress Events remain immutable and viewable.

#### PRG-AC-33

> - **PRG-AC-33:** Finalizing a week does not modify existing Progress Events.

### docs/stories/epic-05/decisions.md

#### D-05-09 — Decision

> - **Decision:** Besides the port without an update or delete method (US-05-02-api), the database
>   refuses every `UPDATE` and `DELETE` of a row of `app.goal_progress_events` with an error: a
>   `BEFORE UPDATE OR DELETE` trigger added by US-05-08-api. Test cleanup gets past it only in test
>   support, never in `apps/api/src`; the mechanism is chosen at that story's SPECIFICATION. This
>   supersedes the US-05-02-api `spec.md` Out of scope line "A database rule against UPDATE/DELETE
>   of Events"; that DONE story is not edited.

#### D-05-09 — Affects

> - **Affects:** US-05-08-api; every later api story whose tests write Progress Events
>   (US-05-03-api, US-05-04-api, US-05-05-api)

### docs/adr/ADR-008-api-error-format.md

#### Decision — Mapping

> - **Mapping:** one global exception filter in `src/common/` renders `ApiError`. Domain errors are
>   plain classes carrying a `code`; the presentation layer maps them to a status. Unknown errors
>   become `500 internal_error` and are logged per ADR-007 with the error, never the request body.

### docs/adr/ADR-007-logging-format.md

#### Decision — external errors

> Errors from external systems (SMTP, Prisma) are logged by class and code, not by their raw
> message, because messages can echo input.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — Ownership column

> - **Ownership column.** Every table that holds Workspace data carries `workspace_id uuid NOT NULL`
>   with a foreign key to `app.workspaces` — child tables too (a Goal, a Contribution, a Progress
>   Event, a plan version, a Reflection), not only the root of an aggregate.

## Existing code

| What | Where | Use |
| --- | --- | --- |
| Table `app.goal_progress_events`: `id`, `workspace_id`, `goal_id`, `previous_progress`, `new_progress`, `note`, `occurred_at`; both FKs `ON DELETE RESTRICT ON UPDATE CASCADE`; three hand-written CHECKs | `apps/api/prisma/migrations/20261212121220_add_goal_progress_events/migration.sql` | the table the trigger guards; precedent for hand-written SQL in a Prisma migration (its comment names why) |
| Model `GoalProgressEvent` | `apps/api/prisma/schema.prisma` | unchanged: Prisma cannot express a trigger; no `schema.prisma` change expected |
| Dependency contract (US-05-02-api, DONE): `PATCH /api/v1/goals/:id/progress`; port `GoalRepository.setProgress` + `appendProgressEvent` (one `INSERT`, no update or delete method) | `docs/stories/epic-05/US-05-02-api/spec.md` → Port, Persistence; `apps/api/src/modules/goals/infrastructure/prisma-goal-repository.ts` | AC-3: must keep passing unchanged |
| Tests that write Events (AC-3 regression set) | `goals/infrastructure/prisma-goal-repository.progress.int-spec.ts`, `goals/application/update-goal-progress.int-spec.ts`, `goals/application/update-goal-progress.spec.ts`, `test/goals-progress.e2e-spec.ts` | run unchanged; the int and e2e files clean up with `cleanIdentity()` in `afterEach` |
| The only delete of Events: `DELETE FROM app.goal_progress_events WHERE workspace_id = ANY($1::uuid[])`, run through the shared `db()` `pg.Pool`, Events before `goal_transitions`, `goals`, `projects`, `workspaces` | `apps/api/test/support/identity-fixtures.ts` `cleanIdentity()` (lines 416–423) | the one path the trigger breaks (AC-4); a disable → delete → enable sequence needs one pooled client in one transaction, not three `db().query` calls |
| `progressEventsOf(goalId)` | `apps/api/test/support/goal-fixtures.ts` | read Events back in tests |
| `globalSetup` runs `prisma migrate deploy` on `archipelago_test` | `apps/api/test/support/test-database.global-setup.ts` | the new migration reaches the test database with no extra step |
| Roles: `app_user` owns schema `app`, has `LOGIN CREATEDB`, is not a superuser; app and tests connect as `app_user` | `infra/docker/initdb/01-schemas-and-roles.sh`, `apps/api/.env.example` | `app_user` may `CREATE FUNCTION`/`TRIGGER` and `ALTER TABLE … DISABLE TRIGGER <name>`; it may not set `session_replication_role` |
| PostgreSQL `postgres:18.6-alpine` | `infra/docker/docker-compose.yml` | PL/pgSQL and `CREATE TRIGGER … EXECUTE FUNCTION` available |
| Unmapped error → `500 internal_error`, logged once with `describeError` | `apps/api/docs/patterns/07-http-errors.md` | a trigger refusal reaching a route would be a `500`; no route updates or deletes Events |

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Does `apps/api/src` update or delete an Event anywhere? | No: the port has only `appendProgressEvent`; a grep of `src` and `test` finds the one delete in `cleanIdentity()` | `goal-repository.ts`, `prisma-goal-repository.ts`, `identity-fixtures.ts` |
| R2 | Does a row trigger fire on an `UPDATE` that writes the same values (AC-1)? | Yes: a `BEFORE UPDATE … FOR EACH ROW` trigger fires for every row the statement targets, changed or not | PostgreSQL `CREATE TRIGGER` semantics |
| R3 | Is the `INSERT` of US-05-02-api affected? | No: the trigger is `UPDATE OR DELETE` only; AC-3 is proven by the existing tests unchanged | story AC-3, PRG-AC-12, 17 |
| R4 | Do the `ON UPDATE CASCADE` FKs matter? | A change of a Goal's `id`/`workspace_id` or a Workspace's `id` would cascade an `UPDATE` into the Events and be refused. No code changes those IDs, so it is harmless and consistent with BR-017; the spec states it | `migration.sql`; ADR-005 (IDs never change) |
| R5 | Does a Goal or Workspace delete already fail while Events exist? | Yes, by `ON DELETE RESTRICT`; the trigger adds the refusal on the Event row itself | `migration.sql` |
| R6 | Who may disable the trigger? | The table owner `app_user`, the same role as the runtime: the trigger guards against faulty code, not a hostile app role (story Notes); `DISABLE TRIGGER ALL` (system FK triggers) needs superuser, a named trigger or `USER` does not | story Notes; `01-schemas-and-roles.sh` |
| R7 | What may the trigger's error carry? | A constant message with no row values (the Note is user text); the error is logged by class and code only and answered as `500 internal_error` | ADR-007, ADR-008, NFR-004 |
| R8 | Cleanup isolation | The cleanup deletes only the test's Workspaces' Events (`workspace_id = ANY(…)`); files run serially (`fileParallelism: false`); nothing a test wrote may stay | pattern 03; story AC-4; ADR-011 |
| R9 | Does the trigger need a `schema.prisma` change or drift handling? | No model change; Prisma does not model triggers or functions. IMPLEMENTATION confirms `prisma migrate dev` reports no drift after the migration | `schema.prisma`; precedent of the CHECKs |

## Questions for the human

### Q1 [dependencies] — blocking

- **Question:** FR-046 deletes all of an account's Progress Events, and BR-029 and epic §2.3 rule 2
  name account deletion as the only exception to immutability; the module map plans an
  `account-deletion` workflow in `apps/api/src` (EPIC-09). D-05-09 and story AC-4 say the way
  around the trigger exists "only in test support, never in `apps/api/src`". How does the future
  account deletion remove Events?
- **Why it matters:** an unconditional trigger plus AC-4's "never in `src`" makes FR-046
  unimplementable without amending D-05-09; a bypass condition decided now changes the trigger body
  and its tests.
- **Recommended:** A — keep the trigger absolute in this story (refuse every `UPDATE`/`DELETE`),
  and record in `decisions.md` a hand-off to EPIC-09: its account-deletion story chooses the
  mechanism (e.g. the same disable-delete-enable inside its Unit of Work, or a trigger condition)
  and amends D-05-09 and this story's "never in `src`" then. Reason: nothing deletes an account
  before EPIC-09, and a bypass with no caller is untested speculative code. Option B: decide the
  bypass condition now.

### Q2 [rules] — blocking

- **Question:** Must `TRUNCATE app.goal_progress_events` be refused too? The owner named only
  `UPDATE` and `DELETE` (story Notes); row triggers do not fire on `TRUNCATE`.
- **Why it matters:** refusing it needs a second, statement-level `BEFORE TRUNCATE` trigger and a
  test; it also removes `TRUNCATE` as a cleanup candidate (it already clears every Workspace's
  Events, against AC-4).
- **Recommended:** Yes — refuse `TRUNCATE` with a `BEFORE TRUNCATE … FOR EACH STATEMENT` trigger
  on the same function. BR-017 "cannot be deleted" and PRG-AC-16 cover a whole-table delete just
  as a row delete; nothing in `src` or `test` truncates the table.

### Q3 [errors] — non-blocking

- **Question:** The story leaves the error code and message to SPECIFICATION. Confirm the frame:
  a fixed `SQLSTATE` (`ERRCODE`) the tests assert, and a constant message naming the table and the
  operation, with no row values.
- **Why it matters:** the int tests assert the error; a message with row values could echo the
  Note into an error object (ADR-007).
- **Recommended:** confirm the frame; SPECIFICATION picks the `SQLSTATE` (a standard class such as
  `restrict_violation` or a project-specific code) and the exact message.

## Needs an ADR

None. The cleanup mechanism is test support, chosen at SPECIFICATION (D-05-09); no project-wide
convention is opened. A separate migration-owner role (so the runtime role could not disable the
trigger) would change the security boundary and need an ADR (root §3.12); the story's Notes accept
the trigger as a guard against faulty code only, so it is not proposed here.

## Drift

- `docs/stories/epic-05/US-05-02-api/spec.md` → Out of scope ("A database rule against
  UPDATE/DELETE of Events") is superseded by D-05-09 (owner, 2026-12-12); the DONE spec is not
  edited.
- No PRD statement adds to or contradicts BR-017 (PRD lines on Progress Events restate it).

## Promotion candidates (for HUMAN_ACCEPTANCE)

Per story Notes: the cleanup of an append-only table protected by a trigger → api pattern §3; a
hand-written trigger in a Prisma migration → pattern §6.
