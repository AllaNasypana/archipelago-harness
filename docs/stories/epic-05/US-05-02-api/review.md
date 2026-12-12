---
artifact_type: review
story: US-05-02-api
layer: api
version: 3
status: APPROVED
updated_at: 2026-12-12T12:49:13Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-05/US-05-02-api/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-02-api/context.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-02-api/spec.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-02-api/plan.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-02-api/tests.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-02-api/implementation.md, version: 3 }
  - { path: docs/stories/epic-05/US-05-01-api/spec.md, version: 2 }
verdict: PASS
---

# US-05-02-api — Review

## Previous round

Review v2 had no open blocking finding. This round covers the HUMAN_ACCEPTANCE hardening
(implementation v3) and repeats the whole check.

| Finding | State |
| --- | --- |
| v1 F1 (blocking): OpenAPI `number` for `progress`/`version` | still resolved: `openapi.json` → `UpdateGoalProgressRequestDto` has `integer` for both |
| v2 F2 (non-blocking): one `test:int` failure | recurred in other form: identity email timeouts, see F2 below; not in this story's files |

## Verdict

PASS: every check passes (the full int/e2e re-run is green), every AC is covered by a passing
test, and both owner-requested changes are in place without a blocking finding.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | postgres and mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | clean |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; api 128 test files pass, web 560 pass; api lint 0 warnings; the 3 web lint warnings are in files outside the diff |
| `pnpm --filter @archipelago/api test:int` (1st run) | 1 | 731/733: two timeouts (5000 ms) in `identity/application/user-registered.handler.int-spec.ts` and `verification-email-requested.handler.int-spec.ts` (Mailpit waits) |
| `pnpm --filter @archipelago/api test:e2e` (1st run) | 1 | 992/993: one timeout in `test/auth-google-link.e2e-spec.ts` AC-7 (Mailpit wait) |
| the three failing files alone (vitest int / e2e configs) | 0 | int 2 files / 10 tests; e2e 1 file / 6 tests |
| `pnpm --filter @archipelago/api test:int` (re-run) | 0 | 74 files, 733 passed |
| `pnpm --filter @archipelago/api test:e2e` (re-run) | 0 | 43 files, 993 passed (incl. `openapi.e2e-spec.ts`, `goals-progress.e2e-spec.ts`) |
| `pnpm --filter @archipelago/api exec prisma validate` (plan → Checks) | 0 | schema valid; the shared build is in `turbo build`, OpenAPI drift in `openapi.e2e-spec.ts` |
| `node scripts/pattern-check.mjs af8c74a` | 0 | nothing found (24 files checked for comment width) |

Test-file hashes against `tests.md`: 14 of 17 match. The three that differ:

- `test/goals-progress.e2e-spec.ts`: the technical repair recorded in `implementation.md`
  (`clock.set(later)` before sign-in), accepted in round 1. Re-checked this round: the file runs
  31 cases, the same as `tests.md`. The server-clock case sets the clock before `caller()`.
  Implementation v3 lists no change to this file.
- `goals/application/update-goal-progress.spec.ts` and
  `goals/infrastructure/prisma-goal-repository.progress.int-spec.ts`: owner-directed at
  HUMAN_ACCEPTANCE and listed under `implementation.md` → Owner-directed test changes. Read: the
  fake's `setProgress` takes `ProgressFields` with `previousProgress`. The guard expectation adds
  `previousProgress: stored`. The four int calls pass the seeded value (40, or 99). One new case
  checks that a current `version` with another stored progress returns `null` and leaves the row
  unchanged. Nothing was removed, skipped or loosened, and there are no `.skip`/`.only`.

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | e2e save cases (40→60, 60→40, 99→100 `active`, 100→30, Note trimmed, blank → `NULL`, line break); server-clock case; unit port commands incl. `previousProgress`; int `setProgress` / `appendProgressEvent` | yes |
| AC-2 | unit DTO spec iterating `progressVectors.progress` / `.note` (`stored`), transport and `version` cases; e2e `400` cases with nothing written | yes |
| AC-3 | e2e `422 goal_progress_unchanged` + `fieldErrors.progress`; unit unchanged; int named CHECKs incl. `goal_progress_events_changed_check`; second Event leaves first | yes |
| AC-4 | e2e `409` stale / repeat / version ahead; unit stale before unchanged, `setProgress` `null`; int stale `version`, other stored progress → `null`; int same-version race → one Event | yes |
| AC-5 | e2e `403`, `404`, `401`, no week row; int 404/403 `weekRowsOf` empty; unit no clock/lock/write | yes |
| AC-6 | int real adapter, failing `appendProgressEvent`: same error, Goal snapshot, no Event, no week row | yes |
| AC-7 | unit call order week → Project → Goal → Event on one `tx`, the returned `weekStart` locked; int week row of the instant exists | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Correctness | `goals/infrastructure/prisma-goal-repository.ts` `setProgress`; `spec.md` → Port, Use case step 7 | The `AND progress = <previous>` guard is owner-approved but not yet in the spec or plan, which still say `id` + `version` only. The code is correct: the guard is redundant with `version` (ADR-012 Column) and follows pattern 01 ("conditional write … `<column> = <value read>`"). | Owner's choice: leave as is (recorded in `implementation.md` → Deviations), or have US-05-03-api's spec restate the port signature when it adds its guards. |
| F2 | non-blocking | Checks | `identity/application/*.handler.int-spec.ts`, `test/auth-google-link.e2e-spec.ts` | Three Mailpit-wait tests outside the diff timed out at 5000 ms in the first full run and passed alone and in the full re-run. This is the second flaky int run in this story's reviews. | Follow-up outside this story: raise those tests' timeout or make the Mailpit poll deterministic. |

Checked and in order:

- **Round 3 changes.** Port, adapter and use case pass the loaded `previousProgress`. The SQL
  uses bound parameters with `::smallint`. `null` still maps to `GoalStaleWriteError`, so the
  Event's `previous_progress` matches the row it replaced (epic §8). `week!.weekStart` is gone:
  the use case locks `weeks.map(({ weekStart }) => weekStart)`. That is one week for one instant
  (US-05-01-api AC-3), with the same behavior. `found!.goal` remains; it is the `UpdateGoal`
  precedent after `assertWorkspaceResource` and was not part of the request.
- **Boundaries.** `goals` reaches `weeks`, `projects` and `workspaces` only through
  `contracts/`. There is no Prisma type in DTOs, and only the `app` schema is touched. The work
  runs in one `unitOfWork.run`, with no side effect and no outbox.
- **Security.** `SessionGuard` guards the route. The 404/403 load-then-check runs before the
  clock, any lock and any write (pattern 08, ADR-011). No log call was added (NFR-004).
- **Contract.** `progressVectors` is at the ADR-004 location and re-exported from the subpath.
  Its `note` is `contributionVectors.note` (D-05-05). The generated client was regenerated, not
  edited, and this round did not change it.
- **Patterns.** §1: week lock, then `lockOfChild`, then the conditional write; errors are
  rethrown. §3: `Object.assign` rollback, vectors iterated. §6: snake_case, schema-only
  back-relations. §7: `MaxUtf16Length`, `ApiErrorException` only in `presentation/`. §8:
  authentication.
- **Deliberately absent** (spec C3, D-05-01 item 3): lifecycle and archive guards, the re-read
  on `null`, and the `WeekFinalizedError` mapping (`500` for now).

## Promote

None. The `goals` row of the module map already owns "progress value and Progress Events".
Pattern 01 already covers the lock order, the conditional write on a value read, and the
history insert in the same `tx`. Pattern 03 already covers the rollback test.

## For the human

- **Migration `20261212121220_add_goal_progress_events`.** A new, empty table with three
  hand-written CHECKs; not destructive. It has been applied to `archipelago_test` only. Review it,
  then run `prisma migrate dev` on the dev DB (AGENTS.md §7).
- **F1.** Decide whether the spec should record the previous-progress guard (see the Fix
  column).
- **Window until US-05-03-api.** A Completed or archived Goal, or a Goal under an archived
  Project, still gets its progress updated when the request carries the current `version`. A
  save into a finalized week answers `500`. US-05-03-api adds those refusals and orders them
  against the stale check (D-02-17).
- **F2.** Identity email tests are flaky under a full suite; they are outside this story.
- **Look at:** `UpdateGoalProgress.execute` (step order, stale before unchanged),
  `PrismaGoalRepository.setProgress` (the round-3 guard), and the CHECKs in `migration.sql`.
