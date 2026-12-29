---
artifact_type: implementation_plan
story: US-08-08-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-26T11:23:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-08/US-08-08-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-08-api/context.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-08-api/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-08-api/spec-review.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-06-api/spec.md, version: 2 }
---

# US-08-08-api — Implementation plan

## Approach

A new workflow `week-finalization` runs one Unit of Work: Workspace, `ReviewableWeek`, exclusive lock,
mark. `weeks` gains the lock and the mark in a small service of its own; `reflections` only publishes
what it already has (the check, the path DTO, the response DTO). The one write is `finalized_at` on
the week row, so there is no migration and no new response class. State is read under the exclusive
lock, so a repeat and a second call at once take the same path: they find a time, return it and write
nothing. The shape of `project-archiving` is reused; nothing new is abstracted.

## Changes

Paths are under `apps/api/` unless they start with `packages/`.

| # | File | What and why | AC |
| --- | --- | --- | --- |
| 1 | `src/modules/weeks/application/week-repository.ts` (modify) | Two abstract methods: `lockForFinalization(ref: { workspaceId: string; weekStart: string }, tx: TransactionContext): Promise<Date \| null>` (creates a missing row, locks it exclusively, gives the stored time) and `markFinalized(ref: { workspaceId: string; weekStart: string }, at: Date, tx: TransactionContext): Promise<void>`. The class comment speaks of `lockShared` only; keep it true | 1, 4 |
| 2 | `src/modules/weeks/application/week-finalization.ts` (create) | `WeekFinalization(weeks: WeekRepository, clock: Clock)` with `lock(ref, tx): Promise<Date \| null>` and `mark(ref, tx): Promise<Date>`. `mark` reads `Clock` once, writes that time and returns it. Doc comment: only the workflow `week-finalization` calls it; `mark` only after `lock` gave `null` | 1, 4 |
| 3 | `src/modules/weeks/infrastructure/prisma-week-repository.ts` (modify) | The two methods, statements as in spec → Persistence. The "insert if missing" statement moves to one private function that `lockShared` also calls; `lockShared` keeps its behaviour. `markFinalized` throws a plain `Error` when no row was updated. The `Date` is bound as it is, as in `prisma-attempt-counter-repository.ts` | 1, 4, 5 |
| 4 | `src/modules/weeks/contracts/index.ts` (modify) | Exports `WeekFinalization` | 1 |
| 5 | `src/modules/weeks/weeks.module.ts` (modify) | `provide(WeekFinalization, [WeekRepository, Clock])`, and exports it | 1 |
| 6 | `src/modules/reflections/contracts/index.ts` (create; delete `contracts/.gitkeep`) | Exports `ReviewableWeek`, `WeekNotReviewableError`, `WeekReviewParamsDto`, `PastWeekResponseDto` and the type `PastWeekItem`; nothing else | 1, 2 |
| 7 | `src/modules/reflections/reflections.module.ts` (modify) | `exports: [ReviewableWeek]` | 2 |
| 8 | `src/workflows/week-finalization/finalize-week.ts` (create) | `FinalizeWeek(unitOfWork, callerWorkspace, reviewableWeek, weekFinalization)`, `execute(command: { userId: string; week: string }): Promise<PastWeekItem>`. Steps of spec → Use case in that order. The item is built field by field, so `bounds` stays out | 1–5 |
| 9 | `src/workflows/week-finalization/week-finalization.controller.ts` (create) | `@Controller('reflections')`, tag `reflections`, `POST weeks/:week/finalize`, spec → Endpoints. Declares no body. Maps `WeekNotReviewableError` to E3, rethrows the rest. The description says that it cannot be undone and that a repeat answers the first time | 1, 2, 4 |
| 10 | `src/workflows/week-finalization/week-finalization.module.ts` (create) | `WeekFinalizationModule` with the imports of spec → Use case; `provide(FinalizeWeek, [UnitOfWork, CallerWorkspace, ReviewableWeek, WeekFinalization])`; exports nothing | 1 |
| 11 | `src/app.module.ts` (modify) | Registers `WeekFinalizationModule` | 1 |
| 12 | `packages/api-client/openapi.json`, `packages/api-client/src/generated/**` (regenerate) | `pnpm --filter @archipelago/api openapi:generate` | 1 |

Test support, written by TEST_FIRST:

| # | File | What and why |
| --- | --- | --- |
| T1 | `test/support/week-fixtures.ts` (modify) | New `weekTimesOf(workspaceId: string): Promise<{ week_start: string; finalized_at: Date \| null }[]>`, ascending. `weekRowsOf` keeps its shape: many existing tests compare it with `toEqual`. The comment of `insertWeek` ("only tests write it") is no longer true and is corrected |
| T2 | `test/support/lock-wait.ts` (create) | `track` and `expectWaiting` move here from `save-week-answers.race.int-spec.ts`, which then imports them; this story is their second use. No case or expectation of that file changes |
| T3 | The four fakes under Impact | The two new methods |

## Impact

**Existing tests**

- No existing expectation changes, so the matrix has no `update` row.
- Setup only (T3): `FakeWeekRepository` in `week-lock.spec.ts` and in `week-status.spec.ts`,
  `OpenWeeks` in `save-week-answers.spec.ts`, `CountingWeekRepository` in
  `test/support/week-use-case-fakes.ts` get both methods, rejecting as "unused". Written without
  `override`, they compile before row 1 exists.
- `test/openapi.e2e-spec.ts`: its drift check and its generated-types check fail until row 12 is done.

**Must not change**

- `WeekLock.assertOpen` and its five callers; the overview, the review and the answers endpoints.
- `packages/api-client` only gains an operation; `apps/web` calls nothing new.

**Data access and concurrency (AGENTS.md §5.2)**

| Question | Answer |
| --- | --- |
| Work per call | A fixed number of statements: Workspace, timezone history, insert if missing, lock, and the mark on the first call. No Contribution, plan, Goal or answers row is read |
| Lock | The week row, taken after the eligibility check and held for the mark and the commit. The Workspace row is locked last, by the deferred trigger |
| Two calls at once | The second waits at the insert (no committed row yet) or at `FOR UPDATE`, then reads the first time |
| Retry | The stored time is returned and nothing is written, so the revision stays |
| Against a mutation of the week | It holds `FOR SHARE`, so one waits for the other; a mutation that comes later gets `WeekFinalizedError`. What such a change means for the confirmation: US-08-09-api |
| Fails halfway | One transaction: the mark and a created week row roll back |
| Another Workspace | Not addressable; each statement filters by the resolved `workspaceId` |
| A `weekStart` that is no Monday | Cannot reach the lock: `ReviewableWeek` finds only Mondays, and the table has a CHECK. No guard is added |

**What could regress:** the insert shared with `lockShared` (row 3). `prisma-week-repository.int-spec.ts`
covers it.

**From the specification review**

- F4: a week without a row raises the revision by two. Tests compare it as equal or different, never
  as + 1.
- F6: a dated note in ADR-014 is the owner's choice at acceptance.

**At acceptance, not in this diff:** the `week-finalization`, `weeks` and `reflections` rows of
`docs/architecture/module-map.md`; the ADR-014 row of `api-patterns.md` §4.

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| 1 | Unit of Work | One `run`, `tx` passed to each contract; the workflow owns controller, use case and module and imports `contracts/` only, module classes in `*.module.ts` apart (#8–#10). The week row is the first lock (#8). Route `POST …/finalize` with `200` and no version (#9) |
| 1 | Transition by conditional write | `AND finalized_at IS NULL` stays in the mark (#3). The re-read on 0 rows is left out: the state was read under `FOR UPDATE`, so 0 rows is an invariant breach and throws (spec → Persistence) |
| 1 | `WeekLock.assertOpen` for mutations | Not used by the finalizer: two of them holding `FOR SHARE` would deadlock on the upgrade (R3) (#2, #3) |
| 3 | Tests | PostgreSQL only in `*.int-spec.ts` and `test/*.e2e-spec.ts`; failure injected into the real adapter; clock set before sign-in when it moves far |
| 4 | ADR-006, ADR-014, ADR-016 | `Clock` read after the lock (#2); only the workflow marks (#2, #8); a repeat is a success (#8) |
| 6 | Persistence and logging | `week_start` in raw SQL as text; the revision comes from the existing trigger; no log call (#3) |
| 7 | HTTP and errors | `IsMonday` / `IsCalendarDate` through the published DTO (#6); `ApiErrorException` in the controller (#9); both generated outputs committed (#12) |
| 8 | Authentication | `SessionGuard`, `@CurrentPrincipal()`, `CallerWorkspace.of` inside the Unit of Work (#8, #9) |

## Migration

None. `weeks.finalized_at` and the unique key exist; `move-test-account-back.ts` is unchanged (R13).

## Decisions

- No library and no new project-wide pattern.
- `lock` and `mark` stay two calls (spec-review F5): US-08-09-api compares the confirmation between
  them.
- The controller maps the one error itself. The private `toApiError` of `reflections` also maps
  errors this endpoint cannot raise, so it is not published.

## AC → test matrix

New files: **INT** = `apps/api/src/workflows/week-finalization/week-finalization.int-spec.ts`,
**E2E** = `apps/api/test/reflections-week-finalize.e2e-spec.ts`. **OAPI** =
`apps/api/test/openapi.e2e-spec.ts` (new cases). What each case asserts is in spec → Tests.

| AC | Test level | Test file | Cases (incl. boundaries) |
| --- | --- | --- | --- |
| AC-1 | e2e | E2E | week with answers: five fields, clock's time with milliseconds, equal overview item, answers row and read unchanged, revision differs |
| AC-1 | e2e | E2E | nothing else changes: plan, Contribution, Goal with Progress Events, answers |
| AC-1 (C2) | e2e | E2E | body with `version` and an unknown key is not read |
| AC-1 | integration | INT | time read under the lock: a holder of `assertOpen`, the clock moves, the later time is stored and returned |
| AC-2, E3 | e2e | E2E | current week; future week; week before the first one with a Contribution: `week_not_reviewable`, no week row, revision equal |
| AC-2, E2 | e2e | E2E | no date → `calendar_date`; Tuesday → `monday`; no week row |
| AC-2 | e2e | E2E | E3 before the state: finalized row of a week before the first one, row unchanged |
| AC-2 | unit, existing | `apps/api/src/modules/reflections/application/reviewable-week.spec.ts` | "refuses %s (AC-4)" |
| AC-3 | e2e | E2E | bare week with an older week pending: no answers row, answers read blank at `version` 0, older week `pending`, then finalized too |
| AC-4 | e2e | E2E | repeat after the clock moved (under the access-token lifetime): equal bodies, week row and revision |
| AC-4 | integration | INT | two at once, week row there: the second waits, both give the first time, one row |
| AC-4 | integration | INT | two at once, no week row yet: the same, waiting on the uncommitted row |
| AC-4 | e2e | OAPI | no reopen: the exact set of four writing operations (three exist today) |
| AC-5 | integration | INT | failure after the mark, no week row before: same error, no week row, answers row equal; a later call succeeds |
| AC-5 | integration | INT | failure after the mark, open week row before: row open, answers row equal |
| AC-1, NFR-002 | e2e | E2E | two users, same Monday: the other stays `pending` without a week row |
| E1 | e2e | E2E | no token; garbage token; both with a Tuesday → `401 session_invalid` |
| E1 | e2e, existing | `apps/api/test/session-guard.e2e-spec.ts` | "lets a JWT through 1 ms before the absolute deadline and answers 401 session_expired at it (AC-3, C4)" |
| E4 | e2e | E2E | no timezone entry → `500`, only `internal_error`, no week row |
| AC-1, AC-4 (contract) | e2e | OAPI | `finalizeWeek`: tag, required `week`, no `requestBody`, exactly `200`, `400`, `401`, schema of each |

The levels are those of the spec. There is no unit test of `FinalizeWeek`: with fakes it could only
assert the order of calls, and each effect of that order has a row above.

**Notes for the test writer**

- INT wires `FinalizeWeek` by hand over `compileProjectsTestModule()`, as
  `save-week-answers.race.int-spec.ts` does, with one `FakeClock` per call for `WeekCalendar` and
  `WeekFinalization`. The pause and the failure sit in a subclass of the real `PrismaWeekRepository`,
  after `super.markFinalized`. Waiting is proven with `waitsForLock` and T2.
- E2E uses `weekCaller`, `insertAnswers`, `answersRowsOf` and T1. For "nothing else changes":
  `addWeekData` seeds the week and `accountRowsOf` (`test/support/account-rows.ts`) is the snapshot;
  every table is compared except `weeks` and `workspaces`, which the finalization changes.
- The revision is read through `GET /workspace/revision`.
- The red run: INT cannot resolve the new modules; E2E gets `404 route_not_found`, so each case
  asserts the status and body it expects. The two `401` cases are red for the same reason.

## Checks

Beyond the baseline, from the repository root, with `pnpm db:up`, one after the other:

1. `pnpm --filter @archipelago/api test:int`
2. `pnpm --filter @archipelago/api test:e2e`
3. `pnpm --filter @archipelago/api openapi:generate`: leaves no further diff in `packages/api-client`
4. `pnpm typecheck` for all packages: `apps/web` uses the regenerated types
5. `grep -rn "workflows/" apps/api/src/modules`: no import of the workflow by a module
