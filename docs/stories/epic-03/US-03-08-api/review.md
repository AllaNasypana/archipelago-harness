---
artifact_type: review
story: US-03-08-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-03T21:25:06Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-08-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-08-api/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-08-api/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-08-api/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-08-api/tests.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-08-api/implementation.md, version: 1 }
verdict: PASS
---

# US-03-08-api: Review

## Verdict

PASS. Every check passes, each spec AC has a passing test, the diff follows the spec and plan, and no test was changed after TEST_FIRST.

## Checks

Base commit `df58c4f`, run from the repo root in order.

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | PostgreSQL + Mailpit up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | All matched files use Prettier code style |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; api 97 files / 1982 tests, web 374 / 6262 |
| `pnpm --filter @archipelago/api test:int` | 0 | 53 files, 505 passed |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 33 files, 644 passed (OpenAPI drift check included) |

Plan → Checks `openapi:generate`: not re-run. The drift test in `test/openapi.e2e-spec.ts` passes against the committed `openapi.json`, and the generated diff contains only `completeGoal` and `reopenGoal` and their types.

## AC coverage

AC numbers are from `spec.md`.

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `complete-goal.spec.ts` (kit `goal-status-unit.ts`); `prisma-goal-repository.status.int-spec.ts`; `goals-complete.e2e-spec.ts` "complete (AC-1)" | yes |
| AC-2 | `complete-goal.spec.ts` refusal order project > goal > progress; e2e "refusals (AC-2)" with `snapshotOf` unchanged | yes |
| AC-3 | `reopen-goal.spec.ts`; status int-spec; `goals-reopen.e2e-spec.ts` (100 and 60, progress kept) | yes |
| AC-4 | `reopen-goal.spec.ts`; reopen e2e 409 `project_archived`, `goal_archived`, both | yes |
| AC-5 | both unit specs (no lock, no write); e2e "repeat (AC-5)" x4 per endpoint | yes |
| AC-6 | `complete-goal.archive-race.int-spec.ts`, `reopen-goal.archive-race.int-spec.ts`, `goal-status.race.int-spec.ts`; unit null-write re-read cases | yes |
| AC-7 | unit (unknown, other Workspace before lock, missing membership); e2e 403 + one `warn`, 404, 400, 401 | yes |

## Test repairs

The SHA-256 of all 18 test files listed in `tests.md` matches. No test changed after TEST_FIRST, and `implementation.md` lists no test repairs.

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Readability | `goals/presentation/goals.controller.ts` (`complete`, `reopen` catch blocks) | The new handlers copy the 404/403/`project_archived`/`goal_archived` mapping that archive and restore already repeat. This follows the existing style, but there are now five copies. | Optional, in a later story: one private `mapGoalTransitionError(error)` in the controller. |
| F2 | non-blocking | Readability | `goals/application/complete-goal.ts`, `reopen-goal.ts` | The two use cases are mirrors and differ only in target status, port method and the progress check. This is acceptable and matches the `ArchiveGoal`/`RestoreGoal` precedent. | None needed. |

Boundaries and security checks passed:
- `goals` reaches `projects` and `workspaces` only through their `contracts/`.
- The SQL touches the `app` schema only.
- There is one Unit of Work per use case, and the history row is written in the same `tx` (AGENTS.md §3.9).
- There is no outbox, because there are no side effects.
- `assertWorkspaceResource` runs before any lock or write (ADR-011, pattern 08).
- The routes are behind `SessionGuard`.
- Error bodies carry the code only (ADR-008, pattern 07).
- Nothing new is logged.
- The guarded raw `UPDATE … RETURNING` plus the history insert follows pattern 01, from its "payload-free state transition" line onward.
- Archive and Restore SQL is unchanged except for the refactor to a per-kind `set`/`guard` map, and their int and e2e tests pass.

## Promote

None. The generic pattern 01 line already names complete and reopen, and the `goals` row of the module map already reads "Goals, their lifecycle history, …".

## For the human

- Look at `complete-goal.ts` / `reopen-goal.ts` after the write returns `null`. The Goal is re-read in the same `tx`. If it is back at the start state with no failing check (an opposing concurrent transition ran in between), the answer is `200` with that Goal and no change and no retry (spec-review F1, pattern 01). On the web side this means the user sees the current state and decides.
- Residual risk: the `409 goal_progress_below_100` code is reachable only through seeded data until EPIC-05 adds progress updates. The web story must map it.
- Follow-ups: GOAL-AC-22, GOAL-AC-25 and "Reopen creates no Progress Event" belong to EPIC-04/05 (D-03-05). The BR-014 history contract method is added by the EPIC-04 story that needs it.
