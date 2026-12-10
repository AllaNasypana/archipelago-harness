---
artifact_type: review
story: US-04-07-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-10T17:36:40Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-07-api/story.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-07-api/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-07-api/spec.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-07-api/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-07-api/tests.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-07-api/implementation.md, version: 3 }
verdict: PASS
---

# US-04-07-api — Review

## Verdict

PASS. Every check passes and every AC is covered by a passing test. The production code matches spec and plan, and the previous blocking finding F1 is resolved.

## Previous findings

| #   | Status   | Evidence                                                                                                                                                                                      |
| --- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | resolved | `test/contributions-update.e2e-spec.ts:549` now takes `_what`, and the file has no `toBeTruthy`. The hash matches `tests.md` v3. The e2e run below passes, and api lint has 0 warnings |

## Checks

| Command                                          | Exit | Result                                                                                                                                       |
| ------------------------------------------------ | ---- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm db:up`                                     | 0    | containers up                                                                                                                                |
| `pnpm --filter @archipelago/api prisma:generate` | 0    | generated                                                                                                                                    |
| `pnpm --filter @archipelago/web prisma:generate` | 0    | generated                                                                                                                                    |
| `pnpm format:check`                              | 0    | All matched files use Prettier code style                                                                                                    |
| `pnpm turbo run lint typecheck test build`       | 0    | 12/12 tasks. api: 125 files and 2856 tests, lint 0 warnings. web: 519 files and 8958 tests. The 3 web lint warnings are in files outside the diff (pre-existing) |
| `pnpm --filter @archipelago/api test:int`        | 0    | 68 files, 684 tests passed                                                                                                                   |
| `pnpm --filter @archipelago/api test:e2e`        | 0    | 40 files, 934 tests passed (includes the `openapi.e2e-spec.ts` drift check)                                                                  |
| plan → Checks `openapi:generate` leaves no diff  | —    | Not run: it writes `packages/api-client`, which is outside this stage's output. The drift e2e passes, and `src/generated` shows only the `UpdateContribution*` additions  |
| Test hashes vs `tests.md` v3                     | —    | All 12 files match. `implementation.md` lists no repairs                                                                                     |

## AC coverage

| AC   | Test                                                                                                                                                                         | Passing |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| AC-1 | e2e `edit (AC-1)`: 200 body, version + 1, unchanged values, Completed Goal, `goalId`/`requestId` → 400. Unit: gate args and write input. Int: repository `update` and use case | yes     |
| AC-2 | e2e `weeks (AC-2)`: open move, and `week_finalized` for the source, destination and same week. Int: the same cases. Race int: finalize holding either week                     | yes     |
| AC-3 | e2e `dates and fields (AC-3)`: future date, today, not active on date, pre-creation date, 13 × 400, non-UUID `:id`, note and duration. Unit DTO specs iterate `contributionVectors` | yes     |
| AC-4 | e2e `concurrency and state (AC-4)`: `stale_write` (older version, repeat), archived Project and Goal, Goal restore keeps the week locked. Race int: concurrent finalize and date move | yes     |
| AC-5 | e2e: 403 with one warn, 404, 401 ×2, and every adjacent D-04-30 pair. Race int: edit racing a delete → `contribution_not_found`                                                 | yes     |

## Findings

| #   | Severity     | Part        | File:line                                   | Finding                                                                                                                                                                                      | Fix                                                     |
| --- | ------------ | ----------- | ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| F2  | non-blocking | Correctness | `test/contributions-update.e2e-spec.ts:457` | AC-4 "restoring the Goal **or Project**" is tested only for the Goal. A restored Project leaves the same state as the AC-2 `week_finalized` cases, and `week_finalized wins over project_archived` shows the week check does not depend on Project state | Optional: add a Project-restore case next to line 457 |
| F3  | non-blocking | Correctness | `test/contributions-update.e2e-spec.ts:534` | `400 validation_failed wins over an unknown ID` asserts only the status, not `{ code: 'validation_failed' }`                                                                                  | Optional: assert the code as well                       |

Reviewed with no finding:

- **Boundaries:** `UpdateContribution` imports only `common/`, `workspaces/contracts` and its own module. Locks go through `ContributionGate` (the `weeks` and `goals` contracts). There is one `UnitOfWork.run`, no Prisma type outside `infrastructure/`, and no migration.
- **Security:**
  - `SessionGuard` guards the route, and the Workspace comes from `CallerWorkspace`.
  - `assertWorkspaceResource('contribution')` runs before any lock, and the write is also filtered on `workspace_id`.
  - `:id` passes `IsUUID` before the `::uuid` cast. All SQL goes through parameterized tagged `$queryRaw`.
  - Nothing new is logged.
- **Patterns:**
  - §1: the conditional write on `version` and the stored date; the re-read in the same `tx`; `stale_write` last; `version` bounds; `assertOpen` before the module's own rows.
  - §3: the test levels.
  - §7: `toApiError` branches on `resourceType`; Swagger decorators for each code; the client is regenerated.
  - §8: the new `WorkspaceResourceType` member.
  - §6 (opened from the index): dates are cast with `::date` going in and read with `to_char` coming out.
- **Contract:** `UpdateContributionRequestDto` in `openapi.json` and `types.gen.ts` matches the spec. No new vector set.
- **Scope:** files only in `apps/api` and the generated client. The `stored!` after the assert follows `update-goal.ts`.

## Promote

- **P1** — `docs/architecture/module-map.md`, row `contributions` (backend table):
  - Replace `Edit, Delete: later EPIC-04 stories` with `Edit PATCH /contributions/:id — date, duration and note, conditional on version and the stored date, both weeks locked through the gate (existing Goal, no Completed check), refusals in D-04-30 order with stale_write last, a row deleted meanwhile is 404 contribution_not_found; Delete: later EPIC-04 stories`.
  - Keep the rest of the row, with status `delivered`.
  - Add `D-04-30` to its Decision column.
- Patterns: none. Conditioning the write on the stored date is specific to this module's gate. ADR-014, pattern §1 and pattern §8 already state the general rules.

## For the human

- No manual checks: `tests.md` lists none.
- **In the diff:** the race file `update-contribution.race.int-spec.ts` uses `vi.spyOn` on `findById` to commit a concurrent date move between the load and the lock. That is the test for the `date = expectedDate` guard.
- **Residual risk:** the stored date is read without a lock before the weeks are locked. The `expectedDate` condition in the `UPDATE` closes that gap (spec, Use case), and the race test proves it.
- **Follow-ups:** US-04-08-api (Delete) reuses `findById` and the `contribution_not_found` branch. US-04-13-web maps `stale_write` and `week_finalized`.
