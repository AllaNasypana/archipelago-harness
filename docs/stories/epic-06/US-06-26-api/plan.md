---
artifact_type: implementation_plan
story: US-06-26-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-20T21:08:56Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-06/US-06-26-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-26-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-26-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-26-api/spec-review.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-25-api/spec.md, version: 2 }
---

# US-06-26-api — Plan

## Approach

One constant moves (`MAX_FOCUS_GOALS` 5 → 100); the two request DTOs, the query DTO, OpenAPI and the vectors already read it. What grows with 100 Goals is the per-Goal work: `refOf` per Goal and one `FOR SHARE` per Project and per Goal. The plan replaces it with one read (`refsOf`) and one lock statement per kind (`lockOfChildren`, `findManyForShare`), each `ORDER BY id` so the lock order stays ascending. The three use cases swap their loop for one `refsOf` at the same place. Single-ID paths (`refOf`, `lockOfChild`, `findForShare`) stay for Contributions and other reads: no second copy of a use case, only batch siblings.

## Changes

| #  | File (create / modify) | What and why | AC |
| -- | ---------------------- | ------------ | -- |
| 1  | `apps/api/src/modules/focus/domain/weekly-plan.ts` (modify) | `MAX_FOCUS_GOALS = 100`; doc comment "1 to 100 Goals; at least 1 each of a total ≤ 100, BR-019 D46". `planLimitsRefusalOf` unchanged | AC-1 |
| 2  | `apps/api/src/modules/goals/application/goal-repository.ts` (modify) | Port: `abstract findRefsByIds(ids: string[], tx): Promise<{ id: string; workspaceId: string; projectId: string }[]>` (no Workspace filter, no lock; unknown ID no row); `abstract findManyForShare(ids: string[], tx): Promise<(GoalLockView & { id: string })[]>` (ascending ID, `FOR SHARE`) | AC-3, AC-4 |
| 3  | `apps/api/src/modules/goals/infrastructure/prisma-goal-repository.ts` (modify) | Both methods as one raw `SELECT … WHERE id = ANY(${ids}::uuid[])` in the `app` schema; `findManyForShare` adds `ORDER BY id FOR SHARE` and maps as `findForShare` does, plus `id::text` | AC-3, AC-4 |
| 4  | `apps/api/src/modules/projects/application/project-repository.ts` (modify) | Port: `abstract findManyForShare(ids: string[], tx): Promise<{ id: string; workspaceId: string; archived: boolean }[]>` | AC-3 |
| 5  | `apps/api/src/modules/projects/infrastructure/prisma-project-repository.ts` (modify) | `findManyForShare`: one raw `SELECT` as `findForShare` with `id = ANY(...::uuid[]) ORDER BY id FOR SHARE` | AC-3 |
| 6  | `apps/api/src/modules/projects/application/project-references.ts` (modify) | `lockOfChildren(ref: { projectIds: string[]; caller }, tx): Promise<ReadonlyMap<string, { archived: boolean }>>`: `[]` reads nothing; one `findManyForShare`; missing ID → plain `Error('Project <id> is missing')`; foreign → `assertWorkspaceResource` (403). `lockOfChild` stays | AC-3 |
| 7  | `apps/api/src/modules/goals/application/goal-references.ts` (modify) | New `refsOf(ref: { goalIds: string[]; caller }, tx): Promise<GoalRef[]>`: `[]` reads nothing; one `findRefsByIds`, then per ID in request order `assertWorkspaceResource` (`goal`: 404 unknown, 403 foreign). `lockForPlan`: distinct Projects through one `projects.lockOfChildren`, distinct Goals through one `goals.findManyForShare` (Projects first); a Goal absent from the answer → plain `Error('Goal <id> is missing')`; same `refusalOf` result. Update the class and `lockForPlan` doc comments (`refsOf`, not `refOf`). `refOf` and the single-ID lock stay | AC-3, AC-4 |
| 8  | `apps/api/src/modules/focus/application/confirm-first-plan.ts` (modify) | Replace the `refOf` loop by `const refs = await this.goalReferences.refsOf({ goalIds: goals.map(g => g.goalId), caller }, tx)`, same place (after `callerWorkspace.of`, before `positionOf`) | AC-3 |
| 9  | `apps/api/src/modules/focus/application/save-plan-changes.ts` (modify) | Same as #8 | AC-3 |
| 10 | `apps/api/src/modules/focus/application/get-expected-attention.ts` (modify) | Replace the `refOf` loop by one `refsOf({ goalIds, caller }, tx)` before `prioritiesOf`; the result is unused | AC-4 |
| 11 | `packages/shared/src/validation-vectors/weekly-plan.ts` (modify) | `goals` set: header "1 to 100 distinct Goals"; accept 1, 6 and 100 distinct keys (the 100 built with `Array.from`, keys `g1…g100`); reject `[]`, `['a','a']`, `['a','b','a']` and 101 distinct keys; drop the "five, upper bound" and "six, one over" entries. `total` and `plannedAttention` untouched (no `total` entry over five Goals) | AC-6 |
| 12 | `packages/api-client/openapi.json` and `src/generated` (regenerate) | `pnpm --filter @archipelago/api openapi:generate`; never edited by hand; `openapi.json` gets three `maxItems: 100` | AC-5 |
| 13 | `docs/architecture/module-map.md` (modify) | `focus` row: Expected Attention "1–100 distinct Goals", `refsOf` once (not `refOf` per Goal); `goals` row: published `refsOf`, `lockForPlan` locks Projects then Goals in one statement each; `projects` row: `lockOfChildren` (spec-review F5, F7) | AC-3, AC-4 |

Nothing changes in the DTO files (they read the constant) or in `WorkspaceAccessDeniedError`/error mapping.

## Impact

- **Test doubles that must compile** (setup only, no expectation changes): every class extending `GoalRepository` or `ProjectRepository` gets the new abstract methods as `'unused'` rejecting stubs. Goals: `update-goal-progress.spec.ts`, `create-goal.spec.ts`, `update-goal.spec.ts`, `list-goal-progress-events.spec.ts`, `get-goal.spec.ts`, `count-goals-by-project.spec.ts`, `list-goals.spec.ts`, `test/support/goal-transition-unit.ts`, `test/support/goal-status-unit.ts`. Projects: `list-projects.spec.ts`, `create-project.spec.ts`, `update-project.spec.ts`, `get-project.spec.ts`, `project-lifecycle.spec.ts`. `test/support/goal-references-fakes.ts` and `project-references.spec.ts` get working fakes (`findRefsByIds`, `findManyForShare`, `lockOfChildren` logged in `log`/`calls`) for the new unit rows.
- **Existing tests whose expectation changes** (the `update` rows below): `weekly-plan.spec.ts` "6 Goals" cases, both request DTO specs and the query DTO spec "six/6 UUIDs", `confirm-first-plan.spec.ts` / `save-plan-changes.spec.ts` "six Goals", `get-expected-attention.spec.ts` (per-Goal `refOf` calls → one `refsOf`), `focus-plans.e2e-spec.ts` l.175, `focus-expected-attention.e2e-spec.ts` l.272, `openapi.e2e-spec.ts` l.1430.
- **Behaviour that must not change**: error codes, refusal order, lock order Projects then Goals ascending ID, the first unknown/foreign Goal in request order wins before any lock; `goal-references.int-spec.ts` (`lockForNew`, `lockForExisting`, `refOf`) and both `*.race.int-spec.ts` of `focus` stay green unchanged.
- **Queries**: confirm/save make 1 Goal read + 1 Project lock + 1 Goal lock whatever N (was 3N); Expected Attention 1 Goal read + the two `prioritiesOf` reads (was N + 2). Locks are held to the end of the plan transaction as before; `ORDER BY id FOR SHARE` locks in sort order, as the Archive paths take theirs.
- **Races**: a concurrent Archive/Complete still waits on, or is waited for by, the same rows in the same order; a Goal or Project deleted between the read and the lock → plain `Error` (500) as before.
- **No migration**; no change to the `bff` schema; the Expected query string grows to about 4 KB for 100 IDs (no body or URL limit configured, spec R7).

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| -- | ----- | ----------------------------------- |
| 01 | Unit of Work | Reads and locks run in the use case's `tx`, passed to every repository call; order inside one transaction unchanged: #3, #5, #7–#10 |
| 03 | Tests | One level per case: rule in unit, SQL and lock behaviour in integration, wiring and 100-Goal bound in e2e; the vector set is the only mirror of the bound (ADR-004): #11 and matrix |
| 07 | HTTP errors | `404 goal_not_found` / `403` through `assertWorkspaceResource` in request order; `400 validation_failed` from the DTOs; no new error: #6, #7 |
| 08 | Authentication | Session auth and Workspace scoping unchanged; each Goal checked against the caller's Workspace before any lock (ADR-011): #7 |
| — | Module boundaries (`apps/api/AGENTS.md`) | `focus` calls only `goals`/`projects` `contracts/`; the reads live in the owning repositories; `GoalReferences` imports `ProjectReferences` as today; no Prisma type crosses a contract: #3, #5–#10 |
| — | Simplicity (§5.2) | Batch siblings added beside the single-ID methods that other callers still use; no helper for one use: #6, #7 |

## Migration

None. The database caps no row count of a plan (spec R1).

## Decisions

- Raw SQL `= ANY($1::uuid[])` in the existing repositories, as the other batch reads (`summariesOf`, `prioritiesOf`) already do; no new library.
- `ORDER BY id FOR SHARE` instead of locking one row at a time: spec "Persistence"; UUID order equals the lower-case hex order the code sorted by before (ADR-005).
- `refsOf` is a new method, not a loop over `refOf` inside the contract: one query is the point (C1).
- No Accepted ADR is needed: no new convention, boundary or infrastructure.

## AC → test matrix

| AC | Test level | Test file | Cases (incl. boundaries) |
| -- | ---------- | --------- | ------------------------ |
| AC-1 | unit | `apps/api/src/modules/focus/domain/weekly-plan.spec.ts` (`update`) | 0 and 101 Goals `goal_count`; 1, 6, 100 accepted at total ≤ 100; total 101 `total_above_max`; 101 Goals and total 101 → `goal_count` wins |
| AC-2 | unit | `.../focus/presentation/confirm-weekly-plan.request.dto.spec.ts` (`update`), `save-weekly-plan.request.dto.spec.ts` (`update`) | `[]` `array_min_size`; 101 Goals `array_max_size` (replaces the six-Goal row); 100 Goals with total 100 pass |
| AC-2 | e2e | `apps/api/test/focus-plans.e2e-spec.ts` (`update`, l.175), `focus-plan-save.e2e-spec.ts` | 100 Goals of Planned Attention 1 → `201` / `200`, 100 items, a later read returns them; "no Goal" `array_min_size` stays; the "six Goals" row is replaced |
| AC-3 | unit | `apps/api/src/modules/goals/application/goal-references.spec.ts` | `refsOf`: one `findRefsByIds` for 100 IDs, request order, `[]` reads nothing; `lockForPlan`: one `lockOfChildren` then one `findManyForShare` for 100 refs over distinct Projects, same refusals (project → goal archived → Completed), missing Goal → plain `Error` |
| AC-3, AC-4 | unit | same file | `refsOf`: `[ok, unknown, foreign]` → 404; `[ok, foreign, unknown]` → 403 |
| AC-3 | unit | `apps/api/src/modules/projects/application/project-references.spec.ts` | `lockOfChildren`: one repository call; `[]` reads nothing; missing → plain `Error`; foreign → `WorkspaceAccessDeniedError` |
| AC-3 | integration | `apps/api/src/modules/goals/infrastructure/prisma-goal-repository.references.int-spec.ts` | `findRefsByIds`: owner and Project of each, unknown absent, no Workspace filter; `findManyForShare`: ascending ID, unknown absent, a second transaction's `FOR UPDATE` waits |
| AC-3 | integration | `apps/api/src/modules/projects/infrastructure/prisma-project-repository.find-for-share.int-spec.ts` | `findManyForShare`: rows ascending by ID, unknown absent, a second transaction's `FOR UPDATE` waits |
| AC-3 | integration | `confirm-first-plan.race.int-spec.ts`, `save-plan-changes.race.int-spec.ts` (unchanged) | Archive Project / Goal and Complete racing the write: lock order and refusals hold with the real `lockForPlan` |
| AC-3, AC-4 | unit | `.../focus/application/confirm-first-plan.spec.ts` (`update`), `save-plan-changes.spec.ts` (`update`), `get-expected-attention.spec.ts` (`update`) | one `refsOf` with all IDs in request order and the caller, in the transaction, before `positionOf`; its rejection stops everything after it; "six Goals" cases become 101 Goals → `PlanLimitsBrokenError` |
| AC-4 | e2e | `apps/api/test/focus-expected-attention.e2e-spec.ts` (`update`, l.272) | 100 `goalId` keys → `200`, 100 items in request order; the "6 Goals" case is replaced; the 0-ID case stays |
| AC-4 | unit | `.../focus/presentation/expected-attention.query.dto.spec.ts` (`update`, l.81) | 0 IDs `array_min_size`; 101 `array_max_size`; 100 pass |
| AC-5 | e2e | `apps/api/test/openapi.e2e-spec.ts` (`update`, l.1430) | Expected query `maxItems: 100` (title "1 to 100"); confirm and save `goals` `minItems: 1`, `maxItems: 100` (new assertion); the existing drift check "equals the committed packages/api-client/openapi.json" proves the regeneration (observable part: `openapi.json`, spec-review F6) |
| AC-6 | unit | `packages/shared/src/validation-vectors/weekly-plan.ts` run by the three DTO specs above | 1, 6, 100 accepted; `[]`, 101, both repeated-Goal entries rejected; `total` entries unchanged (100 accepted, 101 refused) |

## Checks

- `pnpm --filter @archipelago/api test:int` for the changed int-specs and both `focus` race specs; `pnpm --filter @archipelago/api test:e2e` for `focus-plans`, `focus-plan-save`, `focus-expected-attention`, `openapi`.
- `pnpm --filter @archipelago/api openapi:generate` leaves no further diff; `pnpm turbo run lint typecheck test --filter=@archipelago/api --filter=@archipelago/shared --filter=@archipelago/web` (the web plan-form test runs the vectors; spec "Out of scope"/story notes: it stays green as no `total` entry has more than five Goals).
- `pnpm exec prettier --check` on the changed files; `node scripts/pattern-check.mjs --gate`.
